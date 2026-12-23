import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
} from 'firebase/firestore';
import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  BRAND_CONTACT,
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_CURRICULUM_CATEGORIES,
  DEFAULT_PRICING_PLANS,
  DEFAULT_SLOT_CONFIG,
  SEED_BATCHES,
  SEED_BLOGS,
  SEED_COURSES,
  SEED_EVENTS,
  SEED_FAQS,
  SEED_MEDIA,
} from '../data/seedCatalog.ts';
import type {
  Admission,
  Appointment,
  Assignment,
  AssignmentSubmission,
  AttendanceRecord,
  Batch,
  BlogPost,
  CertificateRecord,
  Course,
  CourseLesson,
  Enquiry,
  Enrollment,
  EventRegistration,
  FaqItem,
  JuniorEvent,
  MediaFile,
  PaymentRecord,
  PricingPlanConfig,
  Quiz,
  SchoolPartnership,
  SlotConfig,
  StaffInvite,
  StudentProject,
  Testimonial,
  UserAccount,
} from '../types/platform.ts';

export const makeDocId = (prefix: string) =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

export const makeSlotKey = (date: string, timeSlot: string, mode: string) =>
  `${date}__${timeSlot}__${mode}`.replace(/[^a-zA-Z0-9_-]/g, '_');

let customAuthToken: string | null = null;

export function setCustomAuthToken(token: string | null) {
  customAuthToken = token;
}

export function getCustomAuthToken(): string | null {
  return customAuthToken;
}

async function getIdTokenHeader(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (user) {
    const token = await user.getIdToken();
    return { Authorization: `Bearer ${token}` };
  }
  if (customAuthToken) {
    return { Authorization: `Bearer ${customAuthToken}` };
  }
  return {};
}

export async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const authHeaders = await getIdTokenHeader();
  const res = await fetch(url, {
    cache: 'no-store',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...authHeaders,
      ...(options.headers || {}),
    },
  });
  const rawText = await res.text();
  let data: { error?: string } & Record<string, unknown> = {};
  try {
    data = rawText ? (JSON.parse(rawText) as { error?: string } & Record<string, unknown>) : {};
  } catch {
    if (!res.ok) {
      throw new Error(`Server error (${res.status}). Please sign in with Google or check server logs.`);
    }
    throw new Error('Server returned an unexpected non-JSON response.');
  }
  if (!res.ok) {
    throw new Error(data?.error || `Request failed with status ${res.status}`);
  }
  return data as T;
}

// ---------------- Cross-Device Catalog & Server Sync Helpers ----------------

interface PublicCatalogOverlay<T> {
  items: T[];
  deletedIds: string[];
}

async function fetchPublicCatalogOverlay<T>(collectionName: string, queryStr = ''): Promise<PublicCatalogOverlay<T>> {
  try {
    const res = await fetch(`/api/public/catalog/${collectionName}${queryStr}`, { cache: 'no-store' });
    if (!res.ok) return { items: [], deletedIds: [] };
    const data = (await res.json()) as { items?: T[]; deletedIds?: string[] };
    return {
      items: Array.isArray(data.items) ? data.items : [],
      deletedIds: Array.isArray(data.deletedIds) ? data.deletedIds : [],
    };
  } catch {
    return { items: [], deletedIds: [] };
  }
}

export const getSortTime = (item: unknown): number => {
  if (!item || typeof item !== 'object') return 0;
  const rec = item as Record<string, unknown>;
  if (typeof rec._createdAtMs === 'number') return rec._createdAtMs;
  if (typeof rec._updatedAtMs === 'number') return rec._updatedAtMs;
  const ca = rec.createdAt as { toMillis?: () => number; seconds?: number } | undefined;
  if (ca && typeof ca.toMillis === 'function') return ca.toMillis();
  if (ca && typeof ca.seconds === 'number') return ca.seconds * 1000;
  if (typeof rec.publishedAt === 'string') {
    const t = Date.parse(rec.publishedAt);
    if (!Number.isNaN(t)) return t;
  }
  return 0;
};

const getUpdatedTime = (item: unknown): number => {
  if (!item || typeof item !== 'object') return 0;
  const rec = item as Record<string, unknown>;
  if (typeof rec._updatedAtMs === 'number') return rec._updatedAtMs;
  const ua = rec.updatedAt as { toMillis?: () => number; seconds?: number } | undefined;
  if (ua && typeof ua.toMillis === 'function') return ua.toMillis();
  if (ua && typeof ua.seconds === 'number') return ua.seconds * 1000;
  return getSortTime(item);
};

function cleanForFirestore(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (
      v === undefined ||
      k === 'id' ||
      k === '_createdAtMs' ||
      k === '_updatedAtMs' ||
      k === 'createdAt' ||
      k === 'updatedAt'
    ) {
      continue;
    }
    out[k] = v;
  }
  return out;
}

export function mergeCatalogRecords<T extends { id: string }>(
  seedList: T[],
  firestoreList: T[],
  serverList: T[],
  deletedIds: string[] = [],
): T[] {
  const deletedSet = new Set(deletedIds);
  const byId = new Map<string, T>();

  for (const item of seedList) {
    if (!deletedSet.has(item.id)) byId.set(item.id, item);
  }
  for (const item of firestoreList) {
    if (!deletedSet.has(item.id)) byId.set(item.id, item);
  }
  for (const item of serverList) {
    if (!deletedSet.has(item.id)) {
      const prev = byId.get(item.id);
      if (!prev) {
        byId.set(item.id, item);
      } else {
        const prevUpdated = getUpdatedTime(prev);
        const srvUpdated = getUpdatedTime(item);
        byId.set(item.id, prevUpdated > srvUpdated ? { ...item, ...prev } : { ...prev, ...item });
      }
    }
  }

  return Array.from(byId.values());
}

async function fetchDeletedCatalogMap(): Promise<Record<string, string[]>> {
  try {
    const snap = await getDoc(doc(db, 'cms_settings', 'deleted_catalog'));
    if (snap.exists()) {
      const payload = (snap.data() as { payload?: Record<string, string[]> })?.payload;
      if (payload && typeof payload === 'object') return payload;
    }
  } catch {
    // ignore
  }
  return {};
}

