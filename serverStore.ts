import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function resolveStoreBaseDir(): string {
  try {
    if (typeof __dirname === 'string' && __dirname) {
      return __dirname;
    }
  } catch {
    // ESM runtime without __dirname
  }
  try {
    const metaUrl = import.meta.url;
    if (typeof metaUrl === 'string' && metaUrl) {
      return path.dirname(fileURLToPath(metaUrl));
    }
  } catch {
    // CJS runtime without import.meta.url
  }
  return process.cwd();
}

export const STORE_DIR = process.env.VERCEL
  ? path.join('/tmp', 'nsxj-data')
  : path.resolve(resolveStoreBaseDir(), '.data');
const STORE_FILE = path.join(STORE_DIR, 'platform-store.json');

export interface PlatformStoreData {
  collections: Record<string, Record<string, Record<string, unknown>>>;
  deletedIds: Record<string, string[]>;
  cmsSettings: Record<string, Record<string, unknown>>;
}

export const PUBLIC_CATALOG_COLLECTIONS = new Set([
  'courses',
  'batches',
  'events',
  'blogs',
  'faqs',
  'student_projects',
  'testimonials',
  'media_files',
  'booked_slots',
]);

export const ADMIN_COLLECTIONS = new Set([
  ...PUBLIC_CATALOG_COLLECTIONS,
  'admissions',
  'enquiries',
  'appointments',
  'event_registrations',
  'payments',
  'school_partnerships',
  'enrollments',
  'certificates',
  'users',
  'staff_invites',
  'audit_logs',
  'consent_records',
]);

export const ALLOWED_CMS_KEYS = new Set([
  'announcement',
  'pricing_plans',
  'curriculum_categories',
  'slot_config',
  'seo_settings',
]);

export const isSafeDocId = (val: unknown): val is string =>
  typeof val === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(val);

export const makeServerDocId = (prefix: string): string =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`.replace(/[^a-zA-Z0-9_-]/g, '_');

export const sanitizeString = (val: unknown, maxLen = 2000): string => {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
};

export const sanitizeSafeUrl = (val: unknown, maxLen = 400): string => {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim().slice(0, maxLen);
  if (!trimmed) return '';
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, maxLen);
    }
  } catch {
    return '';
  }
  return '';
};

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export function sanitizePlainObject(input: unknown, depth = 0): Record<string, unknown> {
  if (depth > 4 || !input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    if (FORBIDDEN_KEYS.has(key) || key.length > 80) continue;
    if (value === null || typeof value === 'boolean') {
      out[key] = value;
    } else if (typeof value === 'number') {
      if (Number.isFinite(value)) out[key] = value;
    } else if (typeof value === 'string') {
      if (key.toLowerCase().includes('url') || key === 'meetingLink') {
        out[key] = sanitizeSafeUrl(value, 500);
      } else {
        out[key] = sanitizeString(value, 20000);
      }
    } else if (Array.isArray(value)) {
      out[key] = value.slice(0, 50).map((item) => {
        if (typeof item === 'string') return sanitizeString(item, 500);
        if (typeof item === 'number' && Number.isFinite(item)) return item;
        if (typeof item === 'boolean') return item;
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          return sanitizePlainObject(item, depth + 1);
        }
        return null;
      }).filter((x) => x !== null);
    } else if (typeof value === 'object') {
      out[key] = sanitizePlainObject(value, depth + 1);
    }
  }
  return out;
}

function createEmptyStore(): PlatformStoreData {
  return {
    collections: {},
    deletedIds: {},
    cmsSettings: {},
  };
}

function loadStoreFromDisk(): PlatformStoreData {
  try {
    if (!fs.existsSync(STORE_FILE)) {
      return createEmptyStore();
    }
    const raw = fs.readFileSync(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<PlatformStoreData>;
    return {
      collections: parsed.collections && typeof parsed.collections === 'object' ? parsed.collections : {},
      deletedIds: parsed.deletedIds && typeof parsed.deletedIds === 'object' ? parsed.deletedIds : {},
      cmsSettings: parsed.cmsSettings && typeof parsed.cmsSettings === 'object' ? parsed.cmsSettings : {},
    };
  } catch {
    return createEmptyStore();
  }
}

let storeCache: PlatformStoreData = loadStoreFromDisk();
let lastLoadedMtimeMs = (() => {
  try {
    return fs.existsSync(STORE_FILE) ? fs.statSync(STORE_FILE).mtimeMs : 0;
  } catch {
    return 0;
  }
})();

function getStore(): PlatformStoreData {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const mtime = fs.statSync(STORE_FILE).mtimeMs;
      if (mtime > lastLoadedMtimeMs) {
        storeCache = loadStoreFromDisk();
        lastLoadedMtimeMs = mtime;
      }
    }
  } catch {
    // Keep existing cache on transient stat errors
  }
  return storeCache;
}

function persistStore(): void {
  fs.mkdirSync(STORE_DIR, { recursive: true });
  const tmpPath = `${STORE_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(storeCache, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_FILE);
  try {
    lastLoadedMtimeMs = fs.statSync(STORE_FILE).mtimeMs;
  } catch {
    lastLoadedMtimeMs = Date.now();
  }
}

