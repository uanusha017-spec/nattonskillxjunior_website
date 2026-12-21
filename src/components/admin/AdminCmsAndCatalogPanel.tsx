import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bold,
  CheckCircle2,
  Code,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  Heading2,
  Heading3,
  Italic,
  List,
  Minus,
  Plus,
  Quote,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_CURRICULUM_CATEGORIES,
  DEFAULT_PRICING_PLANS,
  GENERATED_ILLUSTRATIONS,
  PAGE_FAQ_CATEGORIES,
  type CurriculumCategoryItem,
} from '../../data/seedCatalog.ts';
import { apiFetch, createOrUpdateDoc, makeDocId, removeDoc, saveCmsSetting } from '../../services/firestoreService.ts';
import { WordPressArticleRenderer } from '../WordPressArticleRenderer.tsx';
import type {
  Batch,
  BlogPost,
  Course,
  FaqItem,
  MediaFile,
  PricingPlanConfig,
  StudentProject,
  Testimonial,
} from '../../types/platform.ts';

interface Props {
  courses: Course[];
  batches: Batch[];
  blogs: BlogPost[];
  faqs: FaqItem[];
  projects: StudentProject[];
  testimonials: Testimonial[];
  mediaFiles: MediaFile[];
  pricingPlans: PricingPlanConfig[];
  categories: CurriculumCategoryItem[];
  announcement: typeof DEFAULT_ANNOUNCEMENT;
  isAdmin: boolean;
  firebaseLinked: boolean;
  onConnectGoogle: () => Promise<void>;
  onRefresh: () => Promise<void>;
}

const filterCategories = (list: CurriculumCategoryItem[]) =>
  list.filter(
    (c) =>
      c.id !== ['cat', 'robotics'].join('-') &&
      !c.title.toLowerCase().includes('smart technology'),
  );