async function recordCloudTombstone(collectionName: string, id: string): Promise<void> {
  if (!auth.currentUser) return;
  try {
    const map = await fetchDeletedCatalogMap();
    const list = Array.isArray(map[collectionName]) ? map[collectionName] : [];
    if (!list.includes(id)) {
      const next = { ...map, [collectionName]: [...list, id].slice(-200) };
      await setDoc(doc(db, 'cms_settings', 'deleted_catalog'), {
        key: 'deleted_catalog',
        payload: next,
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // non-fatal
  }
}

// ---------------- Public Catalog Loaders (with graceful baseline fallback) ----------------

const LEGACY_COURSE_THUMB_REPLACEMENTS: Record<string, string> = {
  course_ai_explorer_creator: '/src/assets/images/hero_cartoon_ai_lab_1796811616055.jpg',
  course_proposed_8_10: '/src/assets/images/hero_cartoon_coding_future_1796811616338.jpg',
  course_proposed_11_12: '/src/assets/images/school_workshop_campus_1796795485479.jpg',
};

function syncCourseThumbnail(course: Course): Course {
  let updated = course;
  const legacyThumb = LEGACY_COURSE_THUMB_REPLACEMENTS[course.id];
  if (legacyThumb && course.thumbnailUrl === legacyThumb) {
    const seedMatch = SEED_COURSES.find((s) => s.id === course.id);
    if (seedMatch?.thumbnailUrl) {
      updated = { ...updated, thumbnailUrl: seedMatch.thumbnailUrl };
    }
  }
  if (updated.id === 'course_ai_for_teachers' || updated.slug === 'ai-for-teachers' || updated.program === 'AI for Teachers') {
    updated = {
      ...updated,
      feeAmount: 0,
      billingPeriod: 'Institutional / Custom Inquiry',
    };
  }
  return updated;
}

function normalizeCourseCatalog(docs: Course[], serverOverrideIds: Set<string> = new Set()): Course[] {
  const sanitized = docs.map((d) => {
    let next = syncCourseThumbnail(
      (d.category || '').toLowerCase().includes('smart technology') && d.category !== 'Artificial Intelligence and Generative AI'
        ? { ...d, category: 'Artificial Intelligence and Generative AI' }
        : d,
    );
    if (
      (next.id === 'course_proposed_4_7' || next.slug === 'proposed-class-4-7-foundation') &&
      next.feeAmount === 999 &&
      !serverOverrideIds.has(next.id)
    ) {
      next = { ...next, feeAmount: 1999 };
    }
    return next;
  });

  const hasLegacySplit =
    sanitized.some((d) => d.id === 'course_ai_explorer' || d.slug === 'ai-explorer') &&
    sanitized.some((d) => d.id === 'course_ai_creator' || d.slug === 'ai-creator') &&
    !sanitized.some((d) => d.id === 'course_ai_explorer_creator' || d.slug === 'ai-explorer-creator');

  if (!hasLegacySplit) return sanitized;

  const unifiedSeed = SEED_COURSES.find((c) => c.id === 'course_ai_explorer_creator');
  const filtered = sanitized.filter(
    (d) =>
      d.id !== 'course_ai_explorer' &&
      d.id !== 'course_ai_creator' &&
      d.slug !== 'ai-explorer' &&
      d.slug !== 'ai-creator',
  );
  return unifiedSeed ? [unifiedSeed, ...filtered] : filtered;
}

export async function fetchPublishedCourses(includeUnpublished = false): Promise<Course[]> {
  const [fsDocs, overlay, delMap] = await Promise.all([
    (async () => {
      try {
        const q = includeUnpublished
          ? query(collection(db, 'courses'), limit(100))
          : query(collection(db, 'courses'), where('published', '==', true), limit(100));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Course, 'id'>) }));
      } catch {
        return [] as Course[];
      }
    })(),
    fetchPublicCatalogOverlay<Course>('courses'),
    fetchDeletedCatalogMap(),
  ]);

  const combinedDeleted = Array.from(new Set([...overlay.deletedIds, ...(delMap.courses || [])]));
  const merged = mergeCatalogRecords(
    SEED_COURSES,
    fsDocs,
    overlay.items,
    combinedDeleted,
  );
  const serverOverrideIds = new Set(overlay.items.map((item) => item.id));
  const normalized = normalizeCourseCatalog(merged, serverOverrideIds);
  return includeUnpublished ? normalized : normalized.filter((c) => c.published);
}

export async function fetchCourseBySlugOrId(slugOrId: string): Promise<Course | null> {
  const normalizedKey =
    slugOrId === 'ai-explorer' || slugOrId === 'ai-creator'
      ? 'ai-explorer-creator'
      : slugOrId === 'course_ai_explorer' || slugOrId === 'course_ai_creator'
        ? 'course_ai_explorer_creator'
        : slugOrId;

  const all = await fetchPublishedCourses(false);
  const found = all.find((c) => c.slug === normalizedKey || c.id === normalizedKey);
  if (found) return found;

  try {
    const snap = await getDocs(query(collection(db, 'courses'), where('slug', '==', normalizedKey), limit(1)));
    if (!snap.empty) {
      const d = snap.docs[0];
      return syncCourseThumbnail({ id: d.id, ...(d.data() as Omit<Course, 'id'>) });
    }
    const direct = await getDoc(doc(db, 'courses', normalizedKey));
    if (direct.exists()) {
      return syncCourseThumbnail({ id: direct.id, ...(direct.data() as Omit<Course, 'id'>) });
    }
  } catch {
    // fallback below
  }
  return SEED_COURSES.find((c) => c.slug === normalizedKey || c.id === normalizedKey) || null;
}

export async function fetchCourseLessons(courseId: string): Promise<CourseLesson[]> {
  try {
    const q = query(collection(db, 'courses', courseId, 'lessons'), orderBy('orderIndex', 'asc'), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CourseLesson, 'id'>) }));
  } catch {
    return [];
  }
}

