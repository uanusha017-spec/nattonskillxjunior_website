import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  ExternalLink,
  Globe,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_SEO_SETTINGS, GENERATED_ILLUSTRATIONS } from '../../data/seedCatalog.ts';
import type { BlogPost, PageSeoRule, SeoSettingsConfig } from '../../types/platform.ts';

interface Props {
  seoSettings: SeoSettingsConfig;
  blogs: BlogPost[];
  onSaveSeo: (next: SeoSettingsConfig) => Promise<void>;
  onQuickUpdateBlogSeo: (blog: BlogPost, updates: Partial<BlogPost>) => Promise<void>;
}

const OG_IMAGE_PRESETS: [string, string][] = [
  ['AI Lab', GENERATED_ILLUSTRATIONS.heroLab],
  ['AI Explorer', GENERATED_ILLUSTRATIONS.aiExplorerCreator],
  ['School Lab', GENERATED_ILLUSTRATIONS.schoolWorkshop],
  ['Story Library', GENERATED_ILLUSTRATIONS.storyLibrary],
  ['AI Teachers', GENERATED_ILLUSTRATIONS.aiTeachers],
  ['Playground', GENERATED_ILLUSTRATIONS.playgroundArcade],
];

export function AdminSeoPanel({ seoSettings, blogs, onSaveSeo, onQuickUpdateBlogSeo }: Props) {
  const [form, setForm] = useState<SeoSettingsConfig>(() => ({
    ...DEFAULT_SEO_SETTINGS,
    ...seoSettings,
    pages: seoSettings.pages?.length ? seoSettings.pages : DEFAULT_SEO_SETTINGS.pages,
  }));
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  // Per-Page Rule CRUD state
  const [editingRoute, setEditingRoute] = useState<string | null>(null);
  const [rulePath, setRulePath] = useState('');
  const [ruleLabel, setRuleLabel] = useState('');
  const [ruleTitle, setRuleTitle] = useState('');
  const [ruleDesc, setRuleDesc] = useState('');
  const [ruleKw, setRuleKw] = useState('');
  const [ruleOgUrl, setRuleOgUrl] = useState('');
  const [ruleNoIndex, setRuleNoIndex] = useState(false);

  // Quick Blog SEO Editor state
  const [editingBlogId, setEditingBlogId] = useState<string | null>(null);
  const [blogSeoForm, setBlogSeoForm] = useState({
    slug: '',
    seoTitle: '',
    metaDescription: '',
    focusKeyword: '',
  });
  const [blogFilter, setBlogFilter] = useState('');

  useEffect(() => {
    setForm({
      ...DEFAULT_SEO_SETTINGS,
      ...seoSettings,
      pages: seoSettings.pages?.length ? seoSettings.pages : DEFAULT_SEO_SETTINGS.pages,
    });
  }, [seoSettings]);

  // SEO Health Score calculation (deterministic rules matching applet-seo guidelines)
  const titleLen = form.defaultTitle.trim().length;
  const descLen = form.defaultDescription.trim().length;
  const blogsWithSeo = blogs.filter(
    (b) => Boolean(b.seoTitle?.trim()) && Boolean(b.metaDescription?.trim()),
  ).length;
  const blogCoveragePct = blogs.length ? Math.round((blogsWithSeo / blogs.length) * 100) : 100;

  const checks = [
    { label: 'Default Title (30–60 chars optimal)', pass: titleLen >= 25 && titleLen <= 68 },
    { label: 'Meta Description (120–160 chars optimal)', pass: descLen >= 100 && descLen <= 170 },
    { label: 'Canonical Base URL configured', pass: form.canonicalBaseUrl.trim().startsWith('https://') },
    { label: 'OpenGraph Default Share Image set', pass: Boolean(form.defaultOgImageUrl.trim()) },
    { label: 'Schema.org JSON-LD enabled', pass: form.schemaOrgEnabled },
    { label: 'Search Engine Indexing allowed', pass: form.robotsIndex },
    { label: `Per-Page SEO rules (${form.pages.length} routes)`, pass: form.pages.length >= 5 },
    { label: `Blog articles SEO complete (${blogsWithSeo}/${blogs.length})`, pass: blogCoveragePct >= 80 },
  ];
  const score = Math.round((checks.filter((c) => c.pass).length / checks.length) * 100);

  const persistSeo = async (next: SeoSettingsConfig, message: string) => {
    setSaving(true);
    setStatusMsg('');
    try {
      await onSaveSeo(next);
      window.dispatchEvent(new CustomEvent('nsxj-seo-updated', { detail: next }));
      setStatusMsg(message);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to save SEO configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveGlobal = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistSeo(form, 'Saved Global SEO, OpenGraph, Twitter & Schema.org settings across all devices.');
  };

  const resetRuleForm = () => {
    setEditingRoute(null);
    setRulePath('');
    setRuleLabel('');
    setRuleTitle('');
    setRuleDesc('');
    setRuleKw('');
    setRuleOgUrl('');
    setRuleNoIndex(false);
  };

  const handleSavePageRule = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedPath = rulePath.trim().startsWith('/') ? rulePath.trim() : `/${rulePath.trim()}`;
    if (!normalizedPath || !ruleTitle.trim()) return;
    const nextRule: PageSeoRule = {
      routePath: normalizedPath,
      label: ruleLabel.trim() || normalizedPath,
      title: ruleTitle.trim(),
      description: ruleDesc.trim(),
      keywords: ruleKw.trim(),
      ...(ruleOgUrl.trim() ? { ogImageUrl: ruleOgUrl.trim() } : {}),
      ...(ruleNoIndex ? { noIndex: true } : {}),
    };
    const filtered = form.pages.filter((p) => p.routePath !== (editingRoute || normalizedPath));
    const nextPages = [...filtered, nextRule];
    const nextConfig = { ...form, pages: nextPages };
    setForm(nextConfig);
    resetRuleForm();
    await persistSeo(nextConfig, `Saved SEO metadata rule for route "${normalizedPath}".`);
  };

  const handleDeletePageRule = async (routePath: string) => {
    const nextConfig = {
      ...form,
      pages: form.pages.filter((p) => p.routePath !== routePath),
    };
    setForm(nextConfig);
    await persistSeo(nextConfig, `Removed custom SEO rule for "${routePath}".`);
  };

  const handleResetDefaultPages = async () => {
    const nextConfig: SeoSettingsConfig = {
      ...form,
      pages: DEFAULT_SEO_SETTINGS.pages,
    };
    setForm(nextConfig);
    await persistSeo(nextConfig, 'Restored default SEO rules for all main public pages.');
  };

  const schemaPreviewJson = JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'EducationalOrganization',
      name: form.schemaOrgName || form.siteName,
      url: form.canonicalBaseUrl || 'https://nattonskillx.com/junior',
      description: form.schemaOrgDescription || form.defaultDescription,
      telephone: form.schemaOrgPhone,
      email: form.schemaOrgEmail,
      areaServed: ['Hubballi', 'Bengaluru', 'India'],
    },
    null,
    2,
  );

  return (
    <div className="space-y-6">
      {/* Header & SEO Health Summary */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">
              <Globe className="w-4 h-4" />
              Search Engine Optimization &amp; Social Cards
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-[#101641]">
              SEO &amp; Meta Manager (Global, Per-Page, Schema &amp; WordPress Blogs)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Changes persist across all devices and automatically update live page titles, canonical URLs, OpenGraph cards, and JSON-LD structured data.
            </p>
          </div>

          <div className="flex items-center gap-4 bg-[#F8FAFF] border border-slate-200 rounded-2xl px-5 py-3">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">SEO Health Score</div>
              <div className="text-2xl font-bold text-[#101641] tabular-nums">{score}%</div>
            </div>
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-white ${
                score >= 85 ? 'bg-emerald-600' : score >= 65 ? 'bg-amber-500' : 'bg-rose-600'
              }`}
            >
              <ShieldCheck className="w-6 h-6" />
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {statusMsg}
            </span>
            <button type="button" onClick={() => setStatusMsg('')} className="underline font-semibold">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {checks.map((chk) => (
            <div
              key={chk.label}
              className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                chk.pass
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50/80 border-amber-200 text-amber-900'
              }`}
            >
              <CheckCircle2 className={`w-4 h-4 shrink-0 ${chk.pass ? 'text-emerald-600' : 'text-amber-500'}`} />
              <span className="font-medium leading-snug">{chk.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Global SEO, OpenGraph, Twitter & Live SERP/Social Previews */}
      <form onSubmit={handleSaveGlobal} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-[#101641] text-sm">Global Metadata, OpenGraph &amp; Indexing</h3>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-colors disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Global SEO'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Site Brand Name</label>
              <input
                type="text"
                required
                value={form.siteName}
                onChange={(e) => setForm((p) => ({ ...p, siteName: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Title Template</label>
              <input
                type="text"
                value={form.titleTemplate}
                onChange={(e) => setForm((p) => ({ ...p, titleTemplate: e.target.value }))}
                placeholder="{title} | NATTON SkillX Junior"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-600">Default Homepage Title *</label>
              <span className={titleLen >= 30 && titleLen <= 65 ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {titleLen} / 60 chars
              </span>
            </div>
            <input
              type="text"
              required
              value={form.defaultTitle}
              onChange={(e) => setForm((p) => ({ ...p, defaultTitle: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-600">Default Meta Description *</label>
              <span className={descLen >= 110 && descLen <= 165 ? 'text-emerald-700 font-semibold' : 'text-amber-700 font-semibold'}>
                {descLen} / 160 chars
              </span>
            </div>
            <textarea
              rows={2}
              required
              value={form.defaultDescription}
              onChange={(e) => setForm((p) => ({ ...p, defaultDescription: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-600 mb-1">Global Focus Keywords (comma-separated)</label>
            <input
              type="text"
              value={form.defaultKeywords}
              onChange={(e) => setForm((p) => ({ ...p, defaultKeywords: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Canonical Base URL</label>
              <input
                type="url"
                value={form.canonicalBaseUrl}
                onChange={(e) => setForm((p) => ({ ...p, canonicalBaseUrl: e.target.value }))}
                placeholder="https://nattonskillx.com/junior"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Google Search Console Verification Code</label>
              <input
                type="text"
                value={form.googleSiteVerification}
                onChange={(e) => setForm((p) => ({ ...p, googleSiteVerification: e.target.value }))}
                placeholder="google-site-verification token (optional)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="block font-semibold text-slate-600">Default OpenGraph / Social Share Image URL</label>
            <input
              type="text"
              value={form.defaultOgImageUrl}
              onChange={(e) => setForm((p) => ({ ...p, defaultOgImageUrl: e.target.value }))}
              className="w-full px-3 py-2 rounded-xl border border-slate-300"
            />
            <div className="flex flex-wrap gap-1.5">
              {OG_IMAGE_PRESETS.map(([label, url]) => (
                <button
                  key={label}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, defaultOgImageUrl: url }))}
                  className={`px-2 py-1 rounded-lg border text-[11px] font-medium ${
                    form.defaultOgImageUrl === url
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-[#F8FAFF] text-slate-600 border-slate-200 hover:border-indigo-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Twitter Card Type</label>
              <select
                value={form.twitterCard}
                onChange={(e) =>
                  setForm((p) => ({ ...p, twitterCard: e.target.value as 'summary_large_image' | 'summary' }))
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              >
                <option value="summary_large_image">summary_large_image</option>
                <option value="summary">summary</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Twitter Handle</label>
              <input
                type="text"
                value={form.twitterHandle}
                onChange={(e) => setForm((p) => ({ ...p, twitterHandle: e.target.value }))}
                placeholder="@nattonskillx"
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div className="flex items-end">
              <label className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFF] font-semibold text-[#101641] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.robotsIndex}
                  onChange={(e) => setForm((p) => ({ ...p, robotsIndex: e.target.checked }))}
                />
                Allow Search Indexing
              </label>
            </div>
          </div>
        </div>

        {/* Live Google SERP & Social Card + Schema Preview */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-[#101641] text-sm">Live Google Search Preview</h3>
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFF] p-4 space-y-1">
              <div className="text-[11px] text-emerald-700 truncate">
                {form.canonicalBaseUrl || 'https://nattonskillx.com/junior'}
              </div>
              <div className="text-base font-semibold text-[#1a0dab] leading-snug">
                {form.defaultTitle || 'NATTON SkillX Junior'}
              </div>
              <div className="text-xs text-slate-600 leading-relaxed line-clamp-3">
                {form.defaultDescription}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-bold text-[#101641] text-sm">Live Social Share Card (OpenGraph)</h3>
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
              {form.defaultOgImageUrl && (
                <img
                  src={form.defaultOgImageUrl}
                  alt="OpenGraph share card preview"
                  className="w-full h-40 object-cover"
                  referrerPolicy="no-referrer"
                />
              )}
              <div className="p-3.5 bg-[#F8FAFF] border-t border-slate-200 space-y-1">
                <div className="text-[10px] uppercase tracking-wider font-semibold text-slate-500">
                  {form.siteName}
                </div>
                <div className="text-xs font-bold text-[#101641] line-clamp-1">{form.defaultTitle}</div>
                <div className="text-[11px] text-slate-600 line-clamp-2">{form.defaultDescription}</div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-[#101641] text-sm">Schema.org Structured Data</h3>
              <label className="inline-flex items-center gap-1.5 font-semibold text-[#101641] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.schemaOrgEnabled}
                  onChange={(e) => setForm((p) => ({ ...p, schemaOrgEnabled: e.target.checked }))}
                />
                Enabled
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={form.schemaOrgName}
                onChange={(e) => setForm((p) => ({ ...p, schemaOrgName: e.target.value }))}
                placeholder="Organization Name"
                className="px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="text"
                value={form.schemaOrgPhone}
                onChange={(e) => setForm((p) => ({ ...p, schemaOrgPhone: e.target.value }))}
                placeholder="Contact Phone"
                className="px-3 py-2 rounded-xl border border-slate-300"
              />
              <input
                type="email"
                value={form.schemaOrgEmail}
                onChange={(e) => setForm((p) => ({ ...p, schemaOrgEmail: e.target.value }))}
                placeholder="Contact Email"
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300"
              />
              <textarea
                rows={2}
                value={form.schemaOrgDescription}
                onChange={(e) => setForm((p) => ({ ...p, schemaOrgDescription: e.target.value }))}
                placeholder="Organization Schema Description"
                className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <pre className="p-3 rounded-xl bg-[#101641] text-[#35C5E6] text-[10px] overflow-x-auto leading-relaxed">
              {schemaPreviewJson}
            </pre>
          </div>
        </div>
      </form>

      {/* Per-Page Route SEO CRUD */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-[#101641] text-base">
              Per-Page SEO Rules ({form.pages.length} Routes)
            </h3>
            <p className="text-xs text-slate-600">
              Override title tags, meta descriptions, keywords, and OpenGraph images for any public route.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleResetDefaultPages()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Restore Default Pages
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form onSubmit={handleSavePageRule} className="lg:col-span-5 p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="font-bold text-[#101641] text-sm">
                {editingRoute ? `Edit SEO for ${editingRoute}` : 'Add / Override Route SEO'}
              </div>
              {editingRoute && (
                <button type="button" onClick={resetRuleForm} className="text-slate-500 inline-flex items-center gap-1">
                  <X className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={rulePath}
                onChange={(e) => setRulePath(e.target.value)}
                placeholder="Route (e.g., /courses)"
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
              />
              <input
                type="text"
                required
                value={ruleLabel}
                onChange={(e) => setRuleLabel(e.target.value)}
                placeholder="Page Label (e.g., Courses)"
                className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-600">Page SEO Title *</span>
                <span className="text-slate-500">{ruleTitle.length}/60</span>
              </div>
              <input
                type="text"
                required
                value={ruleTitle}
                onChange={(e) => setRuleTitle(e.target.value)}
                placeholder="Page Title | NATTON SkillX Junior"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="font-semibold text-slate-600">Meta Description</span>
                <span className="text-slate-500">{ruleDesc.length}/160</span>
              </div>
              <textarea
                rows={2}
                value={ruleDesc}
                onChange={(e) => setRuleDesc(e.target.value)}
                placeholder="120–160 character search snippet..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
              />
            </div>
            <input
              type="text"
              value={ruleKw}
              onChange={(e) => setRuleKw(e.target.value)}
              placeholder="Keywords (comma-separated)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
            <input
              type="text"
              value={ruleOgUrl}
              onChange={(e) => setRuleOgUrl(e.target.value)}
              placeholder="Custom OG Image URL (Optional)"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white"
            />
            <label className="flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={ruleNoIndex}
                onChange={(e) => setRuleNoIndex(e.target.checked)}
              />
              Set noindex (hide this route from search engines)
            </label>
            <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
              <Plus className="w-3.5 h-3.5" />
              {editingRoute ? 'Update Route SEO' : 'Save Route SEO'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {form.pages.map((rule) => (
              <div key={rule.routePath} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-start justify-between gap-3 text-xs">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#101641] text-white font-mono text-[11px] font-bold">
                      {rule.routePath}
                    </span>
                    <span className="font-bold text-[#101641]">{rule.label}</span>
                    {rule.noIndex && (
                      <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">noindex</span>
                    )}
                  </div>
                  <div className="font-semibold text-[#086A9D] truncate">{rule.title}</div>
                  <div className="text-slate-600 line-clamp-2">{rule.description}</div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingRoute(rule.routePath);
                      setRulePath(rule.routePath);
                      setRuleLabel(rule.label);
                      setRuleTitle(rule.title);
                      setRuleDesc(rule.description);
                      setRuleKw(rule.keywords);
                      setRuleOgUrl(rule.ogImageUrl || '');
                      setRuleNoIndex(Boolean(rule.noIndex));
                    }}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D]"
                    title="Edit Route SEO"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeletePageRule(rule.routePath)}
                    className="p-1.5 text-rose-600"
                    title="Delete Route Rule"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Blog Articles SEO Audit & Quick-Edit */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-bold text-[#101641] text-base">
              WordPress Blog SEO Audit ({blogsWithSeo}/{blogs.length} Ready)
            </h3>
            <p className="text-xs text-slate-600">
              Quickly inspect and update per-article SEO titles, meta descriptions, focus keywords, and permalink slugs.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={blogFilter}
              onChange={(e) => setBlogFilter(e.target.value)}
              placeholder="Filter articles..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          {blogs
            .filter(
              (b) =>
                !blogFilter.trim() ||
                `${b.title} ${b.slug} ${b.focusKeyword || ''}`.toLowerCase().includes(blogFilter.toLowerCase()),
            )
            .map((b) => {
              const isEditing = editingBlogId === b.id;
              const seoOk = Boolean(b.seoTitle?.trim() && b.metaDescription?.trim());
              return (
                <div key={b.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            seoOk ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {seoOk ? 'SEO Ready' : 'Missing SEO Meta'}
                        </span>
                        <span className="text-slate-500 font-mono">/resources/blogs/{b.slug}</span>
                        {b.focusKeyword && (
                          <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-semibold">
                            Keyword: {b.focusKeyword}
                          </span>
                        )}
                      </div>
                      <div className="font-bold text-[#101641] text-sm">{b.title}</div>
                      <div className="text-slate-600">
                        SEO Title: <span className="font-medium text-[#101641]">{b.seoTitle || '(Using post title)'}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!seoOk && (
                        <button
                          type="button"
                          onClick={() =>
                            void onQuickUpdateBlogSeo(b, {
                              seoTitle: `${b.title} | NATTON SkillX Junior`.slice(0, 68),
                              metaDescription: b.excerpt.slice(0, 160),
                              focusKeyword: b.tags?.[0] || b.category,
                            }).then(() => setStatusMsg(`Generated default SEO metadata for "${b.title}".`))
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#35C5E6]/20 text-[#101641] font-semibold"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Auto-Fill SEO
                        </button>
                      )}
                      <a
                        href={`/resources/blogs/${b.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[#086A9D] font-semibold"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open
                      </a>
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditing) {
                            setEditingBlogId(null);
                          } else {
                            setEditingBlogId(b.id);
                            setBlogSeoForm({
                              slug: b.slug,
                              seoTitle: b.seoTitle || `${b.title} | NATTON SkillX Junior`,
                              metaDescription: b.metaDescription || b.excerpt,
                              focusKeyword: b.focusKeyword || b.tags?.[0] || '',
                            });
                          }
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        {isEditing ? 'Close' : 'Edit SEO'}
                      </button>
                    </div>
                  </div>

                  {isEditing && (
                    <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        value={blogSeoForm.slug}
                        onChange={(e) =>
                          setBlogSeoForm((p) => ({
                            ...p,
                            slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-|-$/g, ''),
                          }))
                        }
                        placeholder="Permalink Slug"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-mono"
                      />
                      <input
                        type="text"
                        value={blogSeoForm.focusKeyword}
                        onChange={(e) => setBlogSeoForm((p) => ({ ...p, focusKeyword: e.target.value }))}
                        placeholder="Focus Keyword"
                        className="px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <input
                        type="text"
                        value={blogSeoForm.seoTitle}
                        onChange={(e) => setBlogSeoForm((p) => ({ ...p, seoTitle: e.target.value }))}
                        placeholder="SEO Title (30–60 chars)"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <textarea
                        rows={2}
                        value={blogSeoForm.metaDescription}
                        onChange={(e) => setBlogSeoForm((p) => ({ ...p, metaDescription: e.target.value }))}
                        placeholder="Meta Description (120–160 chars)"
                        className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white"
                      />
                      <div className="sm:col-span-2 flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            void onQuickUpdateBlogSeo(b, {
                              slug: blogSeoForm.slug || b.slug,
                              seoTitle: blogSeoForm.seoTitle.trim(),
                              metaDescription: blogSeoForm.metaDescription.trim(),
                              focusKeyword: blogSeoForm.focusKeyword.trim(),
                            }).then(() => {
                              setEditingBlogId(null);
                              setStatusMsg(`Updated SEO metadata for "${b.title}".`);
                            })
                          }
                          className="px-4 py-2 rounded-xl bg-indigo-600 text-white font-semibold"
                        >
                          Save Article SEO
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingBlogId(null)}
                          className="px-4 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
}