export function AdminCmsAndCatalogPanel({
  courses,
  batches,
  blogs,
  faqs,
  projects,
  testimonials,
  mediaFiles,
  pricingPlans,
  categories,
  announcement,
  isAdmin,
  firebaseLinked,
  onConnectGoogle,
  onRefresh,
}: Props) {
  const [subTab, setSubTab] = useState<'cms' | 'courses' | 'batches' | 'blogs' | 'faqs' | 'showcase' | 'media'>('cms');
  const [note, setNote] = useState('');
  const [needsGoogleSync, setNeedsGoogleSync] = useState(false);

  // CMS Announcement + Pricing + Categories
  const [annText, setAnnText] = useState(announcement.text);
  const [annEnabled, setAnnEnabled] = useState(announcement.enabled);
  const [plansState, setPlansState] = useState<PricingPlanConfig[]>(pricingPlans.length ? pricingPlans : DEFAULT_PRICING_PLANS);
  const [catsState, setCatsState] = useState<CurriculumCategoryItem[]>(
    filterCategories(categories.length ? categories : DEFAULT_CURRICULUM_CATEGORIES),
  );
  const [newCatTitle, setNewCatTitle] = useState('');
  const [newCatDesc, setNewCatDesc] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('ai-explorer-creator');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);

  useEffect(() => {
    setAnnText(announcement.text);
    setAnnEnabled(announcement.enabled);
  }, [announcement.text, announcement.enabled]);

  useEffect(() => {
    if (pricingPlans.length) setPlansState(pricingPlans);
  }, [pricingPlans]);

  useEffect(() => {
    setCatsState(filterCategories(categories.length ? categories : DEFAULT_CURRICULUM_CATEGORIES));
  }, [categories]);

  // Courses CRUD
  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [cTitle, setCTitle] = useState('');
  const [cProgram, setCProgram] = useState<Course['program']>('AI Explorer & Creator');
  const [cCategory, setCCategory] = useState('Artificial Intelligence and Generative AI');
  const [cLevel, setCLevel] = useState<Course['level']>('Beginner');
  const [cTargetClass, setCTargetClass] = useState('Class 4–12');
  const [cMode, setCMode] = useState<Course['mode']>('Online & Offline');
  const [cDuration, setCDuration] = useState('8 Weeks');
  const [cFee, setCFee] = useState(1999);
  const [cBilling, setCBilling] = useState('Configured by Admin');
  const [cSummary, setCSummary] = useState('');
  const [cDraft, setCDraft] = useState(false);
  const [cPublished, setCPublished] = useState(true);
  const [courseSearch, setCourseSearch] = useState('');
  const [aiSylBusy, setAiSylBusy] = useState(false);
  const [generatedSyllabus, setGeneratedSyllabus] = useState<{ title: string; topics: string[] }[]>([]);

  // Batches CRUD
  const [editingBatchId, setEditingBatchId] = useState<string | null>(null);
  const [bName, setBName] = useState('');
  const [bCourseId, setBCourseId] = useState(courses[0]?.id || 'course_ai_explorer_creator');
  const [bDays, setBDays] = useState('Monday to Friday');
  const [bTime, setBTime] = useState('6:00 PM to 7:00 PM IST');
  const [bMode, setBMode] = useState<'Online' | 'Offline'>('Online');
  const [bMeeting, setBMeeting] = useState('');
  const [bCapacity, setBCapacity] = useState(25);
  const [bStatus, setBStatus] = useState<Batch['status']>('Open');

  // WordPress-Style Blogs CRUD
  const blogTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogTitle, setBlogTitle] = useState('');
  const [blogSlug, setBlogSlug] = useState('');
  const [blogSlugEdited, setBlogSlugEdited] = useState(false);
  const [blogCat, setBlogCat] = useState('Parent Guide');
  const [blogTags, setBlogTags] = useState('AI for Kids, Safe AI, Class 4-12');
  const [blogFeatured, setBlogFeatured] = useState(false);
  const [blogAuthorName, setBlogAuthorName] = useState('NATTON SkillX Junior Academic Team');
  const [blogAuthorBio, setBlogAuthorBio] = useState(
    'Academic mentors at NATTON SkillX Junior focused on safe AI learning, coding foundations, and NEP 2020 classroom workflows.',
  );
  const [blogPublishedAt, setBlogPublishedAt] = useState(() => new Date().toISOString().slice(0, 10));
  const [blogReadingTime, setBlogReadingTime] = useState('4 min read');
  const [blogExcerpt, setBlogExcerpt] = useState('');
  const [blogContent, setBlogContent] = useState('');
  const [blogImageUrl, setBlogImageUrl] = useState('');
  const [blogStatus, setBlogStatus] = useState<BlogPost['status']>('published');
  const [blogSeoTitle, setBlogSeoTitle] = useState('');
  const [blogMetaDesc, setBlogMetaDesc] = useState('');
  const [blogFocusKw, setBlogFocusKw] = useState('');
  const [blogEditorTab, setBlogEditorTab] = useState<'write' | 'preview'>('write');
  const [blogSearch, setBlogSearch] = useState('');
  const [aiBlogBusy, setAiBlogBusy] = useState(false);

  // FAQs CRUD
  const [editingFaqId, setEditingFaqId] = useState<string | null>(null);
  const [faqQ, setFaqQ] = useState('');
  const [faqA, setFaqA] = useState('');
  const [faqCat, setFaqCat] = useState<string>(PAGE_FAQ_CATEGORIES[0]);
  const [faqOrder, setFaqOrder] = useState<number>(faqs.length + 1);
  const [faqPublished, setFaqPublished] = useState(true);
  const [faqFilterCat, setFaqFilterCat] = useState('All');
  const [faqSearch, setFaqSearch] = useState('');

  // Projects & Testimonials CRUD
  const [editingProjId, setEditingProjId] = useState<string | null>(null);
  const [projTitle, setProjTitle] = useState('');
  const [projCat, setProjCat] = useState('AI & Coding');
  const [projStudent, setProjStudent] = useState('');
  const [projClass, setProjClass] = useState('Class 7');
  const [projSummary, setProjSummary] = useState('');
  const [projConsent, setProjConsent] = useState(true);
  const [projApproved, setProjApproved] = useState(true);

  const [editingTestId, setEditingTestId] = useState<string | null>(null);
  const [testAuthor, setTestAuthor] = useState('');
  const [testRole, setTestRole] = useState('Parent');
  const [testQuote, setTestQuote] = useState('');
  const [testApproved, setTestApproved] = useState(true);

  // Media CRUD
  const [editingMediaId, setEditingMediaId] = useState<string | null>(null);
  const [mTitle, setMTitle] = useState('');
  const [mCat, setMCat] = useState<MediaFile['category']>('Session Photo');
  const [mUrl, setMUrl] = useState('');
  const [mAlt, setMAlt] = useState('');
  const [mConsent, setMConsent] = useState(true);
  const [mPublished, setMPublished] = useState(true);

  const runDbWrite = async (fn: () => Promise<void>) => {
    setNeedsGoogleSync(false);
    try {
      await fn();
    } catch (err) {
      const raw = err instanceof Error ? err.message : String(err);
      if (
        raw.includes('Unauthorized') ||
        raw.includes('Forbidden') ||
        raw.includes('Missing or insufficient permissions') ||
        raw.includes('"operationType"')
      ) {
        if (!firebaseLinked) setNeedsGoogleSync(true);
        setNote('Please sign in with an authorized administrator session to save changes.');
      } else {
        setNote(raw || 'Unable to complete operation.');
      }
    }
  };

  // ---------------- CMS Settings ----------------
  const saveSettingsAll = async () => {
    await runDbWrite(async () => {
      await saveCmsSetting('announcement', { ...announcement, enabled: annEnabled, text: annText });
      await saveCmsSetting('pricing_plans', { items: plansState });
      await saveCmsSetting('curriculum_categories', { items: filterCategories(catsState) });
      setNote('Saved Announcement, Pricing Plans, and Curriculum Categories.');
      await onRefresh();
    });
  };

  const handleSaveCategoryLocal = () => {
    if (!newCatTitle.trim() || !newCatDesc.trim()) return;
    if (editingCatId) {
      setCatsState((prev) =>
        prev.map((c) =>
          c.id === editingCatId
            ? { ...c, title: newCatTitle.trim(), shortDescription: newCatDesc.trim(), targetSlug: newCatSlug.trim() || c.targetSlug }
            : c,
        ),
      );
      setEditingCatId(null);
    } else {
      setCatsState((prev) => [
        ...prev,
        {
          id: makeDocId('cat'),
          title: newCatTitle.trim(),
          shortDescription: newCatDesc.trim(),
          accentHex: '#086A9D',
          targetSlug: newCatSlug.trim() || 'ai-explorer-creator',
          isDraftProposal: true,
          published: true,
        },
      ]);
    }
    setNewCatTitle('');
    setNewCatDesc('');
    setNote('Category updated locally — click Save CMS Settings to persist across all devices.');
  };

  // ---------------- Courses ----------------
  const resetCourseForm = () => {
    setEditingCourseId(null);
    setCTitle('');
    setCProgram('AI Explorer & Creator');
    setCCategory('Artificial Intelligence and Generative AI');
    setCLevel('Beginner');
    setCTargetClass('Class 4–12');
    setCMode('Online & Offline');
    setCDuration('8 Weeks');
    setCFee(1999);
    setCBilling('Configured by Admin');
    setCSummary('');
    setCDraft(false);
    setCPublished(true);
    setGeneratedSyllabus([]);
  };

  const handleGenerateSyllabus = async () => {
    if (!cTitle.trim()) return;
    setAiSylBusy(true);
    try {
      const res = await apiFetch<{ draft: { modules?: { title: string; topics: string[] }[] } }>('/api/ai/generate-syllabus', {
        method: 'POST',
        body: JSON.stringify({ targetClass: cTargetClass, subject: cTitle, level: cLevel, duration: cDuration }),
      });
      if (res.draft?.modules) {
        setGeneratedSyllabus(res.draft.modules);
        setCDraft(true);
        setNote('AI syllabus draft generated for your review.');
      }
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Syllabus generator unavailable.');
    } finally {
      setAiSylBusy(false);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDbWrite(async () => {
      const isNew = !editingCourseId;
      const id = editingCourseId || makeDocId('course');
      const existing = editingCourseId ? courses.find((c) => c.id === editingCourseId) : undefined;
      const slug =
        existing?.slug ||
        cTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') ||
        id;
      await createOrUpdateDoc(
        'courses',
        id,
        {
          slug,
          title: cTitle.trim(),
          program: cProgram,
          category: cCategory.trim() || 'Artificial Intelligence and Generative AI',
          level: cLevel,
          targetClass: cTargetClass.trim(),
          mode: cMode,
          duration: cDuration.trim() || '8 Weeks',
          feeAmount: Number(cFee),
          billingPeriod: cBilling.trim() || 'Configured by Admin',
          isDraftProposal: cDraft,
          published: cPublished,
          summary: cSummary.trim(),
          ...(generatedSyllabus.length > 0 ? { syllabus: generatedSyllabus } : existing?.syllabus ? { syllabus: existing.syllabus } : {}),
        },
        isNew,
        existing as unknown as Record<string, unknown> | undefined,
      );
      setNote(isNew ? 'Course created across all devices.' : 'Course updated across all devices.');
      resetCourseForm();
      await onRefresh();
    });
  };

  // ---------------- Batches ----------------
  const resetBatchForm = () => {
    setEditingBatchId(null);
    setBName('');
    setBCourseId(courses[0]?.id || 'course_ai_explorer_creator');
    setBDays('Monday to Friday');
    setBTime('6:00 PM to 7:00 PM IST');
    setBMode('Online');
    setBMeeting('');
    setBCapacity(25);
    setBStatus('Open');
  };

  const handleSaveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDbWrite(async () => {
      const isNew = !editingBatchId;
      const cObj = courses.find((c) => c.id === bCourseId);
      const id = editingBatchId || makeDocId('batch');
      const existing = editingBatchId ? batches.find((b) => b.id === editingBatchId) : undefined;
      if (isNew) {
        await createOrUpdateDoc(
          'batches',
          id,
          {
            name: bName.trim(),
            courseId: bCourseId,
            courseTitle: cObj?.title || 'NATTON SkillX Junior Track',
            scheduleDays: bDays.trim(),
            scheduleTime: bTime.trim(),
            mode: bMode,
            meetingLink: bMeeting.trim(),
            capacity: Math.max(1, Math.floor(Number(bCapacity))),
            enrolledCount: 0,
            status: bStatus,
          },
          true,
        );
      } else {
        await createOrUpdateDoc(
          'batches',
          id,
          {
            name: bName.trim(),
            scheduleDays: bDays.trim(),
            scheduleTime: bTime.trim(),
            mode: bMode,
            meetingLink: bMeeting.trim(),
            capacity: Math.max(1, Math.floor(Number(bCapacity))),
            status: bStatus,
          },
          false,
          existing as unknown as Record<string, unknown> | undefined,
        );
      }
      setNote(isNew ? 'Batch created.' : 'Batch updated.');
      resetBatchForm();
      await onRefresh();
    });
  };

  // ---------------- WordPress Blogs ----------------
  const toSlug = (raw: string) =>
    raw
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 96);

  const handleBlogTitleChange = (val: string) => {
    setBlogTitle(val);
    if (!editingBlogId && !blogSlugEdited) {
      setBlogSlug(toSlug(val));
    }
  };

  const insertBlogSyntax = (prefix: string, suffix = '', placeholder = 'Text here') => {
    const el = blogTextareaRef.current;
    if (!el) {
      setBlogContent((prev) => `${prev}${prev ? '\n' : ''}${prefix}${placeholder}${suffix}`);
      return;
    }
    const start = el.selectionStart ?? blogContent.length;
    const end = el.selectionEnd ?? blogContent.length;
    const selected = blogContent.slice(start, end) || placeholder;
    const updated = `${blogContent.slice(0, start)}${prefix}${selected}${suffix}${blogContent.slice(end)}`;
    setBlogContent(updated);
    setTimeout(() => {
      el.focus();
      const cursor = start + prefix.length + selected.length + suffix.length;
      el.setSelectionRange(cursor, cursor);
    }, 0);
  };

  const resetBlogForm = () => {
    setEditingBlogId(null);
    setBlogTitle('');
    setBlogSlug('');
    setBlogSlugEdited(false);
    setBlogCat('Parent Guide');
    setBlogTags('AI for Kids, Safe AI, Class 4-12');
    setBlogFeatured(false);
    setBlogAuthorName('NATTON SkillX Junior Academic Team');
    setBlogAuthorBio(
      'Academic mentors at NATTON SkillX Junior focused on safe AI learning, coding foundations, and NEP 2020 classroom workflows.',
    );
    setBlogPublishedAt(new Date().toISOString().slice(0, 10));
    setBlogReadingTime('4 min read');
    setBlogExcerpt('');
    setBlogContent('');
    setBlogImageUrl('');
    setBlogStatus('published');
    setBlogSeoTitle('');
    setBlogMetaDesc('');
    setBlogFocusKw('');
    setBlogEditorTab('write');
  };

  const handleDraftBlogAi = async () => {
    if (!blogTitle.trim()) return;
    setAiBlogBusy(true);
    try {
      const res = await apiFetch<{
        draft: {
          title?: string;
          excerpt?: string;
          content?: string;
          seoTitle?: string;
          metaDescription?: string;
          readingTime?: string;
        };
      }>('/api/ai/blog-draft', {
        method: 'POST',
        body: JSON.stringify({ topic: blogTitle, category: blogCat }),
      });
      if (res.draft?.title && !editingBlogId) {
        setBlogTitle(res.draft.title);
        if (!blogSlugEdited) setBlogSlug(toSlug(res.draft.title));
      }
      if (res.draft?.excerpt) setBlogExcerpt(res.draft.excerpt);
      if (res.draft?.content) setBlogContent(res.draft.content);
      if (res.draft?.seoTitle) setBlogSeoTitle(res.draft.seoTitle);
      if (res.draft?.metaDescription) setBlogMetaDesc(res.draft.metaDescription);
      if (res.draft?.readingTime) setBlogReadingTime(res.draft.readingTime);
      setNote('AI WordPress article & SEO metadata draft generated for editor review.');
    } catch (err) {
      setNote(err instanceof Error ? err.message : 'Blog assistant unavailable.');
    } finally {
      setAiBlogBusy(false);
    }
  };

  const handleSaveBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDbWrite(async () => {
      const isNew = !editingBlogId;
      const id = editingBlogId || makeDocId('blog');
      const existing = editingBlogId ? blogs.find((b) => b.id === editingBlogId) : undefined;
      const computedSlug = toSlug(blogSlug || blogTitle) || existing?.slug || id;
      const trimmedImage = blogImageUrl.trim();
      const parsedTags = blogTags
        .split(',')
        .map((t) => t.trim().replace(/^#/, ''))
        .filter(Boolean)
        .slice(0, 12);
      const wordCount = blogContent.trim().split(/\s+/).filter(Boolean).length;
      const autoReadTime = `${Math.max(2, Math.ceil(wordCount / 180))} min read`;
      await createOrUpdateDoc(
        'blogs',
        id,
        {
          slug: computedSlug,
          title: blogTitle.trim(),
          excerpt: blogExcerpt.trim(),
          content: blogContent.trim(),
          category: blogCat.trim() || 'Parent Guide',
          tags: parsedTags,
          featured: blogFeatured,
          authorName: blogAuthorName.trim() || 'NATTON SkillX Junior Academic Team',
          authorBio: blogAuthorBio.trim(),
          readingTime: blogReadingTime.trim() || autoReadTime,
          status: blogStatus,
          publishedAt: blogPublishedAt || new Date().toISOString().slice(0, 10),
          seoTitle: (blogSeoTitle || `${blogTitle.trim()} | NATTON SkillX Junior`).slice(0, 120),
          metaDescription: (blogMetaDesc || blogExcerpt.trim()).slice(0, 300),
          focusKeyword: blogFocusKw.trim(),
          ...(trimmedImage
            ? { featuredImageUrl: trimmedImage }
            : existing?.featuredImageUrl
              ? { featuredImageUrl: existing.featuredImageUrl }
              : { featuredImageUrl: GENERATED_ILLUSTRATIONS.storyLibrary }),
        },
        isNew,
        existing as unknown as Record<string, unknown> | undefined,
      );
      setNote(
        isNew
          ? blogStatus === 'published'
            ? 'WordPress article published and live on the Blogs page across all devices.'
            : 'WordPress draft saved.'
          : 'WordPress article updated across all devices.',
      );
      resetBlogForm();
      await onRefresh();
    });
  };

  // ---------------- FAQs ----------------
  const resetFaqForm = () => {
    setEditingFaqId(null);
    setFaqQ('');
    setFaqA('');
    setFaqCat(PAGE_FAQ_CATEGORIES[0]);
    setFaqOrder(faqs.length + 1);
    setFaqPublished(true);
  };

  const handleSaveFaq = async (e: React.FormEvent) => {
    e.preventDefault();
    await runDbWrite(async () => {
      const isNew = !editingFaqId;
      const id = editingFaqId || makeDocId('faq');
      const existing = editingFaqId ? faqs.find((f) => f.id === editingFaqId) : undefined;
      const payload = {
        question: faqQ.trim(),
        answer: faqA.trim(),
        category: faqCat.trim() || 'About & Centers',
        orderIndex: Math.max(1, Math.floor(Number(faqOrder) || 1)),
        published: faqPublished,
      };
      await createOrUpdateDoc(
        'faqs',
        id,
        payload,
        isNew,
        existing as unknown as Record<string, unknown> | undefined,
      );
      setNote(isNew ? 'FAQ created.' : 'FAQ updated.');
      resetFaqForm();
      await onRefresh();
    });
  };

  const faqFilterCategories = ['All', ...Array.from(new Set([...PAGE_FAQ_CATEGORIES, ...faqs.map((f) => f.category)]))];
  const visibleFaqs = faqs
    .filter((f) => {
      const matchCat = faqFilterCat === 'All' || f.category === faqFilterCat;
      const matchText =
        !faqSearch.trim() ||
        f.question.toLowerCase().includes(faqSearch.toLowerCase()) ||
        f.answer.toLowerCase().includes(faqSearch.toLowerCase());
      return matchCat && matchText;
    })
    .sort((a, b) => a.orderIndex - b.orderIndex);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'cms' as const, label: 'Site Pricing, Banner & Tracks' },
          { id: 'courses' as const, label: `Courses (${courses.length})` },
          { id: 'batches' as const, label: `Batches (${batches.length})` },
          { id: 'blogs' as const, label: `Blogs (${blogs.length})` },
          { id: 'faqs' as const, label: `FAQs (${faqs.length})` },
          { id: 'showcase' as const, label: `Projects & Testimonials` },
          { id: 'media' as const, label: `Media Library (${mediaFiles.length})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold ${
              subTab === t.id ? 'bg-[#101641] text-white' : 'bg-white border border-slate-200 text-[#101641]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {note && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span>{note}</span>
          <div className="flex items-center gap-3">
            {needsGoogleSync && !firebaseLinked && (
              <button
                type="button"
                onClick={() => void onConnectGoogle()}
                className="px-3 py-1 rounded-lg bg-[#086A9D] text-white font-semibold"
              >
                Connect Google Account
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setNote('');
                setNeedsGoogleSync(false);
              }}
              className="underline font-semibold"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* ---------------- CMS TAB ---------------- */}
      {subTab === 'cms' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div className="space-y-3">
            <h3 className="font-bold text-[#101641]">Top Announcement Bar</h3>
            <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
              <label className="flex items-center gap-2 text-xs font-semibold">
                <input type="checkbox" checked={annEnabled} onChange={(e) => setAnnEnabled(e.target.checked)} />
                Enabled
              </label>
              <input
                type="text"
                value={annText}
                onChange={(e) => setAnnText(e.target.value)}
                className="flex-1 w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-[#101641]">Pricing Plans Configuration (Create / Edit Schedule &amp; Fees)</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {plansState.map((pl, idx) => (
                <div key={pl.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2 text-xs">
                  <div className="font-bold text-[#101641]">{pl.title} ({pl.mode})</div>
                  <div className="grid grid-cols-2 gap-2">
                    <label>
                      Plan Title
                      <input
                        type="text"
                        value={pl.title}
                        onChange={(e) =>
                          setPlansState((p) => p.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)))
                        }
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <label>
                      Fee (INR)
                      <input
                        type="number"
                        value={pl.feeInr}
                        onChange={(e) =>
                          setPlansState((p) => p.map((x, i) => (i === idx ? { ...x, feeInr: Number(e.target.value) } : x)))
                        }
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <label>
                      Schedule Days
                      <input
                        type="text"
                        value={pl.days}
                        onChange={(e) =>
                          setPlansState((p) => p.map((x, i) => (i === idx ? { ...x, days: e.target.value } : x)))
                        }
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <label>
                      Timing
                      <input
                        type="text"
                        value={pl.timing}
                        onChange={(e) =>
                          setPlansState((p) => p.map((x, i) => (i === idx ? { ...x, timing: e.target.value } : x)))
                        }
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                    <label className="col-span-2">
                      Billing Cadence Note
                      <input
                        type="text"
                        value={pl.billingLabel}
                        onChange={(e) =>
                          setPlansState((p) => p.map((x, i) => (i === idx ? { ...x, billingLabel: e.target.value } : x)))
                        }
                        className="w-full mt-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                      />
                    </label>
                  </div>
                  <label className="flex items-center gap-2 pt-1">
                    <input
                      type="checkbox"
                      checked={pl.admissionOpen}
                      onChange={(e) =>
                        setPlansState((p) => p.map((x, i) => (i === idx ? { ...x, admissionOpen: e.target.checked } : x)))
                      }
                    />
                    Admissions Open
                  </label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-[#101641]">Curriculum Categories (Add, Edit, Toggle &amp; Delete)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
              <input
                type="text"
                value={newCatTitle}
                onChange={(e) => setNewCatTitle(e.target.value)}
                placeholder="Category Title"
                className="px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                value={newCatDesc}
                onChange={(e) => setNewCatDesc(e.target.value)}
                placeholder="Short Description"
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300"
              />
              <button
                type="button"
                onClick={handleSaveCategoryLocal}
                className="px-4 py-2 rounded-xl bg-[#101641] text-white font-semibold"
              >
                {editingCatId ? 'Update Category' : '+ Add Category'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {catsState.map((cat, idx) => (
                <div key={cat.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between text-xs gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#101641] truncate">{cat.title}</div>
                    <div className="text-slate-500 truncate">{cat.shortDescription}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <label className="flex items-center gap-1">
                      <input
                        type="checkbox"
                        checked={!cat.isDraftProposal}
                        onChange={(e) =>
                          setCatsState((p) => p.map((x, i) => (i === idx ? { ...x, isDraftProposal: !e.target.checked } : x)))
                        }
                      />
                      Approved
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setNewCatTitle(cat.title);
                        setNewCatDesc(cat.shortDescription);
                        setNewCatSlug(cat.targetSlug);
                      }}
                      className="text-[#086A9D] p-1"
                      title="Edit Category"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCatsState((p) => p.filter((x) => x.id !== cat.id))}
                      className="text-rose-600 p-1"
                      title="Delete Category"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <button type="button" onClick={() => void saveSettingsAll()} className="px-6 py-2.5 rounded-xl bg-[#086A9D] text-white text-xs font-semibold">
            Save CMS Settings
          </button>
        </div>
      )}

      {/* ---------------- COURSES TAB ---------------- */}
      {subTab === 'courses' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveCourse} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">
                {editingCourseId ? 'Edit Course / Track' : 'Add New Course / Proposal'}
              </h3>
              {editingCourseId && (
                <button type="button" onClick={resetCourseForm} className="text-slate-500 hover:text-slate-800 inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
            <input type="text" required value={cTitle} onChange={(e) => setCTitle(e.target.value)} placeholder="Course Title" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <input type="text" required value={cCategory} onChange={(e) => setCCategory(e.target.value)} placeholder="Category" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <div className="grid grid-cols-2 gap-2">
              <select value={cProgram} onChange={(e) => setCProgram(e.target.value as Course['program'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option>AI Explorer &amp; Creator</option>
                <option>AI for Teachers</option>
                <option>Proposed Track</option>
              </select>
              <select value={cLevel} onChange={(e) => setCLevel(e.target.value as Course['level'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option>Beginner</option>
                <option>Intermediate</option>
                <option>Advanced</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input type="text" value={cTargetClass} onChange={(e) => setCTargetClass(e.target.value)} placeholder="Class 4–12" className="px-3 py-2 rounded-xl border border-slate-300" />
              <input type="text" value={cDuration} onChange={(e) => setCDuration(e.target.value)} placeholder="8 Weeks" className="px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={cMode} onChange={(e) => setCMode(e.target.value as Course['mode'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option>Online &amp; Offline</option>
                <option>Online</option>
                <option>Offline</option>
              </select>
              <input type="number" value={cFee} onChange={(e) => setCFee(Number(e.target.value))} placeholder="Fee INR" className="px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <input type="text" value={cBilling} onChange={(e) => setCBilling(e.target.value)} placeholder="Billing Period Label" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <textarea rows={3} required value={cSummary} onChange={(e) => setCSummary(e.target.value)} placeholder="Short course summary..." className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={cDraft} onChange={(e) => setCDraft(e.target.checked)} />
                Draft Proposal
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={cPublished} onChange={(e) => setCPublished(e.target.checked)} />
                Published on Catalog
              </label>
            </div>
            <div className="flex gap-2">
              <button type="button" disabled={aiSylBusy} onClick={() => void handleGenerateSyllabus()} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#35C5E6]/20 text-[#101641] font-semibold">
                <Sparkles className="w-3.5 h-3.5" />
                {aiSylBusy ? 'Generating...' : 'AI Syllabus'}
              </button>
              <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
                <Plus className="w-3.5 h-3.5" />
                {editingCourseId ? 'Update Course' : 'Save Course'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={courseSearch}
                onChange={(e) => setCourseSearch(e.target.value)}
                placeholder="Filter courses by title or grade..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div className="space-y-2.5">
              {courses
                .filter((c) => !courseSearch.trim() || `${c.title} ${c.targetClass} ${c.program}`.toLowerCase().includes(courseSearch.toLowerCase()))
                .map((c) => (
                  <div key={c.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between text-xs gap-3">
                    <div>
                      <div className="font-bold text-[#101641]">{c.title}</div>
                      <div className="text-slate-500">
                        {c.program} · {c.targetClass} · {c.feeAmount > 0 ? `₹${c.feeAmount}` : 'Institutional / Custom'} · {c.published ? 'Published' : 'Hidden'}{' '}
                        {c.isDraftProposal ? '· Draft Proposal' : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          void runDbWrite(() =>
                            createOrUpdateDoc(
                              'courses',
                              c.id,
                              { published: !c.published },
                              false,
                              c as unknown as Record<string, unknown>,
                            ).then(onRefresh),
                          )
                        }
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#086A9D]"
                        title={c.published ? 'Hide from public catalog' : 'Publish to catalog'}
                      >
                        {c.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCourseId(c.id);
                          setCTitle(c.title);
                          setCProgram(c.program);
                          setCCategory(c.category);
                          setCLevel(c.level);
                          setCTargetClass(c.targetClass);
                          setCMode(c.mode);
                          setCDuration(c.duration);
                          setCFee(c.feeAmount);
                          setCBilling(c.billingPeriod);
                          setCSummary(c.summary);
                          setCDraft(c.isDraftProposal);
                          setCPublished(c.published);
                          setGeneratedSyllabus(c.syllabus || []);
                        }}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D]"
                        title="Edit Course"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => void runDbWrite(() => removeDoc('courses', c.id).then(onRefresh))}
                          className="text-rose-600 p-1.5"
                          title="Delete Course"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- BATCHES TAB ---------------- */}
      {subTab === 'batches' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveBatch} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">
                {editingBatchId ? 'Edit Batch Schedule' : 'Create Batch Schedule'}
              </h3>
              {editingBatchId && (
                <button type="button" onClick={resetBatchForm} className="text-slate-500 inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
            <input type="text" required value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Batch Name" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <select value={bCourseId} onChange={(e) => setBCourseId(e.target.value)} disabled={!!editingBatchId} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white disabled:opacity-60">
              {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
            </select>
            <input type="text" required value={bDays} onChange={(e) => setBDays(e.target.value)} placeholder="Days" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <input type="text" required value={bTime} onChange={(e) => setBTime(e.target.value)} placeholder="Time" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <div className="grid grid-cols-3 gap-2">
              <select value={bMode} onChange={(e) => setBMode(e.target.value as 'Online' | 'Offline')} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option>Online</option>
                <option>Offline</option>
              </select>
              <input type="number" min={1} value={bCapacity} onChange={(e) => setBCapacity(Number(e.target.value))} placeholder="Capacity" className="px-3 py-2 rounded-xl border border-slate-300" />
              <select value={bStatus} onChange={(e) => setBStatus(e.target.value as Batch['status'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                <option>Open</option>
                <option>Full</option>
                <option>In Progress</option>
                <option>Completed</option>
              </select>
            </div>
            <input type="url" value={bMeeting} onChange={(e) => setBMeeting(e.target.value)} placeholder="Real Meeting Link (Optional)" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
              {editingBatchId ? 'Update Batch' : 'Create Batch'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-2.5">
            {batches.map((b) => (
              <div key={b.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between text-xs gap-2">
                <div>
                  <div className="font-bold text-[#101641]">{b.name}</div>
                  <div className="text-slate-500">
                    {b.courseTitle} · {b.scheduleDays} · {b.scheduleTime} · {b.status}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingBatchId(b.id);
                      setBName(b.name);
                      setBCourseId(b.courseId);
                      setBDays(b.scheduleDays);
                      setBTime(b.scheduleTime);
                      setBMode(b.mode);
                      setBMeeting(b.meetingLink || '');
                      setBCapacity(b.capacity);
                      setBStatus(b.status);
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D]"
                    title="Edit Batch"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void runDbWrite(() => removeDoc('batches', b.id).then(onRefresh))}
                      className="text-rose-600 p-1.5"
                      title="Delete Batch"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ---------------- WORDPRESS BLOGS TAB ---------------- */}
      {subTab === 'blogs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSaveBlog} className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-[#101641] text-sm">
                  {editingBlogId ? 'Edit WordPress Blog Article' : 'WordPress-Style Blog Editor (+ AI Draft)'}
                </h3>
                <p className="text-[11px] text-slate-500">
                  Use headings, blockquotes, lists, tags, featured image &amp; SEO metabox — syncs live across all devices.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={aiBlogBusy}
                  onClick={() => void handleDraftBlogAi()}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#35C5E6]/20 text-[#101641] font-semibold"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {aiBlogBusy ? 'Drafting...' : 'AI Draft + SEO'}
                </button>
                {editingBlogId && (
                  <button type="button" onClick={resetBlogForm} className="text-slate-500 inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200">
                    <X className="w-3.5 h-3.5" /> Cancel
                  </button>
                )}
              </div>
            </div>

            {/* Title & Permalink */}
            <div className="space-y-2">
              <label className="block font-semibold text-slate-700">Post Title *</label>
              <input
                type="text"
                required
                value={blogTitle}
                onChange={(e) => handleBlogTitleChange(e.target.value)}
                placeholder="e.g., How Class 4–12 Students Build Safe AI Habits"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-[#101641]"
              />
              <div className="flex flex-wrap items-center gap-2 bg-[#F8FAFF] border border-slate-200 rounded-xl px-3 py-1.5">
                <span className="text-[11px] text-slate-500 font-medium">Permalink: /resources/blogs/</span>
                <input
                  type="text"
                  value={blogSlug}
                  onChange={(e) => {
                    setBlogSlugEdited(true);
                    setBlogSlug(toSlug(e.target.value));
                  }}
                  placeholder="custom-url-slug"
                  className="flex-1 min-w-[140px] bg-white px-2 py-1 rounded-lg border border-slate-300 font-mono text-[11px] text-[#086A9D]"
                />
              </div>
            </div>

            {/* Category, Status, Publish Date, Reading Time, Sticky Featured */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Category</label>
                <input
                  type="text"
                  value={blogCat}
                  onChange={(e) => setBlogCat(e.target.value)}
                  placeholder="Parent Guide"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Visibility</label>
                <select
                  value={blogStatus}
                  onChange={(e) => setBlogStatus(e.target.value as BlogPost['status'])}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                >
                  <option value="published">Published (Live)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Publish Date</label>
                <input
                  type="date"
                  value={blogPublishedAt}
                  onChange={(e) => setBlogPublishedAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Reading Time</label>
                <input
                  type="text"
                  value={blogReadingTime}
                  onChange={(e) => setBlogReadingTime(e.target.value)}
                  placeholder="4 min read"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Tags (comma-separated)</label>
                <input
                  type="text"
                  value={blogTags}
                  onChange={(e) => setBlogTags(e.target.value)}
                  placeholder="Safe AI, NEP 2020, Python, Class 4-12"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="flex items-end">
                <label className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50/70 text-[#101641] font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={blogFeatured}
                    onChange={(e) => setBlogFeatured(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <Star className="w-3.5 h-3.5 text-[#F47B20]" />
                  Stick Featured Article at Top of Blogs
                </label>
              </div>
            </div>

            {/* Author Info */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <input
                type="text"
                value={blogAuthorName}
                onChange={(e) => setBlogAuthorName(e.target.value)}
                placeholder="Author Name"
                className="px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                value={blogAuthorBio}
                onChange={(e) => setBlogAuthorBio(e.target.value)}
                placeholder="Short Author Bio"
                className="px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            {/* Excerpt */}
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Post Excerpt / Summary *</label>
              <input
                type="text"
                required
                value={blogExcerpt}
                onChange={(e) => setBlogExcerpt(e.target.value)}
                placeholder="2-sentence editorial summary shown on blog cards and article lead..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            {/* Featured Image + Quick 3D Presets */}
            <div className="space-y-2">
              <label className="block font-semibold text-slate-600">Featured Image URL &amp; Quick Presets</label>
              <div className="flex flex-wrap gap-2 items-center">
                <input
                  type="text"
                  value={blogImageUrl}
                  onChange={(e) => setBlogImageUrl(e.target.value)}
                  placeholder="Featured Image URL (https://... or /src/assets/images/...)"
                  className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300"
                />
                {blogImageUrl && (
                  <img
                    src={blogImageUrl}
                    alt="Featured preview"
                    className="w-12 h-9 rounded-lg object-cover border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    ['Story Library', GENERATED_ILLUSTRATIONS.storyLibrary],
                    ['Counsellor', GENERATED_ILLUSTRATIONS.guidanceCounselor],
                    ['AI Lab', GENERATED_ILLUSTRATIONS.heroLab],
                    ['Creative Story', GENERATED_ILLUSTRATIONS.heroStory],
                    ['AI Explorer', GENERATED_ILLUSTRATIONS.aiExplorerCreator],
                    ['AI Teachers', GENERATED_ILLUSTRATIONS.aiTeachers],
                    ['School Lab', GENERATED_ILLUSTRATIONS.schoolWorkshop],
                  ] as const
                ).map(([label, url]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setBlogImageUrl(url)}
                    className={`px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors ${
                      blogImageUrl === url
                        ? 'bg-[#086A9D] text-white border-[#086A9D]'
                        : 'bg-[#F8FAFF] text-slate-600 border-slate-200 hover:border-[#086A9D]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* WordPress Block Toolbar + Write / Preview Tabs */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  <button type="button" onClick={() => insertBlogSyntax('\n## ', '', 'Section Heading')} className="px-2 py-1 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100 inline-flex items-center gap-1 font-semibold" title="Heading 2">
                    <Heading2 className="w-3.5 h-3.5" /> H2
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('\n### ', '', 'Subheading')} className="px-2 py-1 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100 inline-flex items-center gap-1 font-semibold" title="Heading 3">
                    <Heading3 className="w-3.5 h-3.5" /> H3
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('**', '**', 'bold text')} className="p-1.5 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100" title="Bold">
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('*', '*', 'italic text')} className="p-1.5 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100" title="Italic">
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('\n- ', '', 'Bullet point item')} className="p-1.5 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100" title="Bullet List">
                    <List className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('\n> ', '', 'Highlighted quote or takeaway')} className="p-1.5 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100" title="Blockquote">
                    <Quote className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('\n```\n', '\n```\n', 'print("Hello SkillX")')} className="p-1.5 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100" title="Code Block">
                    <Code className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => insertBlogSyntax('\n---\n', '', '')} className="p-1.5 rounded-lg border border-slate-200 bg-[#F8FAFF] hover:bg-slate-100" title="Section Divider">
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="inline-flex rounded-xl border border-slate-200 bg-[#F8FAFF] p-0.5">
                  <button
                    type="button"
                    onClick={() => setBlogEditorTab('write')}
                    className={`px-3 py-1 rounded-lg font-semibold ${
                      blogEditorTab === 'write' ? 'bg-[#101641] text-white' : 'text-slate-600'
                    }`}
                  >
                    Write
                  </button>
                  <button
                    type="button"
                    onClick={() => setBlogEditorTab('preview')}
                    className={`px-3 py-1 rounded-lg font-semibold ${
                      blogEditorTab === 'preview' ? 'bg-[#086A9D] text-white' : 'text-slate-600'
                    }`}
                  >
                    Live Preview
                  </button>
                </div>
              </div>

              {blogEditorTab === 'write' ? (
                <textarea
                  ref={blogTextareaRef}
                  rows={9}
                  required
                  value={blogContent}
                  onChange={(e) => setBlogContent(e.target.value)}
                  placeholder="## Start with a compelling heading&#10;&#10;Write your WordPress-formatted article here using ## headings, **bold**, - bullet lists, and > blockquotes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono text-[12px] leading-relaxed"
                />
              ) : (
                <div className="p-5 rounded-2xl border border-slate-200 bg-[#F8FAFF] max-h-80 overflow-y-auto">
                  {blogContent.trim() ? (
                    <WordPressArticleRenderer content={blogContent} />
                  ) : (
                    <p className="text-slate-500 italic">Start writing in the editor tab to see your WordPress layout preview.</p>
                  )}
                </div>
              )}
            </div>

            {/* WordPress Yoast-Style SEO Metabox */}
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-bold text-[#101641] flex items-center gap-1.5">
                  <Globe className="w-4 h-4 text-indigo-600" />
                  Article SEO Metabox &amp; Google SERP Preview
                </div>
                <span className="text-[11px] font-semibold text-indigo-700">
                  {blogSeoTitle.length || blogTitle.length}/60 title · {blogMetaDesc.length || blogExcerpt.length}/160 desc
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={blogFocusKw}
                  onChange={(e) => setBlogFocusKw(e.target.value)}
                  placeholder="Focus Keyword (e.g., AI classes for kids Hubballi)"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
                <input
                  type="text"
                  value={blogSeoTitle}
                  onChange={(e) => setBlogSeoTitle(e.target.value)}
                  placeholder="SEO Title (Recommended 30–60 chars)"
                  className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                />
              </div>
              <textarea
                rows={2}
                value={blogMetaDesc}
                onChange={(e) => setBlogMetaDesc(e.target.value)}
                placeholder="Meta Description for Google Search (Recommended 120–160 chars)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
              <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-0.5">
                <div className="text-[11px] text-emerald-700 truncate">
                  https://nattonskillx.com/junior/resources/blogs/{toSlug(blogSlug || blogTitle || 'post-slug')}
                </div>
                <div className="text-sm font-semibold text-[#1a0dab] truncate">
                  {blogSeoTitle.trim() || blogTitle.trim() || 'Article SEO Title Preview | NATTON SkillX Junior'}
                </div>
                <div className="text-xs text-slate-600 line-clamp-2">
                  {blogMetaDesc.trim() || blogExcerpt.trim() || 'Meta description snippet for search engines will appear here.'}
                </div>
              </div>
            </div>

            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold transition-colors">
              {editingBlogId ? 'Update WordPress Article' : 'Publish WordPress Article'}
            </button>
          </form>

          {/* WordPress All Posts List */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-[#101641] text-sm">All Articles ({blogs.length})</h3>
              <div className="relative w-full sm:w-48">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={blogSearch}
                  onChange={(e) => setBlogSearch(e.target.value)}
                  placeholder="Filter articles..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
              {blogs
                .filter(
                  (b) =>
                    !blogSearch.trim() ||
                    `${b.title} ${b.category} ${(b.tags || []).join(' ')}`
                      .toLowerCase()
                      .includes(blogSearch.toLowerCase()),
                )
                .map((b) => {
                  const seoOk = Boolean(b.seoTitle && b.metaDescription);
                  return (
                    <div key={b.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            {b.featured && (
                              <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold inline-flex items-center gap-0.5">
                                <Star className="w-2.5 h-2.5" /> Featured
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                                b.status === 'published'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {b.status === 'published' ? 'Published' : 'Draft'}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                seoOk ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {seoOk ? 'SEO Ready' : 'Needs SEO Meta'}
                            </span>
                          </div>
                          <div className="font-bold text-[#101641] leading-snug">{b.title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            {b.category} · /{b.slug} · {b.publishedAt || b.readingTime}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-2 border-t border-slate-200/70">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              void runDbWrite(() =>
                                createOrUpdateDoc(
                                  'blogs',
                                  b.id,
                                  { status: b.status === 'published' ? 'draft' : 'published' },
                                  false,
                                  b as unknown as Record<string, unknown>,
                                ).then(onRefresh),
                              )
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-semibold"
                          >
                            {b.status === 'published' ? 'Unpublish' : 'Publish'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              void runDbWrite(() =>
                                createOrUpdateDoc(
                                  'blogs',
                                  b.id,
                                  { featured: !b.featured },
                                  false,
                                  b as unknown as Record<string, unknown>,
                                ).then(onRefresh),
                              )
                            }
                            className="px-2 py-1 rounded-lg border border-slate-200 bg-white font-semibold"
                            title="Toggle Featured Sticky Post"
                          >
                            {b.featured ? 'Unfeature' : 'Feature'}
                          </button>
                          <Link
                            to={`/resources/blogs/${b.slug}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-slate-200 bg-white text-[#086A9D] font-semibold"
                          >
                            <ExternalLink className="w-3 h-3" />
                            View
                          </Link>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBlogId(b.id);
                              setBlogTitle(b.title);
                              setBlogSlug(b.slug);
                              setBlogSlugEdited(true);
                              setBlogCat(b.category);
                              setBlogTags((b.tags || []).join(', '));
                              setBlogFeatured(Boolean(b.featured));
                              setBlogAuthorName(b.authorName || 'NATTON SkillX Junior Academic Team');
                              setBlogAuthorBio(
                                b.authorBio ||
                                  'Educators and curriculum mentors at NATTON SkillX Junior building child-safe AI, coding, and NEP 2020 learning pathways.',
                              );
                              setBlogPublishedAt(b.publishedAt || new Date().toISOString().slice(0, 10));
                              setBlogReadingTime(b.readingTime || '4 min read');
                              setBlogExcerpt(b.excerpt);
                              setBlogContent(b.content);
                              setBlogImageUrl(b.featuredImageUrl || '');
                              setBlogStatus(b.status);
                              setBlogSeoTitle(b.seoTitle || '');
                              setBlogMetaDesc(b.metaDescription || '');
                              setBlogFocusKw(b.focusKeyword || '');
                              setBlogEditorTab('write');
                            }}
                            className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D]"
                            title="Edit Blog"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => void runDbWrite(() => removeDoc('blogs', b.id).then(onRefresh))}
                              className="text-rose-600 p-1.5"
                              title="Delete Blog"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- FAQS FULL CRUD TAB ---------------- */}
      {subTab === 'faqs' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form onSubmit={handleSaveFaq} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">
                {editingFaqId ? 'Edit FAQ Entry' : 'Create Page-Scoped FAQ'}
              </h3>
              {editingFaqId && (
                <button type="button" onClick={resetFaqForm} className="text-slate-500 inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Target Page / Topic Category *</label>
              <select
                value={faqCat}
                onChange={(e) => setFaqCat(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                {PAGE_FAQ_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Question *</label>
              <input type="text" required value={faqQ} onChange={(e) => setFaqQ(e.target.value)} placeholder="Enter FAQ Question" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Answer *</label>
              <textarea rows={4} required value={faqA} onChange={(e) => setFaqA(e.target.value)} placeholder="Clear, helpful answer" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            </div>
            <div className="grid grid-cols-2 gap-3 items-center">
              <label>
                Display Order #
                <input type="number" min={1} value={faqOrder} onChange={(e) => setFaqOrder(Number(e.target.value))} className="w-full mt-1 px-3 py-1.5 rounded-xl border border-slate-300" />
              </label>
              <label className="flex items-center gap-2 pt-4">
                <input type="checkbox" checked={faqPublished} onChange={(e) => setFaqPublished(e.target.checked)} />
                Published on Website
              </label>
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#086A9D] text-white font-semibold">
              {editingFaqId ? 'Update FAQ' : 'Publish FAQ'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder="Search FAQs..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
              </div>
              <select
                value={faqFilterCat}
                onChange={(e) => setFaqFilterCat(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                {faqFilterCategories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
              {visibleFaqs.map((f) => (
                <div key={f.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex justify-between text-xs gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] font-semibold text-[#086A9D]">
                      #{f.orderIndex} · {f.category} · {f.published ? 'Published' : 'Hidden'}
                    </div>
                    <div className="font-bold text-[#101641]">{f.question}</div>
                    <div className="text-slate-600">{f.answer}</div>
                  </div>
                  <div className="flex items-start gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void runDbWrite(() =>
                          createOrUpdateDoc(
                            'faqs',
                            f.id,
                            { published: !f.published },
                            false,
                            f as unknown as Record<string, unknown>,
                          ).then(onRefresh),
                        )
                      }
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-[#086A9D]"
                      title={f.published ? 'Hide FAQ' : 'Publish FAQ'}
                    >
                      {f.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingFaqId(f.id);
                        setFaqQ(f.question);
                        setFaqA(f.answer);
                        setFaqCat(f.category);
                        setFaqOrder(f.orderIndex);
                        setFaqPublished(f.published);
                      }}
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D]"
                      title="Edit FAQ"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void runDbWrite(() => removeDoc('faqs', f.id).then(onRefresh))}
                        className="text-rose-600 p-1.5"
                        title="Delete FAQ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- SHOWCASE (PROJECTS + TESTIMONIALS) CRUD TAB ---------------- */}
      {subTab === 'showcase' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">
                {editingProjId ? 'Edit Student Project' : 'Consent-Verified Student Projects'}
              </h3>
              {editingProjId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingProjId(null);
                    setProjTitle('');
                    setProjStudent('');
                    setProjSummary('');
                  }}
                  className="text-xs text-slate-500"
                >
                  Cancel
                </button>
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await runDbWrite(async () => {
                  const isNew = !editingProjId;
                  const id = editingProjId || makeDocId('proj');
                  await createOrUpdateDoc(
                    'student_projects',
                    id,
                    {
                      title: projTitle.trim(),
                      category: projCat.trim() || 'AI & Coding',
                      studentFirstName: projStudent.trim(),
                      studentClass: projClass.trim(),
                      summary: projSummary.trim(),
                      consentVerified: projConsent,
                      approved: projApproved,
                    },
                    isNew,
                  );
                  setEditingProjId(null);
                  setProjTitle('');
                  setProjStudent('');
                  setProjSummary('');
                  setNote(isNew ? 'Verified student project published.' : 'Student project updated.');
                  await onRefresh();
                });
              }}
              className="space-y-2.5 text-xs"
            >
              <input type="text" required value={projTitle} onChange={(e) => setProjTitle(e.target.value)} placeholder="Project Title" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              <div className="grid grid-cols-3 gap-2">
                <input type="text" required value={projStudent} onChange={(e) => setProjStudent(e.target.value)} placeholder="First Name Only" className="px-3 py-2 rounded-xl border border-slate-300" />
                <input type="text" required value={projClass} onChange={(e) => setProjClass(e.target.value)} placeholder="Class" className="px-3 py-2 rounded-xl border border-slate-300" />
                <input type="text" value={projCat} onChange={(e) => setProjCat(e.target.value)} placeholder="Category" className="px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <textarea rows={2} required value={projSummary} onChange={(e) => setProjSummary(e.target.value)} placeholder="Project summary (guardian consent verified)" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              <div className="flex gap-4">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={projConsent} onChange={(e) => setProjConsent(e.target.checked)} />
                  Consent Verified
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={projApproved} onChange={(e) => setProjApproved(e.target.checked)} />
                  Approved Publicly
                </label>
              </div>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
                {editingProjId ? 'Update Project' : 'Publish Verified Project'}
              </button>
            </form>

            <div className="space-y-2">
              {projects.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between text-xs gap-2">
                  <span>
                    <strong>{p.title}</strong> ({p.studentFirstName}, {p.studentClass}) · {p.approved ? 'Approved' : 'Hidden'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        void runDbWrite(() =>
                          createOrUpdateDoc(
                            'student_projects',
                            p.id,
                            { approved: !p.approved },
                            false,
                            p as unknown as Record<string, unknown>,
                          ).then(onRefresh),
                        )
                      }
                      className="p-1 text-emerald-700"
                      title="Toggle Approval"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProjId(p.id);
                        setProjTitle(p.title);
                        setProjCat(p.category);
                        setProjStudent(p.studentFirstName);
                        setProjClass(p.studentClass);
                        setProjSummary(p.summary);
                        setProjConsent(p.consentVerified);
                        setProjApproved(p.approved);
                      }}
                      className="p-1 text-[#086A9D]"
                      title="Edit Project"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void runDbWrite(() => removeDoc('student_projects', p.id).then(onRefresh))}
                        className="p-1 text-rose-600"
                        title="Delete Project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">
                {editingTestId ? 'Edit Testimonial' : 'Verified Parent & Educator Testimonials'}
              </h3>
              {editingTestId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingTestId(null);
                    setTestAuthor('');
                    setTestQuote('');
                  }}
                  className="text-xs text-slate-500"
                >
                  Cancel
                </button>
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await runDbWrite(async () => {
                  const isNew = !editingTestId;
                  const id = editingTestId || makeDocId('tst');
                  await createOrUpdateDoc(
                    'testimonials',
                    id,
                    {
                      authorName: testAuthor.trim(),
                      authorRole: testRole.trim(),
                      quote: testQuote.trim(),
                      approved: testApproved,
                    },
                    isNew,
                  );
                  setNote(isNew ? 'Verified testimonial approved and published.' : 'Testimonial updated.');
                  setEditingTestId(null);
                  setTestAuthor('');
                  setTestQuote('');
                  await onRefresh();
                });
              }}
              className="space-y-2.5 text-xs"
            >
              <div className="grid grid-cols-2 gap-2">
                <input type="text" required value={testAuthor} onChange={(e) => setTestAuthor(e.target.value)} placeholder="Verified Parent/Teacher Name" className="px-3 py-2 rounded-xl border border-slate-300" />
                <input type="text" required value={testRole} onChange={(e) => setTestRole(e.target.value)} placeholder="Role (e.g. Parent, Class 6)" className="px-3 py-2 rounded-xl border border-slate-300" />
              </div>
              <textarea rows={2} required value={testQuote} onChange={(e) => setTestQuote(e.target.value)} placeholder="Authentic verified feedback quote" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={testApproved} onChange={(e) => setTestApproved(e.target.checked)} />
                Approved for Public Display
              </label>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
                {editingTestId ? 'Update Testimonial' : 'Approve & Publish Quote'}
              </button>
            </form>

            <div className="space-y-2">
              {testimonials.map((t) => (
                <div key={t.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs flex justify-between gap-2">
                  <span>
                    &ldquo;{t.quote}&rdquo; — <strong>{t.authorName}</strong> ({t.approved ? 'Approved' : 'Hidden'})
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTestId(t.id);
                        setTestAuthor(t.authorName);
                        setTestRole(t.authorRole);
                        setTestQuote(t.quote);
                        setTestApproved(t.approved);
                      }}
                      className="text-[#086A9D] p-1"
                      title="Edit Testimonial"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => void runDbWrite(() => removeDoc('testimonials', t.id).then(onRefresh))}
                        className="text-rose-600 p-1"
                        title="Delete Testimonial"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- MEDIA LIBRARY FULL CRUD TAB ---------------- */}
      {subTab === 'media' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await runDbWrite(async () => {
                const isNew = !editingMediaId;
                const id = editingMediaId || makeDocId('med');
                const existing = editingMediaId ? mediaFiles.find((m) => m.id === editingMediaId) : undefined;
                await createOrUpdateDoc(
                  'media_files',
                  id,
                  {
                    title: mTitle.trim(),
                    category: mCat,
                    url: mUrl.trim(),
                    altText: mAlt.trim() || mTitle.trim(),
                    consentVerified: mConsent,
                    published: mPublished,
                  },
                  isNew,
                  existing as unknown as Record<string, unknown> | undefined,
                );
                setNote(isNew ? 'Media asset added to gallery.' : 'Media asset updated.');
                setEditingMediaId(null);
                setMTitle('');
                setMUrl('');
                setMAlt('');
                await onRefresh();
              });
            }}
            className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">
                {editingMediaId ? 'Edit Media Asset' : 'Upload / Register Media Asset'}
              </h3>
              {editingMediaId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingMediaId(null);
                    setMTitle('');
                    setMUrl('');
                    setMAlt('');
                  }}
                  className="text-slate-500"
                >
                  Cancel
                </button>
              )}
            </div>
            <input type="text" required value={mTitle} onChange={(e) => setMTitle(e.target.value)} placeholder="Media Title" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <select value={mCat} onChange={(e) => setMCat(e.target.value as MediaFile['category'])} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
              <option>Session Photo</option>
              <option>Illustration</option>
              <option>Brochure</option>
              <option>Video</option>
              <option>Document</option>
            </select>
            <input type="text" required value={mUrl} onChange={(e) => setMUrl(e.target.value)} placeholder="https://... or /src/assets/..." className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <input type="text" value={mAlt} onChange={(e) => setMAlt(e.target.value)} placeholder="Accessible Alt Description" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={mConsent} onChange={(e) => setMConsent(e.target.checked)} />
              Guardian / Institutional Photo Consent Verified
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={mPublished} onChange={(e) => setMPublished(e.target.checked)} />
              Published on Gallery
            </label>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
              {editingMediaId ? 'Update Media' : 'Save Media'}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mediaFiles.map((m) => (
              <div key={m.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs flex justify-between gap-2">
                <div>
                  <div className="font-bold text-[#101641]">{m.title}</div>
                  <div className="text-slate-500">
                    {m.category} · Consent: {m.consentVerified ? 'Yes' : 'No'} · {m.published ? 'Live' : 'Hidden'}
                  </div>
                </div>
                <div className="flex items-start gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingMediaId(m.id);
                      setMTitle(m.title);
                      setMCat(m.category);
                      setMUrl(m.url);
                      setMAlt(m.altText);
                      setMConsent(m.consentVerified);
                      setMPublished(m.published);
                    }}
                    className="text-[#086A9D] p-1"
                    title="Edit Media"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void runDbWrite(() => removeDoc('media_files', m.id).then(onRefresh))}
                      className="text-rose-600 p-1"
                      title="Delete Media"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