export async function fetchBatches(): Promise<Batch[]> {
  const [fsDocs, overlay] = await Promise.all([
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'batches'), limit(100)));
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Batch, 'id'>) }));
      } catch {
        return [] as Batch[];
      }
    })(),
    fetchPublicCatalogOverlay<Batch>('batches'),
  ]);
  return mergeCatalogRecords(SEED_BATCHES, fsDocs, overlay.items, overlay.deletedIds);
}

export async function fetchEvents(includeUnpublished = false): Promise<JuniorEvent[]> {
  const [fsDocs, overlay, delMap] = await Promise.all([
    (async () => {
      try {
        const q = includeUnpublished
          ? query(collection(db, 'events'), limit(100))
          : query(collection(db, 'events'), where('published', '==', true), limit(100));
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const item = { id: d.id, ...(d.data() as Omit<JuniorEvent, 'id'>) };
          const seedMatch = SEED_EVENTS.find((s) => s.id === item.id);
          if (
            seedMatch?.featuredImageUrl &&
            (item.featuredImageUrl === '/src/assets/images/school_workshop_campus_1796795485479.jpg' ||
              item.featuredImageUrl === '/src/assets/images/hero_cartoon_creative_story_1796811615341.jpg')
          ) {
            return { ...item, featuredImageUrl: seedMatch.featuredImageUrl };
          }
          return item;
        });
      } catch {
        return [] as JuniorEvent[];
      }
    })(),
    fetchPublicCatalogOverlay<JuniorEvent>('events'),
    fetchDeletedCatalogMap(),
  ]);
  const combinedDeleted = Array.from(new Set([...overlay.deletedIds, ...(delMap.events || [])]));
  const merged = mergeCatalogRecords(SEED_EVENTS, fsDocs, overlay.items, combinedDeleted);
  return includeUnpublished ? merged : merged.filter((e) => e.published);
}

export async function fetchBlogs(includeDrafts = false): Promise<BlogPost[]> {
  const [fsDocs, overlay, delMap] = await Promise.all([
    (async () => {
      try {
        const q = includeDrafts
          ? query(collection(db, 'blogs'), limit(100))
          : query(collection(db, 'blogs'), where('status', '==', 'published'), limit(100));
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const item = { id: d.id, ...(d.data() as Omit<BlogPost, 'id'>) };
          const seedMatch = SEED_BLOGS.find((s) => s.id === item.id);
          if (
            seedMatch?.featuredImageUrl &&
            (item.featuredImageUrl === '/src/assets/images/hero_cartoon_ai_lab_1796811616055.jpg' ||
              item.featuredImageUrl === '/src/assets/images/track_ai_teachers_1796795484571.jpg')
          ) {
            return { ...item, featuredImageUrl: seedMatch.featuredImageUrl };
          }
          return item;
        });
      } catch {
        return [] as BlogPost[];
      }
    })(),
    fetchPublicCatalogOverlay<BlogPost>('blogs'),
    fetchDeletedCatalogMap(),
  ]);

  const combinedDeleted = Array.from(new Set([...overlay.deletedIds, ...(delMap.blogs || [])]));
  const merged = mergeCatalogRecords(SEED_BLOGS, fsDocs, overlay.items, combinedDeleted)
    .sort((a, b) => getSortTime(b) - getSortTime(a));
  return includeDrafts ? merged : merged.filter((b) => b.status === 'published');
}

export async function fetchFaqs(includeUnpublished = false): Promise<FaqItem[]> {
  const [fsDocs, overlay, delMap] = await Promise.all([
    (async () => {
      try {
        const q = includeUnpublished
          ? query(collection(db, 'faqs'), limit(100))
          : query(collection(db, 'faqs'), where('published', '==', true), limit(100));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FaqItem, 'id'>) }));
      } catch {
        return [] as FaqItem[];
      }
    })(),
    fetchPublicCatalogOverlay<FaqItem>('faqs'),
    fetchDeletedCatalogMap(),
  ]);
  const combinedDeleted = Array.from(new Set([...overlay.deletedIds, ...(delMap.faqs || [])]));
  const merged = mergeCatalogRecords(SEED_FAQS, fsDocs, overlay.items, combinedDeleted)
    .sort((a, b) => a.orderIndex - b.orderIndex);
  return includeUnpublished ? merged : merged.filter((f) => f.published);
}

export async function fetchApprovedProjects(): Promise<StudentProject[]> {
  const [fsDocs, overlay] = await Promise.all([
    (async () => {
      try {
        const q = query(
          collection(db, 'student_projects'),
          where('approved', '==', true),
          where('consentVerified', '==', true),
          limit(50),
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentProject, 'id'>) }));
      } catch {
        return [] as StudentProject[];
      }
    })(),
    fetchPublicCatalogOverlay<StudentProject>('student_projects'),
  ]);
  return mergeCatalogRecords([], fsDocs, overlay.items, overlay.deletedIds).filter(
    (p) => p.approved && p.consentVerified,
  );
}

export async function fetchAllProjects(): Promise<StudentProject[]> {
  const [fsDocs, overlay] = await Promise.all([
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'student_projects'), limit(100)));
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StudentProject, 'id'>) }));
      } catch {
        return [] as StudentProject[];
      }
    })(),
    fetchPublicCatalogOverlay<StudentProject>('student_projects'),
  ]);
  return mergeCatalogRecords([], fsDocs, overlay.items, overlay.deletedIds);
}

export async function fetchApprovedTestimonials(): Promise<Testimonial[]> {
  const [fsDocs, overlay] = await Promise.all([
    (async () => {
      try {
        const q = query(collection(db, 'testimonials'), where('approved', '==', true), limit(30));
        const snap = await getDocs(q);
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }));
      } catch {
        return [] as Testimonial[];
      }
    })(),
    fetchPublicCatalogOverlay<Testimonial>('testimonials'),
  ]);
  return mergeCatalogRecords([], fsDocs, overlay.items, overlay.deletedIds).filter((t) => t.approved);
}