export function listStoreCollection(collectionName: string): Record<string, unknown>[] {
  const bucket = getStore().collections[collectionName] || {};
  return Object.entries(bucket)
    .map(([id, data]) => ({ ...data, id }))
    .sort((a, b) => Number((b as { _createdAtMs?: number })._createdAtMs || 0) - Number((a as { _createdAtMs?: number })._createdAtMs || 0));
}

export function getStoreDoc(collectionName: string, id: string): Record<string, unknown> | null {
  const bucket = getStore().collections[collectionName];
  if (!bucket || !bucket[id]) return null;
  return { ...bucket[id], id };
}

export function getStoreDeletedIds(collectionName: string): string[] {
  return [...(getStore().deletedIds[collectionName] || [])];
}

export function upsertStoreDoc(
  collectionName: string,
  id: string,
  data: Record<string, unknown>,
  isNew: boolean,
): Record<string, unknown> {
  const store = getStore();
  if (!store.collections[collectionName]) {
    store.collections[collectionName] = {};
  }
  const existing = store.collections[collectionName][id] || {};
  const now = Date.now();
  const clean = sanitizePlainObject(data);
  const record: Record<string, unknown> = {
    ...(isNew ? {} : existing),
    ...clean,
    id,
    _createdAtMs: Number((existing as { _createdAtMs?: number })._createdAtMs || clean._createdAtMs || now),
    _updatedAtMs: now,
  };
  store.collections[collectionName][id] = record;

  // Un-delete if re-created with same id
  if (store.deletedIds[collectionName]) {
    store.deletedIds[collectionName] = store.deletedIds[collectionName].filter((x) => x !== id);
  }
  persistStore();
  return record;
}

export function deleteStoreDoc(collectionName: string, id: string): void {
  const store = getStore();
  if (store.collections[collectionName]) {
    delete store.collections[collectionName][id];
  }
  if (!store.deletedIds[collectionName]) {
    store.deletedIds[collectionName] = [];
  }
  if (!store.deletedIds[collectionName].includes(id)) {
    store.deletedIds[collectionName].push(id);
  }
  persistStore();
}

export function getStoreCmsSetting(key: string): Record<string, unknown> | null {
  const s = getStore();
  return s.cmsSettings[key] ? { ...s.cmsSettings[key] } : null;
}

export function setStoreCmsSetting(key: string, payload: Record<string, unknown>): void {
  const store = getStore();
  store.cmsSettings[key] = sanitizePlainObject(payload);
  persistStore();
}

export function getAllStoreCmsSettings(): Record<string, Record<string, unknown>> {
  return { ...getStore().cmsSettings };
}

export function reserveStoreAppointmentAtomic(input: {
  appointmentId: string;
  slotKey: string;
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
}): { appointmentId: string; slotKey: string } {
  const existingSlot = getStoreDoc('booked_slots', input.slotKey);
  if (existingSlot && existingSlot.status === 'active') {
    throw new Error('This time slot has already been reserved. Please choose another available slot.');
  }
  upsertStoreDoc(
    'booked_slots',
    input.slotKey,
    {
      date: input.date,
      timeSlot: input.timeSlot,
      mode: input.mode,
      appointmentId: input.appointmentId,
      status: 'active',
    },
    true,
  );
  upsertStoreDoc(
    'appointments',
    input.appointmentId,
    {
      requesterUid: input.requesterUid,
      parentName: input.parentName,
      studentClass: input.studentClass,
      email: input.email,
      phone: input.phone,
      appointmentType: input.appointmentType,
      mode: input.mode,
      date: input.date,
      timeSlot: input.timeSlot,
      slotKey: input.slotKey,
      message: input.message,
      status: 'Pending',
    },
    true,
  );
  return { appointmentId: input.appointmentId, slotKey: input.slotKey };
}
