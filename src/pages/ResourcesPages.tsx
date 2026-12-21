import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  ListOrdered,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Tag,
  User,
} from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { extractArticleHeadings, WordPressArticleRenderer } from '../components/WordPressArticleRenderer.tsx';
import {
  BRAND_CONTACT,
  CONTENT_MIGRATION_REPORT,
  DEFAULT_PRICING_PLANS,
  PAGE_HERO_SLIDES,
  SEED_BLOGS,
  SEED_COURSES,
  SEED_FAQS,
  SEED_MEDIA,
} from '../data/seedCatalog.ts';
import {
  apiFetch,
  downloadBrochurePdf,
  downloadCertificatePdf,
  fetchApprovedProjects,
  fetchBlogs,
  fetchCmsSetting,
  fetchFaqs,
  fetchPublishedCourses,
  fetchPublishedMedia,
  verifyCertificateByCode,
} from '../services/firestoreService.ts';
import type {
  BlogPost,
  CertificateRecord,
  Course,
  FaqItem,
  MediaFile,
  PricingPlanConfig,
  StudentProject,
} from '../types/platform.ts';

function BlogSidebar({
  blogs,
  searchQuery,
  onSearchChange,
  categoryFilter,
  onCategorySelect,
  tagFilter,
  onTagSelect,
}: {
  blogs: BlogPost[];
  searchQuery: string;
  onSearchChange: (val: string) => void;
  categoryFilter: string;
  onCategorySelect: (cat: string) => void;
  tagFilter: string;
  onTagSelect: (tag: string) => void;
}) {
  const categoryCounts = Array.from(
    blogs.reduce((map, post) => {
      const cat = post.category || 'General';
      map.set(cat, (map.get(cat) || 0) + 1);
      return map;
    }, new Map<string, number>()),
  );

  const allTags = Array.from(
    new Set(blogs.flatMap((b) => (Array.isArray(b.tags) ? b.tags : []))),
  );

  return (
    <aside className="space-y-6">
      {/* Search Posts Widget */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-bold text-[#101641] text-sm mb-3 flex items-center gap-2">
          <Search className="w-4 h-4 text-[#086A9D]" />
          Search Articles
        </h3>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Keyword, topic, class..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs focus:outline-none focus:border-[#086A9D]"
          />
        </div>
      </div>

      {/* Categories Widget */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-bold text-[#101641] text-sm mb-3 flex items-center gap-2">
          <FolderOpen className="w-4 h-4 text-[#F47B20]" />
          Categories
        </h3>
        <div className="space-y-1.5 text-xs">
          <button
            type="button"
            onClick={() => onCategorySelect('All')}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-colors ${
              categoryFilter === 'All'
                ? 'bg-[#101641] text-white'
                : 'hover:bg-[#F8FAFF] text-slate-700'
            }`}
          >
            <span>All Categories</span>
            <span className="tabular-nums opacity-80">({blogs.length})</span>
          </button>
          {categoryCounts.map(([cat, count]) => (
            <button
              key={cat}
              type="button"
              onClick={() => onCategorySelect(cat)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-xl font-medium transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#086A9D] text-white'
                  : 'hover:bg-[#F8FAFF] text-slate-700'
              }`}
            >
              <span className="truncate">{cat}</span>
              <span className="tabular-nums opacity-80">({count})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Recent Posts Widget */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
        <h3 className="font-bold text-[#101641] text-sm mb-3 flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-[#35C5E6]" />
          Recent Posts
        </h3>
        <div className="space-y-3">
          {blogs.slice(0, 5).map((item) => (
            <Link
              key={item.id}
              to={`/resources/blogs/${item.slug}`}
              className="flex items-start gap-3 group"
            >
              {item.featuredImageUrl ? (
                <img
                  src={item.featuredImageUrl}
                  alt={item.title}
                  className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-[#086A9D]/10 text-[#086A9D] flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
              )}
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#101641] group-hover:text-[#086A9D] line-clamp-2 leading-snug">
                  {item.title}
                </div>
                <div className="text-[11px] text-slate-500 mt-1">
                  {item.publishedAt || item.readingTime}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Tag Cloud Widget */}
      {allTags.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
          <h3 className="font-bold text-[#101641] text-sm mb-3 flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#A4CF39]" />
            Popular Tags
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {tagFilter && (
              <button
                type="button"
                onClick={() => onTagSelect('')}
                className="px-2.5 py-1 rounded-lg bg-slate-200 text-[#101641] text-[11px] font-semibold"
              >
                Clear Tag ×
              </button>
            )}
            {allTags.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onTagSelect(tagFilter === t ? '' : t)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                  tagFilter === t
                    ? 'bg-[#101641] text-white border-[#101641]'
                    : 'bg-[#F8FAFF] text-slate-700 border-slate-200 hover:border-[#086A9D]'
                }`}
              >
                #{t}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* WordPress CTA Widget */}
      <div className="rounded-2xl bg-gradient-to-br from-[#101641] to-[#086A9D] text-white p-6 space-y-3">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#35C5E6]">
          Free Trial Session
        </div>
        <h3 className="text-lg font-bold font-['Fredoka',sans-serif]">
          Explore AI Explorer &amp; Creator Live
        </h3>
        <p className="text-xs text-slate-200 leading-relaxed">
          Book a 30-minute consultation for Class 4–12 students or partner with us for an educator workshop.
        </p>
        <div className="flex flex-wrap gap-2 pt-1">
          <Link
            to="/book-demo"
            className="px-4 py-2 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-xs font-semibold"
          >
            Book Free Demo
          </Link>
          <Link
            to="/admission"
            className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold"
          >
            Online Admission
          </Link>
        </div>
      </div>
    </aside>
  );
}

export function BlogsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [blogs, setBlogs] = useState<BlogPost[]>(SEED_BLOGS);
  const [categoryFilter, setCategoryFilter] = useState<string>(searchParams.get('cat') || 'All');
  const [tagFilter, setTagFilter] = useState<string>(searchParams.get('tag') || '');
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');

  useEffect(() => {
    void fetchBlogs(false).then(setBlogs);
  }, []);

  useEffect(() => {
    const catParam = searchParams.get('cat');
    const tagParam = searchParams.get('tag');
    const qParam = searchParams.get('q');
    if (catParam !== null) setCategoryFilter(catParam || 'All');
    if (tagParam !== null) setTagFilter(tagParam);
    if (qParam !== null) setSearchQuery(qParam);
  }, [searchParams]);

  const applyCategoryFilter = (cat: string) => {
    setCategoryFilter(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('cat');
    else next.set('cat', cat);
    setSearchParams(next, { replace: true });
  };

  const applyTagFilter = (tag: string) => {
    setTagFilter(tag);
    const next = new URLSearchParams(searchParams);
    if (!tag) next.delete('tag');
    else next.set('tag', tag);
    setSearchParams(next, { replace: true });
  };

  const applySearchQuery = (q: string) => {
    setSearchQuery(q);
    const next = new URLSearchParams(searchParams);
    if (!q.trim()) next.delete('q');
    else next.set('q', q);
    setSearchParams(next, { replace: true });
  };

  const categories = ['All', ...Array.from(new Set(blogs.map((b) => b.category)))];
  const filtered = blogs.filter((b) => {
    const matchesCat = categoryFilter === 'All' || b.category === categoryFilter;
    const matchesTag =
      !tagFilter ||
      (Array.isArray(b.tags) && b.tags.some((t) => t.toLowerCase() === tagFilter.toLowerCase()));
    const matchesQuery =
      !searchQuery.trim() ||
      `${b.title} ${b.excerpt} ${b.content} ${(b.tags || []).join(' ')}`
        .toLowerCase()
        .includes(searchQuery.toLowerCase());
    return matchesCat && matchesTag && matchesQuery;
  });

  // WordPress sticky/featured post logic: first sticky post when showing unfiltered, or newest post
  const featuredPost =
    categoryFilter === 'All' && !tagFilter && !searchQuery.trim()
      ? filtered.find((b) => b.featured) || filtered[0]
      : null;
  const gridPosts = featuredPost ? filtered.filter((b) => b.id !== featuredPost.id) : filtered;

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Editorial Journal · Blogs & Guides"
        title="Parent, Student & Educator Insights"
        subtitle="WordPress-style curated guides on safe AI education, NEP 2020 classroom workflows, and project-based learning for Class 4 to Class 12."
        slides={PAGE_HERO_SLIDES.blogs}
        initialSlideIndex={0}
      />
      <div className="max-w-7xl mx-auto px-6 py-12">
        <div className="flex flex-wrap gap-2 mb-8">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => applyCategoryFilter(cat)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#101641] text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-700 hover:border-[#086A9D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main WordPress Feed Column */}
          <div className="lg:col-span-8 space-y-8">
            {filtered.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
                No articles matched your filter. Try clearing the search query or selecting All Categories.
              </div>
            ) : (
              <>
                {featuredPost && (
                  <article className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-md transition-shadow">
                    {featuredPost.featuredImageUrl && (
                      <Link to={`/resources/blogs/${featuredPost.slug}`} className="block relative overflow-hidden">
                        <img
                          src={featuredPost.featuredImageUrl}
                          alt={featuredPost.title}
                          className="w-full h-64 sm:h-80 object-cover hover:scale-[1.02] transition-transform duration-500"
                          referrerPolicy="no-referrer"
                        />
                        <span className="absolute top-4 left-4 px-3 py-1 rounded-lg bg-[#F47B20] text-white text-xs font-bold shadow-sm">
                          Featured Article
                        </span>
                      </Link>
                    )}
                    <div className="p-6 sm:p-8 space-y-4">
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span className="px-2.5 py-1 rounded-lg bg-[#086A9D]/10 text-[#086A9D] font-bold">
                          {featuredPost.category}
                        </span>
                        {featuredPost.publishedAt && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {featuredPost.publishedAt}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          {featuredPost.readingTime}
                        </span>
                      </div>
                      <Link to={`/resources/blogs/${featuredPost.slug}`} className="block group">
                        <h2 className="text-2xl sm:text-3xl font-bold text-[#101641] group-hover:text-[#086A9D] font-['Fredoka',sans-serif] leading-tight">
                          {featuredPost.title}
                        </h2>
                      </Link>
                      <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                        {featuredPost.excerpt}
                      </p>
                      {featuredPost.tags && featuredPost.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {featuredPost.tags.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => applyTagFilter(t)}
                              className="px-2.5 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-semibold"
                            >
                              #{t}
                            </button>
                          ))}
                        </div>
                      )}
                      <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <span className="inline-flex items-center gap-2 font-semibold text-slate-700">
                          <User className="w-4 h-4 text-[#086A9D]" />
                          {featuredPost.authorName}
                        </span>
                        <Link
                          to={`/resources/blogs/${featuredPost.slug}`}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold transition-colors"
                        >
                          Continue Reading
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </article>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {gridPosts.map((post) => (
                    <article
                      key={post.id}
                      className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow"
                    >
                      {post.featuredImageUrl && (
                        <Link to={`/resources/blogs/${post.slug}`} className="block overflow-hidden">
                          <img
                            src={post.featuredImageUrl}
                            alt={post.title}
                            className="w-full h-48 object-cover hover:scale-[1.03] transition-transform duration-500"
                            referrerPolicy="no-referrer"
                          />
                        </Link>
                      )}
                      <div className="p-5 sm:p-6 flex-1 flex flex-col">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#086A9D] mb-2">
                          <span className="px-2 py-0.5 rounded bg-[#086A9D]/10">{post.category}</span>
                          <span className="text-slate-400">·</span>
                          <span className="text-slate-500">{post.readingTime}</span>
                          {post.publishedAt && (
                            <>
                              <span className="text-slate-400">·</span>
                              <span className="text-slate-500">{post.publishedAt}</span>
                            </>
                          )}
                        </div>
                        <Link to={`/resources/blogs/${post.slug}`} className="block group mb-2">
                          <h2 className="text-lg font-bold text-[#101641] group-hover:text-[#086A9D] leading-snug">
                            {post.title}
                          </h2>
                        </Link>
                        <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-4">{post.excerpt}</p>
                        {post.tags && post.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mb-4">
                            {post.tags.slice(0, 3).map((t) => (
                              <button
                                key={t}
                                type="button"
                                onClick={() => applyTagFilter(t)}
                                className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold"
                              >
                                #{t}
                              </button>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-3.5 border-t border-slate-100 text-xs text-slate-500">
                          <span className="truncate pr-2">{post.authorName}</span>
                          <Link
                            to={`/resources/blogs/${post.slug}`}
                            className="font-semibold text-[#086A9D] hover:text-[#101641] whitespace-nowrap"
                          >
                            Read article →
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            )}
          </div>

          {/* WordPress Sidebar Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <BlogSidebar
              blogs={blogs}
              searchQuery={searchQuery}
              onSearchChange={applySearchQuery}
              categoryFilter={categoryFilter}
              onCategorySelect={applyCategoryFilter}
              tagFilter={tagFilter}
              onTagSelect={applyTagFilter}
            />
          </div>
        </div>
      </div>
      <PageFaqSection
        categories={['Blogs & Resources']}
        eyebrow="Editorial Standards"
        heading="About Our Parent & Teacher Reading Guides"
        variant="warm-accordion"
        ctaLabel="Explore Student Courses"
        ctaTo="/courses"
      />
    </div>
  );
}

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const [blogs, setBlogs] = useState<BlogPost[]>(SEED_BLOGS);
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);
  const [copiedLink, setCopiedLink] = useState(false);
  const [sidebarSearch, setSidebarSearch] = useState('');

  useEffect(() => {
    setLoading(true);
    void fetchBlogs(false).then((list) => {
      setBlogs(list);
      const match = list.find((b) => b.slug === slug || b.id === slug) || null;
      setPost(match);
      setLoading(false);
    });
  }, [slug]);

  if (loading) {
    return <div className="max-w-4xl mx-auto px-6 py-20 text-slate-600">Loading article...</div>;
  }

  if (!post) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#101641] mb-3">Article not found</h1>
        <Link to="/resources/blogs" className="text-[#086A9D] font-semibold">
          ← Back to all articles
        </Link>
      </div>
    );
  }

  const headings = extractArticleHeadings(post.content);
  const currentIndex = blogs.findIndex((b) => b.id === post.id);
  const prevPost = currentIndex > 0 ? blogs[currentIndex - 1] : null;
  const nextPost = currentIndex >= 0 && currentIndex < blogs.length - 1 ? blogs[currentIndex + 1] : null;
  const relatedPosts = blogs
    .filter((b) => b.id !== post.id)
    .sort((a, b) => (a.category === post.category ? -1 : 0) - (b.category === post.category ? -1 : 0))
    .slice(0, 2);

  const handleCopyShare = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(window.location.href).then(() => {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
      });
    }
  };

  return (
    <article className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow={`${post.category} · ${post.readingTime}${post.publishedAt ? ` · ${post.publishedAt}` : ''}`}
        title={post.title}
        subtitle={`By ${post.authorName}`}
        slides={PAGE_HERO_SLIDES.blogDetailPool.filter((s) => s.imageUrl !== post.featuredImageUrl).slice(0, 3)}
        initialSlideIndex={0}
      />

      <div className="max-w-7xl mx-auto px-6 py-10">
        {/* WordPress Breadcrumbs */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-6">
          <Link to="/" className="hover:text-[#086A9D]">Home</Link>
          <span>/</span>
          <Link to="/resources/blogs" className="hover:text-[#086A9D]">Blogs</Link>
          <span>/</span>
          <span className="text-[#086A9D] font-semibold">{post.category}</span>
          <span>/</span>
          <span className="text-[#101641] font-semibold truncate max-w-xs">{post.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* WordPress Single Article Body */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-slate-100">
              <Link to="/resources/blogs" className="inline-flex items-center gap-2 text-xs sm:text-sm text-[#086A9D] font-semibold">
                <ArrowLeft className="w-4 h-4" />
                Back to All Articles
              </Link>
              <button
                type="button"
                onClick={handleCopyShare}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-[#101641] hover:bg-slate-50"
              >
                <Share2 className="w-3.5 h-3.5 text-[#086A9D]" />
                {copiedLink ? 'Link Copied!' : 'Share Article'}
              </button>
            </div>

            {post.featuredImageUrl && (
              <img
                src={post.featuredImageUrl}
                alt={post.title}
                className="w-full h-64 sm:h-80 object-cover rounded-2xl border border-slate-200 mb-7"
                referrerPolicy="no-referrer"
              />
            )}

            <p className="text-base sm:text-lg font-medium text-[#101641] leading-relaxed bg-[#F8FAFF] p-4 rounded-2xl border border-slate-200 mb-6">
              {post.excerpt}
            </p>

            {/* WordPress Table of Contents */}
            {headings.length > 0 && (
              <div className="mb-7 p-5 rounded-2xl bg-[#ECFEFF]/60 border border-[#35C5E6]/40">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#086A9D] mb-2.5">
                  <ListOrdered className="w-4 h-4" />
                  Table of Contents
                </div>
                <ul className="space-y-1.5 text-sm">
                  {headings.map((h) => (
                    <li key={h.id} className={h.level === 3 ? 'pl-4 text-xs' : 'font-semibold'}>
                      <a href={`#${h.id}`} className="text-[#101641] hover:text-[#086A9D] hover:underline">
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <WordPressArticleRenderer content={post.content} />

            {/* Post Tags */}
            {post.tags && post.tags.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-slate-500">Tags:</span>
                {post.tags.map((t) => (
                  <span key={t} className="px-3 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-[#101641]">
                    #{t}
                  </span>
                ))}
              </div>
            )}

            {/* WordPress Author Bio Box */}
            <div className="mt-8 p-5 sm:p-6 rounded-2xl bg-[#F8FAFF] border border-slate-200 flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#101641] text-white flex items-center justify-center shrink-0">
                <User className="w-6 h-6 text-[#35C5E6]" />
              </div>
              <div>
                <div className="text-xs uppercase tracking-wider font-semibold text-[#086A9D]">About the Author</div>
                <div className="font-bold text-[#101641] text-base">{post.authorName}</div>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  {post.authorBio ||
                    'Educators and curriculum mentors at NATTON SkillX Junior building child-safe AI, coding, and NEP 2020 learning pathways.'}
                </p>
              </div>
            </div>

            {/* WordPress Prev / Next Post Navigation */}
            {(prevPost || nextPost) && (
              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prevPost ? (
                  <Link
                    to={`/resources/blogs/${prevPost.slug}`}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-[#086A9D] transition-colors text-left"
                  >
                    <div className="text-[11px] font-semibold text-slate-500 mb-1">← Previous Article</div>
                    <div className="text-sm font-bold text-[#101641] line-clamp-2">{prevPost.title}</div>
                  </Link>
                ) : (
                  <div />
                )}
                {nextPost && (
                  <Link
                    to={`/resources/blogs/${nextPost.slug}`}
                    className="p-4 rounded-2xl border border-slate-200 hover:border-[#086A9D] transition-colors text-right"
                  >
                    <div className="text-[11px] font-semibold text-slate-500 mb-1">Next Article →</div>
                    <div className="text-sm font-bold text-[#101641] line-clamp-2">{nextPost.title}</div>
                  </Link>
                )}
              </div>
            )}

            {/* Related Posts */}
            {relatedPosts.length > 0 && (
              <div className="mt-8 pt-6 border-t border-slate-200 space-y-4">
                <h3 className="font-bold text-[#101641] text-base">Related Reading</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {relatedPosts.map((rp) => (
                    <Link
                      key={rp.id}
                      to={`/resources/blogs/${rp.slug}`}
                      className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 hover:border-[#086A9D] transition-colors"
                    >
                      <div className="text-[11px] font-semibold text-[#086A9D] mb-1">{rp.category}</div>
                      <div className="font-bold text-sm text-[#101641] line-clamp-2">{rp.title}</div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="lg:col-span-4 lg:sticky lg:top-24">
            <BlogSidebar
              blogs={blogs}
              searchQuery={sidebarSearch}
              onSearchChange={(val) => {
                setSidebarSearch(val);
                if (val.trim().length >= 2) {
                  navigate(`/resources/blogs?q=${encodeURIComponent(val.trim())}`);
                }
              }}
              categoryFilter={post.category}
              onCategorySelect={(cat) =>
                navigate(cat === 'All' ? '/resources/blogs' : `/resources/blogs?cat=${encodeURIComponent(cat)}`)
              }
              tagFilter=""
              onTagSelect={(t) =>
                navigate(t ? `/resources/blogs?tag=${encodeURIComponent(t)}` : '/resources/blogs')
              }
            />
          </div>
        </div>
      </div>

      <PageFaqSection
        categories={['Blogs & Resources', 'Course Eligibility']}
        eyebrow="Related Questions"
        heading="Questions Inspired by This Guide"
        variant="compact-cards"
        ctaLabel="All Articles"
        ctaTo="/resources/blogs"
      />
    </article>
  );
}

export function StudentProjectsPage() {
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('All');

  useEffect(() => {
    void fetchApprovedProjects().then((list) => {
      setProjects(list);
      setLoading(false);
    });
  }, []);

  const categories = ['All', ...Array.from(new Set(projects.map((p) => p.category)))];
  const visible = projects.filter((p) => categoryFilter === 'All' || p.category === categoryFilter);

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Consent-Verified Showcase"
        title="Student Projects Showcase"
        subtitle="Every showcased student project is published strictly after parent/guardian consent verification and instructor review. Only student first name and class are displayed for child safety."
        slides={PAGE_HERO_SLIDES.projects}
        initialSlideIndex={0}
      />
      <div className="max-w-7xl mx-auto px-6 py-14">

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
            Loading verified student projects...
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center max-w-2xl mx-auto">
            <Sparkles className="w-10 h-10 text-[#086A9D] mx-auto mb-3" />
            <h2 className="text-xl font-bold text-[#101641] mb-2">New Student Showcase Entries Coming Soon</h2>
            <p className="text-sm text-slate-600 mb-6">
              We publish only genuine, guardian-consented student projects reviewed by NATTON SkillX Junior mentors. Meanwhile, explore our interactive Playground to try coding and smart automation simulations yourself!
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link
                to="/playground"
                className="px-5 py-2.5 rounded-xl bg-[#086A9D] text-white text-sm font-semibold hover:bg-[#101641]"
              >
                Open Interactive Playground
              </Link>
              <Link
                to="/admission"
                className="px-5 py-2.5 rounded-xl border border-slate-300 text-[#101641] text-sm font-semibold hover:bg-slate-50"
              >
                Apply for Next Batch
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2 mb-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium ${
                    categoryFilter === cat
                      ? 'bg-[#101641] text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visible.map((proj) => (
                <div key={proj.id} className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col">
                  <div className="text-xs font-semibold text-[#086A9D] mb-2">
                    {proj.category} · {proj.studentClass}
                  </div>
                  <h2 className="text-lg font-bold text-[#101641] mb-2">{proj.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed flex-1 mb-4">{proj.summary}</p>
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Built by {proj.studentFirstName}</span>
                    {proj.demoUrl && (
                      <a
                        href={proj.demoUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#086A9D] font-semibold hover:underline"
                      >
                        View Demo
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Child Safety Charter Band */}
      <section className="py-12 bg-[#101641] text-white">
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
          <div>
            <div className="text-xs font-bold text-[#35C5E6] uppercase mb-1">01 · Guardian Consent First</div>
            <p className="text-slate-300">No student work is shared publicly without explicit guardian verification.</p>
          </div>
          <div>
            <div className="text-xs font-bold text-[#F47B20] uppercase mb-1">02 · Zero Personal Info</div>
            <p className="text-slate-300">Only the student&apos;s first name, class level, and mentor-reviewed build summary appear.</p>
          </div>
          <div>
            <div className="text-xs font-bold text-[#A4CF39] uppercase mb-1">03 · Try It Yourself</div>
            <p className="text-slate-300">Want to build a mini project right now? Open our browser Playground lab.</p>
          </div>
        </div>
      </section>

      <PageFaqSection
        categories={['Projects & Showcase']}
        eyebrow="Showcase Policy"
        heading="Questions About Consent & Student Portfolios"
        variant="compact-cards"
        ctaLabel="Try Interactive Playground"
        ctaTo="/playground"
      />
    </div>
  );
}

export function MediaGalleryPage() {
  const [media, setMedia] = useState<MediaFile[]>(SEED_MEDIA);
  const [filter, setFilter] = useState<'All' | 'Session Photo' | 'Illustration'>('All');

  useEffect(() => {
    void fetchPublishedMedia(false).then(setMedia);
  }, []);

  const visible = media.filter((m) => filter === 'All' || m.category === filter);

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Media Gallery"
        title="Learning Illustrations & Classroom Moments"
        subtitle="We clearly separate 3D educational illustrations from consent-verified real classroom and school workshop photographs uploaded by our academic staff."
        slides={PAGE_HERO_SLIDES.gallery}
        initialSlideIndex={0}
      />
      <div className="max-w-7xl mx-auto px-6 py-14 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-white rounded-2xl border border-slate-200 p-5 text-xs sm:text-sm">
          <div className="flex items-start gap-3">
            <span className="font-mono font-bold text-[#086A9D] shrink-0">01.</span>
            <p className="text-slate-600">
              <strong className="text-[#101641]">3D Concept Illustrations:</strong> Created to represent classroom environments, coding labs, and school innovation programs cleanly.
            </p>
          </div>
          <div className="flex items-start gap-3">
            <span className="font-mono font-bold text-[#F47B20] shrink-0">02.</span>
            <p className="text-slate-600">
              <strong className="text-[#101641]">Session Photographs:</strong> Real photographs appear here strictly after institutional &amp; guardian consent verification.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(['All', 'Session Photo', 'Illustration'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-xl text-sm font-medium ${
                filter === tab
                  ? 'bg-[#101641] text-white'
                  : 'bg-white border border-slate-200 text-slate-700'
              }`}
            >
              {tab === 'All' ? 'All Media' : tab === 'Session Photo' ? 'Consent-Verified Session Photos' : '3D Concept Illustrations'}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
            <ImageIcon className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            No items uploaded in this category yet. Staff can upload consent-verified classroom photography in Admin CMS.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {visible.map((item) => (
              <div key={item.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                <img
                  src={item.url}
                  alt={item.altText}
                  className="w-full h-56 object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="p-4">
                  <div className="text-xs font-semibold text-[#086A9D] mb-1">
                    {item.category === 'Illustration' ? '3D Educational Illustration' : 'Verified Session Photo'}
                  </div>
                  <h2 className="font-semibold text-[#101641] text-sm">{item.title}</h2>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <PageFaqSection
        categories={['Media Gallery']}
        eyebrow="Media Transparency"
        heading="Illustrations vs. Real Classroom Photography"
        variant="clean-split"
        ctaLabel="View School Workshops"
        ctaTo="/schools"
      />
    </div>
  );
}

export function BrochurePage() {
  const [courses, setCourses] = useState<Course[]>(SEED_COURSES);
  const [plans, setPlans] = useState<PricingPlanConfig[]>(DEFAULT_PRICING_PLANS);

  useEffect(() => {
    void fetchPublishedCourses(false).then(setCourses);
    void fetchCmsSetting<{ items: PricingPlanConfig[] }>('pricing_plans', { items: DEFAULT_PRICING_PLANS }).then(
      (res) => res.items && setPlans(res.items),
    );
  }, []);

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Official Program Information"
        title="NATTON SkillX Junior Brochure"
        subtitle="Class 4 to Class 12 Student Tracks & AI for Teachers · Hubballi & Bengaluru · Online & Offline"
        slides={PAGE_HERO_SLIDES.brochure}
        initialSlideIndex={0}
      >
        <button
          type="button"
          onClick={() => downloadBrochurePdf(courses)}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white font-semibold text-sm shrink-0 transition-colors"
        >
          <Download className="w-4 h-4" />
          Download PDF Brochure
        </button>
      </PageHeroCarousel>

      <div className="max-w-5xl mx-auto px-6 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-8 border-b border-slate-200">
            <div>
              <h2 className="text-2xl font-bold text-[#101641] font-['Fredoka',sans-serif] mb-1">
                Program Fees &amp; Curriculum Overview
              </h2>
              <p className="text-slate-600 text-sm">
                Download the complete printable summary or review batch timings below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => downloadBrochurePdf(courses)}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold text-sm shrink-0 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download PDF Brochure
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 py-8 border-b border-slate-200">
            {plans.map((p) => (
              <div key={p.id} className="rounded-2xl bg-[#F8FAFF] border border-slate-200 p-5">
                <div className="text-xs font-semibold text-[#086A9D] mb-1">
                  {p.mode} · {p.days}
                </div>
                <h2 className="text-lg font-bold text-[#101641] mb-1">{p.title}</h2>
                <p className="text-2xl font-bold text-[#F47B20] tabular-nums mb-1">
                  ₹{p.feeInr.toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-600">{p.timing} · {p.durationNote}</p>
              </div>
            ))}
          </div>

          <div className="py-8 space-y-4">
            <h2 className="text-xl font-bold text-[#101641]">Included Programs & Curriculum Tracks</h2>
            {courses.map((c) => (
              <div key={c.id} className="p-4 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-medium text-[#086A9D] mb-1">
                    {c.program} · {c.targetClass} · {c.mode} {c.isDraftProposal ? '· Draft Proposal' : ''}
                  </div>
                  <h3 className="font-bold text-[#101641]">{c.title}</h3>
                  <p className="text-sm text-slate-600 mt-1">{c.summary}</p>
                </div>
                <Link
                  to={`/courses/${c.slug}`}
                  className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] whitespace-nowrap"
                >
                  View Curriculum →
                </Link>
              </div>
            ))}
          </div>
        </div>
      </div>

      <PageFaqSection
        categories={['Brochure & Program', 'Fees & Timings']}
        eyebrow="Brochure Details"
        heading="Questions About Fees, Schedules & Program Scope"
        variant="two-column-grid"
        ctaLabel="Apply for Admission"
        ctaTo="/admission"
      />
    </div>
  );
}

export function FaqsPage() {
  const [faqs, setFaqs] = useState<FaqItem[]>(SEED_FAQS);
  const [category, setCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    void fetchFaqs(false).then(setFaqs);
  }, []);

  const categories = ['All', ...Array.from(new Set(faqs.map((f) => f.category)))];
  const visible = faqs.filter((f) => {
    const matchCat = category === 'All' || f.category === category;
    const matchText =
      !searchQuery.trim() ||
      f.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.answer.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCat && matchText;
  });

  return (
    <div className="bg-[#FFFBF2] min-h-screen">
      <PageHeroCarousel
        eyebrow="Help Center"
        title="Frequently Asked Questions"
        subtitle={`Clear answers for parents, students, and schools. Need personal guidance? Call ${BRAND_CONTACT.phone} or book a free consultation.`}
        slides={PAGE_HERO_SLIDES.faqs}
        initialSlideIndex={0}
      />
      <div className="max-w-5xl mx-auto px-6 py-14 space-y-8">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600">
            Showing <span className="font-bold text-[#101641] tabular-nums">{visible.length}</span> published answers synced live from our academic help center.
          </p>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search questions, timings, consent..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-amber-200 text-sm focus:outline-none focus:border-[#086A9D]"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                category === cat
                  ? 'bg-[#101641] text-white'
                  : 'bg-white border border-amber-200/80 text-slate-700 hover:border-[#086A9D]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visible.map((faq) => (
            <div key={faq.id} className="bg-white rounded-2xl border border-amber-200/80 p-6">
              <div className="text-xs font-semibold text-[#F47B20] mb-1">{faq.category}</div>
              <h2 className="text-base font-bold text-[#101641] mb-2">{faq.question}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function VerifyCertificatePage() {
  const [code, setCode] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<CertificateRecord | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = code.trim();
    if (!cleaned) return;
    setChecking(true);
    setResult(null);
    setErrorMsg('');
    try {
      const cert = await verifyCertificateByCode(cleaned);
      if (cert) {
        setResult(cert);
      } else {
        setErrorMsg('No certificate record matched that Certificate ID. Please double-check the exact ID printed on the certificate.');
      }
    } catch {
      setErrorMsg('Unable to verify that Certificate ID. Please enter a valid Certificate ID.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Official Verification"
        title="Verify NATTON SkillX Junior Certificate"
        subtitle="Enter the unique Certificate ID issued upon completion of course milestones or school AI workshops."
        slides={PAGE_HERO_SLIDES.verifyCertificate}
        initialSlideIndex={0}
      />
      <div className="max-w-2xl mx-auto px-6 py-14">
        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-10 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <Award className="w-8 h-8 text-[#086A9D]" />
            <div>
              <h2 className="text-xl font-bold text-[#101641] font-['Fredoka',sans-serif]">
                Certificate Lookup
              </h2>
              <p className="text-xs text-slate-500">Enter the unique Certificate ID issued upon completion.</p>
            </div>
          </div>

          <form onSubmit={handleVerify} className="flex flex-col sm:flex-row gap-3 mt-6">
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. cert_1730... or NSXJ-CERT-..."
              className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-[#086A9D]"
              required
            />
            <button
              type="submit"
              disabled={checking}
              className="px-6 py-3 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold text-sm disabled:opacity-60"
            >
              {checking ? 'Checking...' : 'Verify'}
            </button>
          </form>

          {errorMsg && (
            <div className="mt-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {errorMsg}
            </div>
          )}

          {result && (
            <div className="mt-6 p-6 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 font-bold text-emerald-800 text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  {result.status === 'Issued' ? 'Verified Authentic Certificate' : 'Certificate Revoked'}
                </span>
                <span className="text-xs font-mono text-slate-600">{result.certificateCode}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-2">
                <div>
                  <span className="text-xs text-slate-500 block">Recipient</span>
                  <span className="font-semibold text-[#101641]">{result.recipientName}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Program / Event</span>
                  <span className="font-semibold text-[#101641]">{result.courseOrEventTitle}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Award Title</span>
                  <span className="font-semibold text-[#101641]">{result.title}</span>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Issued Date</span>
                  <span className="font-semibold text-[#101641]">{result.issuedDate}</span>
                </div>
              </div>
              {result.status === 'Issued' && (
                <button
                  type="button"
                  onClick={() => downloadCertificatePdf(result)}
                  className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#101641] text-white text-xs font-semibold"
                >
                  <Download className="w-4 h-4" />
                  Download Certificate PDF
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <PageFaqSection
        categories={['Certificate Verification', 'Certification']}
        eyebrow="Certificate Verification Guide"
        heading="How Certificate Authenticity Checks Work"
        variant="warm-accordion"
        ctaLabel="Explore Events & Workshops"
        ctaTo="/events"
      />
    </div>
  );
}

export function MigrationReportPage() {
  const [status, setStatus] = useState<Record<string, unknown> | null>(null);

  useEffect(() => {
    void apiFetch<Record<string, unknown>>('/api/integrations/status')
      .then(setStatus)
      .catch(() => {});
  }, []);

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Transparency & Content Audit"
        title="Website Content Migration & Platform Status Report"
        subtitle="Summary of verified information migrated from NATTON SkillX Junior references and items reserved for authentic Admin CMS upload without fabrication."
        slides={PAGE_HERO_SLIDES.migrationReport}
        initialSlideIndex={0}
      />
      <div className="max-w-5xl mx-auto px-6 py-14 space-y-8">

        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Source</th>
                  <th className="px-5 py-3.5">Content Scope</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {CONTENT_MIGRATION_REPORT.map((row) => (
                  <tr key={row.sourceUrl}>
                    <td className="px-5 py-4 font-medium text-[#101641]">{row.sourceUrl}</td>
                    <td className="px-5 py-4 text-slate-600">{row.contentMigrated}</td>
                    <td className="px-5 py-4 font-semibold text-[#086A9D] whitespace-nowrap">{row.status}</td>
                    <td className="px-5 py-4 text-slate-600">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {status && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <h2 className="font-bold text-[#101641] mb-4 flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#086A9D]" />
              Live Integration Readiness
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
              {Object.entries(status).map(([k, v]) => (
                <div key={k} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200">
                  <div className="text-xs text-slate-500 mb-1">{k}</div>
                  <div className="font-semibold text-[#101641]">{String(v)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <PageFaqSection
        categories={['Media Gallery', 'AI Safety']}
        eyebrow="Governance FAQs"
        heading="Transparency & Content Review Standards"
        variant="compact-cards"
        ctaLabel="Read Privacy Policy"
        ctaTo="/legal/privacy"
      />
    </div>
  );
}

export function LegalPage({ type }: { type: 'privacy' | 'child-safety' | 'terms' | 'cookies' }) {
  const titles = {
    privacy: 'Privacy Policy — NATTON SkillX Junior',
    'child-safety': 'Child Safety & Guardian Consent Policy',
    terms: 'Terms & Conditions — NATTON SkillX Junior',
    cookies: 'Cookie Policy — NATTON SkillX Junior',
  };

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Legal & Compliance"
        title={titles[type]}
        subtitle={`Operated by ${BRAND_CONTACT.company} — child-first safety, guardian consent, and transparent educational governance.`}
        slides={
          type === 'privacy'
            ? PAGE_HERO_SLIDES.legalPrivacy
            : type === 'child-safety'
              ? PAGE_HERO_SLIDES.legalSafety
              : type === 'cookies'
                ? PAGE_HERO_SLIDES.legalCookies
                : PAGE_HERO_SLIDES.legalTerms
        }
        initialSlideIndex={0}
      />
      <div className="max-w-3xl mx-auto px-6 py-14 space-y-6">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { path: '/legal/privacy', key: 'privacy', label: 'Privacy Policy' },
              { path: '/legal/child-safety', key: 'child-safety', label: 'Child Safety & Consent' },
              { path: '/legal/terms', key: 'terms', label: 'Terms & Conditions' },
              { path: '/legal/cookies', key: 'cookies', label: 'Cookie Policy' },
            ] as const
          ).map((item) => (
            <Link
              key={item.key}
              to={item.path}
              className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                type === item.key
                  ? 'bg-[#101641] text-white border-[#101641]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-[#086A9D]'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-8 sm:p-12">
          <div className="flex items-center gap-2 text-[#086A9D] text-xs font-semibold uppercase tracking-widest mb-4">
            <ShieldCheck className="w-4 h-4" />
            Policy Details
          </div>

          {type === 'privacy' && (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p>
                <strong>Operated by:</strong> {BRAND_CONTACT.company} ({BRAND_CONTACT.brand}).
              </p>
              <p>
                <strong>1. Purpose of Data Collection:</strong> We collect only essential student and guardian information required for admissions, batch coordination, educational progress tracking, parent notifications, and certificate issuance.
              </p>
              <p>
                <strong>2. Isolation of Personal Details:</strong> Sensitive student and parent contact information is stored in access-controlled profile partitions readable only by the account owner and authorized administrative staff. We never sell student data or show behavioral advertising to children.
              </p>
              <p>
                <strong>3. Third-Party Services &amp; Data Retention:</strong> Only essential communication, payment verification, and cloud storage services strictly required to deliver enrolled learning programs are used. Student admission records are retained safely for academic verification and certificate lookup.
              </p>
              <p>
                <strong>4. Data Correction &amp; Deletion:</strong> Parents or guardians may review, update, or request deletion of child records at any time from the Parent Portal or by contacting {BRAND_CONTACT.email} or {BRAND_CONTACT.phone}.
              </p>
            </div>
          )}

          {type === 'child-safety' && (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p>
                <strong>1. Mandatory Guardian Consent:</strong> Minor admissions and public student project showcases require explicit parent/guardian consent.
              </p>
              <p>
                <strong>2. Zero Public Minor PII:</strong> Public student project showcases display only verified projects with the student&apos;s first name and class—never phone numbers, emails, home addresses, or unconsented photographs.
              </p>
              <p>
                <strong>3. Safe Learning Environment:</strong> All AI tutor interactions and interactive playground activities run inside guided educational boundaries. Students have no open unmoderated public chat with strangers.
              </p>
            </div>
          )}

          {type === 'terms' && (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p>
                <strong>Effective Entity:</strong> {BRAND_CONTACT.company} ({BRAND_CONTACT.brand}). By accessing our website, Interactive Playground, admissions portal, or workshops, parents, guardians, educators, and students agree to these Terms &amp; Conditions.
              </p>
              <p>
                <strong>1. Educational Services:</strong> NATTON SkillX Junior provides structured AI, coding, smart automation, and educator workshops for Class 4–12 learners and school teachers online and at our Hubballi &amp; Bengaluru centers.
              </p>
              <p>
                <strong>2. Admissions, Fees &amp; Receipts:</strong> Published program fees (Weekday Online ₹1,999, Weekend Offline ₹999) and batch configurations are administered by authorized NATTON SkillX Junior staff. Guardian approval is mandatory before enrolling learners under 18. Official receipts are issued for every verified online or offline payment.
              </p>
              <p>
                <strong>3. Acceptable Use &amp; Safety:</strong> Users must not misuse interactive AI assistants, upload harmful files, attempt unauthorized access to administrative portals, or impersonate another learner or educator.
              </p>
              <p>
                <strong>4. Intellectual Property &amp; Certificates:</strong> Curriculum guides, course syllabi, illustrations, and digital materials belong to {BRAND_CONTACT.company}. Completion certificates are awarded only after genuine participation and mentor evaluation and can be verified publicly via our Certificate Verification page.
              </p>
            </div>
          )}

          {type === 'cookies' && (
            <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
              <p>
                <strong>About Cookies &amp; Browser Storage:</strong> This Cookie Policy explains how {BRAND_CONTACT.company} ({BRAND_CONTACT.brand}) uses cookies and equivalent browser storage technologies when you visit our website.
              </p>
              <p>
                <strong>1. Strictly Essential Authentication &amp; Security Storage:</strong> Essential session tokens keep Teachers and authorized Administrators securely signed into their portals, prevent cross-site request forgery, and preserve form validation integrity. These cannot be disabled without breaking portal sign-in.
              </p>
              <p>
                <strong>2. Functional &amp; Accessibility Preferences:</strong> Lightweight local storage entries remember UI preferences such as dismissing this cookie notice banner or caching interactive playground exercises locally on your device.
              </p>
              <p>
                <strong>3. Zero Behavioral Ad-Tracking for Children:</strong> NATTON SkillX Junior does <strong>not</strong> place third-party behavioral advertising cookies, retargeting pixels, or cross-site ad trackers on student, parent, or school learning pages.
              </p>
              <p>
                <strong>4. Managing Cookie Preferences:</strong> You may clear or block cookies anytime from your web browser&apos;s privacy settings. For questions regarding privacy or browser storage, reach us at {BRAND_CONTACT.email} or {BRAND_CONTACT.phone}.
              </p>
            </div>
          )}
        </div>
      </div>
      <PageFaqSection
        categories={['AI Safety', 'Admissions & Fees']}
        eyebrow="Safety & Consent"
        heading="Common Parent Questions on Child Safety"
        variant="clean-split"
        ctaLabel="Contact Academic Support"
        ctaTo="/contact"
      />
    </div>
  );
}