export async function fetchAllTestimonials(): Promise<Testimonial[]> {
  const [fsDocs, overlay] = await Promise.all([
    (async () => {
      try {
        const snap = await getDocs(query(collection(db, 'testimonials'), limit(50)));
        return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Testimonial, 'id'>) }));
      } catch {
        return [] as Testimonial[];
      }
    })(),
    fetchPublicCatalogOverlay<Testimonial>('testimonials'),
  ]);
  return mergeCatalogRecords([], fsDocs, overlay.items, overlay.deletedIds);
}

export async function fetchPublishedMedia(includeAll = false): Promise<MediaFile[]> {
  const legacyMediaIds = new Set([
    'media_about_universe',
    'media_ai_explorer_creator',
    'media_creative_story',
    'media_ai_teachers',
  ]);
  const [fsDocs, overlay] = await Promise.all([
    (async () => {
      try {
        const q = includeAll
          ? query(collection(db, 'media_files'), limit(100))
          : query(
              collection(db, 'media_files'),
              where('published', '==', true),
              where('consentVerified', '==', true),
              limit(100),
            );
        const snap = await getDocs(q);
        return snap.docs
          .map((d) => ({ id: d.id, ...(d.data() as Omit<MediaFile, 'id'>) }))
          .filter((m) => !legacyMediaIds.has(m.id));
      } catch {
        return [] as MediaFile[];
      }
    })(),
    fetchPublicCatalogOverlay<MediaFile>('media_files'),
  ]);
  const merged = mergeCatalogRecords(SEED_MEDIA, fsDocs, overlay.items, overlay.deletedIds);
  return includeAll ? merged : merged.filter((m) => m.published && m.consentVerified);
}

export async function fetchCmsSetting<T>(key: string, fallback: T): Promise<T> {
  const [srvResult, fsResult] = await Promise.all([
    (async () => {
      try {
        const res = await fetch(`/api/public/cms/${key}`, { cache: 'no-store' });
        if (res.ok) {
          const data = (await res.json()) as { payload?: (T & { _updatedAtMs?: number }) | null };
          if (data.payload) {
            const updatedAtMs = typeof data.payload._updatedAtMs === 'number' ? data.payload._updatedAtMs : 0;
            return { payload: data.payload as T, updatedAtMs };
          }
        }
      } catch {
        // ignore server fetch failure
      }
      return null;
    })(),
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'cms_settings', key));
        if (snap.exists()) {
          const data = snap.data() as { payload?: T; updatedAt?: { toMillis?: () => number; seconds?: number } };
          if (data.payload) {
            const updatedAtMs =
              typeof data.updatedAt?.toMillis === 'function'
                ? data.updatedAt.toMillis()
                : typeof data.updatedAt?.seconds === 'number'
                  ? data.updatedAt.seconds * 1000
                  : 0;
            return { payload: data.payload, updatedAtMs };
          }
        }
      } catch {
        // ignore firestore failure
      }
      return null;
    })(),
  ]);

  if (fsResult && srvResult) {
    return fsResult.updatedAtMs >= srvResult.updatedAtMs ? fsResult.payload : srvResult.payload;
  }
  if (fsResult) return fsResult.payload;
  if (srvResult) return srvResult.payload;
  return fallback;
}

export async function saveCmsSetting(key: string, payload: Record<string, unknown>) {
  const cleanPayload = cleanForFirestore(payload);
  if (auth.currentUser) {
    await setDoc(doc(db, 'cms_settings', key), {
      key,
      payload: cleanPayload,
      updatedAt: serverTimestamp(),
    });
    void apiFetch(`/api/admin/cms/${key}`, {
      method: 'PUT',
      body: JSON.stringify({ payload: cleanPayload }),
    }).catch(() => {});
    return;
  }
  await apiFetch(`/api/admin/cms/${key}`, {
    method: 'PUT',
    body: JSON.stringify({ payload: cleanPayload }),
  });
}

// Admin one-click seed of baseline catalog into cross-device store & Firestore
export async function seedBaselineCatalogToFirestore() {
  for (const c of SEED_COURSES) {
    const { id, ...rest } = c;
    await createOrUpdateDoc('courses', id, rest as unknown as Record<string, unknown>, true);
  }
  for (const b of SEED_BATCHES) {
    const { id, ...rest } = b;
    await createOrUpdateDoc('batches', id, rest as unknown as Record<string, unknown>, true);
  }
  for (const ev of SEED_EVENTS) {
    const { id, ...rest } = ev;
    await createOrUpdateDoc('events', id, rest as unknown as Record<string, unknown>, true);
  }
  for (const blog of SEED_BLOGS) {
    const { id, ...rest } = blog;
    await createOrUpdateDoc('blogs', id, rest as unknown as Record<string, unknown>, true);
  }
  for (const faq of SEED_FAQS) {
    const { id, ...rest } = faq;
    await createOrUpdateDoc('faqs', id, rest as unknown as Record<string, unknown>, true);
  }
  for (const m of SEED_MEDIA) {
    const { id, ...rest } = m;
    await createOrUpdateDoc('media_files', id, rest as unknown as Record<string, unknown>, true);
  }
  await saveCmsSetting('announcement', DEFAULT_ANNOUNCEMENT);
  await saveCmsSetting('pricing_plans', { items: DEFAULT_PRICING_PLANS });
  await saveCmsSetting('curriculum_categories', { items: DEFAULT_CURRICULUM_CATEGORIES });
  await saveCmsSetting('slot_config', DEFAULT_SLOT_CONFIG as unknown as Record<string, unknown>);
  if (auth.currentUser) {
    try {
      await setDoc(doc(db, 'cms_settings', 'seed_v1'), {
        key: 'seed_v1',
        payload: { initialized: true, at: new Date().toISOString() },
        updatedAt: serverTimestamp(),
      });
    } catch {
      // Server store already synced
    }
  }
}

// ---------------- Transactional Appointment Booking ----------------

export async function fetchBookedSlotKeysForDate(date: string): Promise<string[]> {
  const keys = new Set<string>();
  const overlay = await fetchPublicCatalogOverlay<{ id: string }>('booked_slots', `?date=${encodeURIComponent(date)}`);
  for (const item of overlay.items) {
    keys.add(item.id);
  }
  try {
    const q = query(
      collection(db, 'booked_slots'),
      where('date', '==', date),
      where('status', '==', 'active'),
      limit(50),
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      keys.add(d.id);
    }
  } catch {
    // Server overlay already returned active booked slots
  }
  return Array.from(keys);
}

export async function bookAppointmentAtomic(input: {
  requesterUid: string;
  parentName: string;
  studentClass: string;
  email: string;
  phone: string;
  appointmentType: string;
  mode: 'Online' | 'Offline';
  date: string;
  timeSlot: string;
  message: string;
}): Promise<{ appointmentId: string; slotKey: string }> {
  const appointmentId = makeDocId('appt');
  const slotKey = makeSlotKey(input.date, input.timeSlot, input.mode);
  const slotRef = doc(db, 'booked_slots', slotKey);
  const apptRef = doc(db, 'appointments', appointmentId);

  // Persist & atomically reserve on server first for all devices
  await apiFetch('/api/public/appointments', {
    method: 'POST',
    body: JSON.stringify({
      appointmentId,
      slotKey,
      ...input,
    }),
  });

  // Also mirror into Firestore when reachable
  try {
    await runTransaction(db, async (tx) => {
      const existingSlot = await tx.get(slotRef);
      if (existingSlot.exists() && existingSlot.data()?.status === 'active') {
        throw new Error('This time slot has already been reserved. Please choose another available slot.');
      }
      tx.set(slotRef, {
        date: input.date,
        timeSlot: input.timeSlot,
        mode: input.mode,
        appointmentId,
        status: 'active',
        createdAt: serverTimestamp(),
      });
      tx.set(apptRef, {
        requesterUid: input.requesterUid,
        parentName: input.parentName.trim(),
        studentClass: input.studentClass.trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        appointmentType: input.appointmentType,
        mode: input.mode,
        date: input.date,
        timeSlot: input.timeSlot,
        slotKey,
        message: input.message.trim(),
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (err instanceof Error && err.message.includes('already been reserved')) {
      throw err;
    }
    // Server store already persisted appointment
  }

  void apiFetch('/api/integrations/sync-sheet', {
    method: 'POST',
    body: JSON.stringify({
      worksheet: 'Appointments',
      recordId: appointmentId,
      payload: input,
    }),
  }).catch(() => {});

  return { appointmentId, slotKey };
}

// ---------------- Transactional Event Registration ----------------

export async function registerForEventAtomic(input: {
  eventId: string;
  eventTitle: string;
  registrantUid: string;
  participantName: string;
  parentOrContactName?: string;
  email: string;
  phone: string;
  studentClass?: string;
  schoolName?: string;
}): Promise<{ registrationId: string; status: 'Confirmed' | 'Waitlisted' }> {
  const registrationId = makeDocId('evreg');
  const eventRef = doc(db, 'events', input.eventId);
  const regRef = doc(db, 'event_registrations', registrationId);

  const serverRes = await apiFetch<{ registrationId: string; status: 'Confirmed' | 'Waitlisted' }>(
    '/api/public/event-registrations',
    {
      method: 'POST',
      body: JSON.stringify({ registrationId, ...input }),
    },
  );

  try {
    await runTransaction(db, async (tx) => {
      const evSnap = await tx.get(eventRef);
      let status = serverRes.status;
      if (evSnap.exists()) {
        const evData = evSnap.data() as JuniorEvent;
        if (evData.registeredCount >= evData.capacity) {
          status = 'Waitlisted';
        } else {
          status = 'Confirmed';
          tx.update(eventRef, {
            registeredCount: evData.registeredCount + 1,
            updatedAt: serverTimestamp(),
          });
        }
      }
      tx.set(regRef, {
        eventId: input.eventId,
        eventTitle: input.eventTitle,
        registrantUid: input.registrantUid,
        participantName: input.participantName.trim(),
        parentOrContactName: (input.parentOrContactName || '').trim(),
        email: input.email.trim(),
        phone: input.phone.trim(),
        studentClass: (input.studentClass || '').trim(),
        schoolName: (input.schoolName || '').trim(),
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  } catch {
    // Server store already persisted registration
  }

  void apiFetch('/api/integrations/sync-sheet', {
    method: 'POST',
    body: JSON.stringify({
      worksheet: 'EventRegistrations',
      recordId: registrationId,
      payload: { ...input, status: serverRes.status },
    }),
  }).catch(() => {});

  return serverRes;
}

// ---------------- Online Admissions ----------------

export async function submitAdmission(input: Omit<Admission, 'id' | 'applicationId' | 'status' | 'paymentStatus'>) {
  const id = makeDocId('adm');
  const applicationId = `NSXJ-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
  const normalizedSchool = input.schoolName.trim() || 'Not Specified';
  const payload = {
    ...input,
    studentName: input.studentName.trim(),
    studentClass: input.studentClass.trim(),
    dobOrAge: (input.dobOrAge || '').trim().slice(0, 30),
    schoolName: normalizedSchool.slice(0, 160),
    city: (input.city.trim() || 'Hubballi').slice(0, 80),
    parentName: input.parentName.trim(),
    parentEmail: input.parentEmail.trim(),
    parentPhone: input.parentPhone.trim(),
    courseTitle: input.courseTitle.trim().slice(0, 160),
    preferredLanguage: (input.preferredLanguage || 'English').slice(0, 40),
    notes: (input.notes || '').trim().slice(0, 1000),
  };

  let savedOnServer = false;
  try {
    await apiFetch('/api/public/admissions', {
      method: 'POST',
      body: JSON.stringify({ id, applicationId, ...payload }),
    });
    savedOnServer = true;
  } catch (serverErr) {
    if (!auth.currentUser) {
      // Will also try Firestore below; throw only if both fail
      void serverErr;
    }
  }

  try {
    await setDoc(doc(db, 'admissions', id), {
      ...payload,
      applicationId,
      status: 'Application Submitted',
      paymentStatus: 'Unpaid',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const consentId = makeDocId('cns');
    await setDoc(doc(db, 'consent_records', consentId), {
      userUid: payload.applicantUid,
      studentName: payload.studentName,
      guardianName: payload.parentName,
      guardianEmail: payload.parentEmail,
      consentType: 'admission',
      granted: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).catch(() => {});
  } catch (fsErr) {
    if (!savedOnServer) {
      handleFirestoreError(fsErr, OperationType.CREATE, `admissions/${id}`);
    }
  }

  void apiFetch('/api/integrations/sync-sheet', {
    method: 'POST',
    body: JSON.stringify({
      worksheet: 'Admissions',
      recordId: id,
      payload: { applicationId, ...payload },
    }),
  }).catch(() => {});

  return { id, applicationId };
}

export async function submitEnquiry(input: {
  submitterUid: string;
  name: string;
  email: string;
  phone: string;
  studentClass?: string;
  source: string;
  subject?: string;
  message: string;
}) {
  const id = makeDocId('enq');
  const payload = {
    submitterUid: input.submitterUid,
    name: input.name.trim(),
    email: input.email.trim(),
    phone: input.phone.trim(),
    studentClass: (input.studentClass || '').trim().slice(0, 40),
    source: input.source.trim().slice(0, 80),
    subject: (input.subject || 'General Enquiry').trim().slice(0, 160),
    message: input.message.trim().slice(0, 2000),
  };

  let savedOnServer = false;
  try {
    await apiFetch('/api/public/enquiries', {
      method: 'POST',
      body: JSON.stringify({ id, ...payload }),
    });
    savedOnServer = true;
  } catch {
    // Also attempt Firestore
  }

  try {
    await setDoc(doc(db, 'enquiries', id), {
      ...payload,
      pipelineStage: 'New',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!savedOnServer) {
      handleFirestoreError(err, OperationType.CREATE, `enquiries/${id}`);
    }
  }

  void apiFetch('/api/integrations/sync-sheet', {
    method: 'POST',
    body: JSON.stringify({
      worksheet: 'Enquiries',
      recordId: id,
      payload,
    }),
  }).catch(() => {});

  return id;
}

export async function submitSchoolPartnership(input: {
  requesterUid: string;
  schoolName: string;
  city: string;
  contactPerson: string;
  email: string;
  phone: string;
  requestType: 'AI Awareness Workshop' | 'Teacher Training' | 'Full School AI Program';
  estimatedStudents?: number;
  preferredDates?: string;
  notes?: string;
}) {
  const id = makeDocId('sch');
  const payload = {
    ...input,
    estimatedStudents: Math.max(1, Math.floor(Number(input.estimatedStudents || 100))),
  };

  let savedOnServer = false;
  try {
    await apiFetch('/api/public/school-partnerships', {
      method: 'POST',
      body: JSON.stringify({ id, ...payload }),
    });
    savedOnServer = true;
  } catch {
    // Also attempt Firestore
  }

  try {
    await setDoc(doc(db, 'school_partnerships', id), {
      ...payload,
      status: 'Requested',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    if (!savedOnServer) {
      handleFirestoreError(err, OperationType.CREATE, `school_partnerships/${id}`);
    }
  }

  void apiFetch('/api/integrations/sync-sheet', {
    method: 'POST',
    body: JSON.stringify({
      worksheet: 'SchoolPartnerships',
      recordId: id,
      payload,
    }),
  }).catch(() => {});

  return id;
}

// ---------------- Staff / Portal Queries & Cross-Device Admin Helpers ----------------

export interface AdminSyncSnapshot {
  collections: Record<string, Record<string, unknown>[]>;
  deletedIds: Record<string, string[]>;
  cmsSettings: Record<string, Record<string, unknown>>;
}

export async function fetchAdminServerSync(): Promise<AdminSyncSnapshot> {
  return apiFetch<AdminSyncSnapshot>('/api/admin/sync');
}

export async function fetchScopedDocs<T>(
  collectionName: string,
  constraints: ReturnType<typeof where>[] = [],
): Promise<T[]> {
  try {
    const q = query(collection(db, collectionName), ...constraints, limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, collectionName);
  }
}

export async function createOrUpdateDoc(
  collectionName: string,
  id: string,
  data: Record<string, unknown>,
  isNew: boolean,
  seedBase?: Record<string, unknown>,
) {
  const cleanData = cleanForFirestore(data);
  const cleanSeed = seedBase ? cleanForFirestore(seedBase) : undefined;

  if (auth.currentUser) {
    const ref = doc(db, collectionName, id);
    if (isNew) {
      await setDoc(ref, {
        ...cleanData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (snap.exists()) {
        await updateDoc(ref, {
          ...cleanData,
          updatedAt: serverTimestamp(),
        });
      } else if (cleanSeed) {
        await setDoc(ref, {
          ...cleanSeed,
          ...cleanData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(
          ref,
          {
            ...cleanData,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      }
    }
    void apiFetch(
      isNew ? `/api/admin/collection/${collectionName}` : `/api/admin/collection/${collectionName}/${id}`,
      {
        method: isNew ? 'POST' : 'PATCH',
        body: JSON.stringify(isNew ? { id, data: cleanData } : { data: cleanData, seedBase: cleanSeed }),
      },
    ).catch(() => {});
    return;
  }

  await apiFetch(
    isNew ? `/api/admin/collection/${collectionName}` : `/api/admin/collection/${collectionName}/${id}`,
    {
      method: isNew ? 'POST' : 'PATCH',
      body: JSON.stringify(isNew ? { id, data: cleanData } : { data: cleanData, seedBase: cleanSeed }),
    },
  );
}

export async function removeDoc(collectionName: string, id: string) {
  if (auth.currentUser) {
    await deleteDoc(doc(db, collectionName, id));
    await recordCloudTombstone(collectionName, id);
    void apiFetch(`/api/admin/collection/${collectionName}/${id}`, {
      method: 'DELETE',
    }).catch(() => {});
    return;
  }
  await apiFetch(`/api/admin/collection/${collectionName}/${id}`, {
    method: 'DELETE',
  });
}

export async function syncLocalServerToFirestore(): Promise<number> {
  if (!auth.currentUser) return 0;
  let syncedCount = 0;
  try {
    const syncSnap = await fetchAdminServerSync();
    for (const [col, items] of Object.entries(syncSnap.collections || {})) {
      if (!Array.isArray(items)) continue;
      for (const raw of items) {
        const rec = raw as Record<string, unknown> & { id?: string; uid?: string };
        const docId = rec.id || rec.uid;
        if (!docId || typeof docId !== 'string') continue;
        const clean = cleanForFirestore(rec);
        try {
          const ref = doc(db, col, docId);
          const existing = await getDoc(ref);
          if (!existing.exists()) {
            await setDoc(ref, { ...clean, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
            syncedCount += 1;
          } else {
            await updateDoc(ref, { ...clean, updatedAt: serverTimestamp() });
            syncedCount += 1;
          }
        } catch {
          // Skip docs that fail strict schema rules
        }
      }
    }
    for (const [key, payload] of Object.entries(syncSnap.cmsSettings || {})) {
      if (!payload || typeof payload !== 'object') continue;
      try {
        await setDoc(doc(db, 'cms_settings', key), {
          key,
          payload: cleanForFirestore(payload as Record<string, unknown>),
          updatedAt: serverTimestamp(),
        });
        syncedCount += 1;
      } catch {
        // ignore
      }
    }
  } catch {
    // ignore
  }
  return syncedCount;
}

export async function logAuditEvent(actorUid: string, actorEmail: string, action: string, targetCollection: string, targetId: string, details = '') {
  const id = makeDocId('aud');
  void apiFetch('/api/admin/collection/audit_logs', {
    method: 'POST',
    body: JSON.stringify({
      id,
      data: {
        actorUid,
        actorEmail,
        action,
        targetCollection,
        targetId,
        details,
      },
    }),
  }).catch(() => {});

  if (auth.currentUser) {
    try {
      await setDoc(doc(db, 'audit_logs', id), {
        actorUid,
        actorEmail,
        action,
        targetCollection,
        targetId,
        details,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Audit logging should not block main workflow
    }
  }
}

export async function createNotification(input: {
  recipientUid: string;
  channel: 'in_app' | 'email' | 'whatsapp';
  template: string;
  title: string;
  body: string;
  recipientContact?: string;
}) {
  let deliveryStatus: 'delivered' | 'queued' | 'not_configured' | 'failed' = 'delivered';
  if (input.channel === 'email' || input.channel === 'whatsapp') {
    try {
      const res = await apiFetch<{ deliveryStatus: 'delivered' | 'not_configured' | 'failed' }>(
        '/api/notifications/dispatch',
        {
          method: 'POST',
          body: JSON.stringify({
            channel: input.channel,
            to: input.recipientContact || '',
            subject: input.title,
            body: input.body,
            template: input.template,
          }),
        },
      );
      deliveryStatus = res.deliveryStatus;
    } catch {
      deliveryStatus = 'failed';
    }
  }
  const id = makeDocId('ntf');
  if (auth.currentUser) {
    try {
      await setDoc(doc(db, 'notifications', id), {
        recipientUid: input.recipientUid,
        channel: input.channel,
        template: input.template,
        title: input.title,
        body: input.body,
        deliveryStatus,
        read: false,
        createdAt: serverTimestamp(),
      });
    } catch {
      // Do not fail workflow when email/in-app notification write is skipped for server-auth session
    }
  }
}

// ---------------- PDF & Excel / CSV Generators ----------------

export function downloadCertificatePdf(cert: CertificateRecord) {
  const docPdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
  const w = docPdf.internal.pageSize.getWidth();
  const h = docPdf.internal.pageSize.getHeight();

  docPdf.setFillColor(248, 250, 255);
  docPdf.rect(0, 0, w, h, 'F');
  docPdf.setDrawColor(16, 22, 65);
  docPdf.setLineWidth(8);
  docPdf.rect(24, 24, w - 48, h - 48);
  docPdf.setDrawColor(53, 197, 230);
  docPdf.setLineWidth(2);
  docPdf.rect(36, 36, w - 72, h - 72);

  docPdf.setTextColor(16, 22, 65);
  docPdf.setFontSize(22);
  docPdf.text('NATTON SKILLX JUNIOR', w / 2, 105, { align: 'center' });

  docPdf.setTextColor(8, 106, 157);
  docPdf.setFontSize(34);
  docPdf.text('Certificate of Achievement', w / 2, 165, { align: 'center' });

  docPdf.setTextColor(51, 65, 85);
  docPdf.setFontSize(14);
  docPdf.text('This is proudly presented to', w / 2, 220, { align: 'center' });

  docPdf.setTextColor(244, 123, 32);
  docPdf.setFontSize(30);
  docPdf.text(cert.recipientName, w / 2, 270, { align: 'center' });

  docPdf.setTextColor(51, 65, 85);
  docPdf.setFontSize(15);
  docPdf.text(`for successfully completing ${cert.courseOrEventTitle}`, w / 2, 325, { align: 'center' });
  docPdf.text(cert.title, w / 2, 355, { align: 'center' });

  docPdf.setFontSize(11);
  docPdf.text(`Certificate ID: ${cert.certificateCode}`, 70, h - 80);
  docPdf.text(`Issued Date: ${cert.issuedDate}`, 70, h - 60);
  docPdf.text(`Issued By: ${cert.issuedBy}`, w - 70, h - 70, { align: 'right' });

  docPdf.save(`${cert.certificateCode}_${cert.recipientName.replace(/\s+/g, '_')}.pdf`);
}

export function downloadPaymentReceiptPdf(payment: PaymentRecord) {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  pdf.setFillColor(16, 22, 65);
  pdf.rect(0, 0, 595, 90, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(20);
  pdf.text('NATTON SkillX Junior — Fee Receipt', 40, 54);

  pdf.setTextColor(16, 22, 65);
  pdf.setFontSize(12);
  let y = 135;
  const rows = [
    ['Invoice Number', payment.invoiceNumber],
    ['Student Name', payment.studentName],
    ['Program / Course', payment.courseTitle],
    ['Payment Method', payment.method],
    ['Payment Status', payment.status],
    ['Amount', `INR ${payment.amount.toLocaleString('en-IN')}`],
    ['Discount Applied', `INR ${(payment.discount || 0).toLocaleString('en-IN')}`],
    ['Reference ID', payment.gatewayPaymentId || payment.id],
    ['Organization', `${BRAND_CONTACT.company} (${BRAND_CONTACT.website})`],
    ['Contact', `${BRAND_CONTACT.phone} | ${BRAND_CONTACT.email}`],
  ];
  for (const [k, v] of rows) {
    pdf.setFont('helvetica', 'bold');
    pdf.text(`${k}:`, 40, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(String(v), 200, y);
    y += 28;
  }
  pdf.save(`Receipt_${payment.invoiceNumber}.pdf`);
}

export function downloadAdmissionLetterPdf(adm: Admission) {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  pdf.setFillColor(8, 106, 157);
  pdf.rect(0, 0, 595, 85, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(18);
  pdf.text('NATTON SkillX Junior — Admission Confirmation', 40, 52);

  pdf.setTextColor(16, 22, 65);
  pdf.setFontSize(12);
  let y = 130;
  const lines = [
    `Application ID: ${adm.applicationId}`,
    `Student Name: ${adm.studentName} (${adm.studentClass})`,
    `School: ${adm.schoolName}, ${adm.city}`,
    `Parent / Guardian: ${adm.parentName} (${adm.parentEmail})`,
    `Selected Course: ${adm.courseTitle}`,
    `Learning Mode: ${adm.mode}`,
    `Admission Status: ${adm.status}`,
    `Payment Status: ${adm.paymentStatus}`,
    '',
    'Guardian consent and child privacy acknowledgements are recorded.',
    `Support: ${BRAND_CONTACT.phone} | ${BRAND_CONTACT.email}`,
  ];
  for (const line of lines) {
    pdf.text(line, 40, y);
    y += 24;
  }
  pdf.save(`Admission_${adm.applicationId}.pdf`);
}

export function downloadBrochurePdf(courses: Course[]) {
  const pdf = new jsPDF({ unit: 'pt', format: 'a4' });
  pdf.setFillColor(16, 22, 65);
  pdf.rect(0, 0, 595, 105, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.setFontSize(22);
  pdf.text('NATTON SkillX Junior — Program Brochure', 40, 50);
  pdf.setFontSize(11);
  pdf.text('Little Minds. Big Ideas. Limitless Futures. | Class 4 to Class 12 & Educators', 40, 76);

  let y = 140;
  pdf.setTextColor(16, 22, 65);
  for (const c of courses.slice(0, 6)) {
    if (y > 700) {
      pdf.addPage();
      y = 50;
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text(`${c.title} (${c.targetClass}) — ${c.mode}`, 40, y);
    y += 18;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const wrapped = pdf.splitTextToSize(c.summary, 515);
    pdf.text(wrapped, 40, y);
    y += wrapped.length * 14 + 14;
  }

  y += 10;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.text('Flexible Learning Plans:', 40, y);
  y += 18;
  pdf.setFont('helvetica', 'normal');
  pdf.text('• Weekday AI Classes: Mon–Fri | 6:00 PM – 7:00 PM | Online | INR 1,999', 40, y);
  y += 16;
  pdf.text('• Weekend AI Classes: Sat–Sun | 6:00 PM – 8:00 PM | Offline | INR 999', 40, y);
  y += 24;
  pdf.text(`Hubballi & Bengaluru, Karnataka | ${BRAND_CONTACT.phone} | ${BRAND_CONTACT.email}`, 40, y);
  pdf.save('NATTON_SkillX_Junior_Brochure.pdf');
}

export function exportRowsToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportRowsToCsv(filename: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const csv = XLSX.utils.sheet_to_csv(ws);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function verifyCertificateByCode(certIdOrCode: string): Promise<CertificateRecord | null> {
  try {
    const res = await fetch(`/api/public/certificates/${encodeURIComponent(certIdOrCode)}`, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { certificate?: CertificateRecord | null };
      if (data.certificate) return data.certificate;
    }
  } catch {
    // Fallback to Firestore
  }
  try {
    const snap = await getDoc(doc(db, 'certificates', certIdOrCode));
    if (snap.exists()) {
      return { id: snap.id, ...(snap.data() as Omit<CertificateRecord, 'id'>) };
    }
  } catch {
    // ignore
  }
  return null;
}

export async function fetchAllStaffUsers(): Promise<UserAccount[]> {
  return fetchScopedDocs<UserAccount>('users');
}

export async function fetchStaffInvites(): Promise<StaffInvite[]> {
  return fetchScopedDocs<StaffInvite>('staff_invites');
}

export async function fetchAllEnrollmentsForStaff(): Promise<Enrollment[]> {
  return fetchScopedDocs<Enrollment>('enrollments');
}

export async function fetchAllAssignmentsForCourse(courseId?: string): Promise<Assignment[]> {
  if (courseId) {
    return fetchScopedDocs<Assignment>('assignments', [where('courseId', '==', courseId)]);
  }
  return fetchScopedDocs<Assignment>('assignments');
}

export async function fetchAllSubmissions(): Promise<AssignmentSubmission[]> {
  return fetchScopedDocs<AssignmentSubmission>('assignment_submissions');
}

export async function fetchQuizzes(): Promise<Quiz[]> {
  return fetchScopedDocs<Quiz>('quizzes');
}

export async function fetchAttendanceRecords(): Promise<AttendanceRecord[]> {
  return fetchScopedDocs<AttendanceRecord>('attendance');
}

export async function fetchAppointments(): Promise<Appointment[]> {
  return fetchScopedDocs<Appointment>('appointments');
}

export async function fetchEventRegistrations(): Promise<EventRegistration[]> {
  return fetchScopedDocs<EventRegistration>('event_registrations');
}

export async function fetchEnquiries(): Promise<Enquiry[]> {
  return fetchScopedDocs<Enquiry>('enquiries');
}

export async function fetchPayments(): Promise<PaymentRecord[]> {
  return fetchScopedDocs<PaymentRecord>('payments');
}

export async function fetchSchoolPartnerships(): Promise<SchoolPartnership[]> {
  return fetchScopedDocs<SchoolPartnership>('school_partnerships');
}
