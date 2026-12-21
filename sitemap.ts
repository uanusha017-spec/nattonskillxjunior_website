import { getStoreCmsSetting, getStoreDeletedIds, listStoreCollection } from './serverStore.ts';

export interface SitemapEntry {
  path: string;
  changefreq: 'daily' | 'weekly' | 'monthly' | 'yearly';
  priority: string;
  lastmod?: string;
}

export const STATIC_SITEMAP_ROUTES: SitemapEntry[] = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/courses', changefreq: 'weekly', priority: '0.95' },
  { path: '/courses/ai-explorer-creator', changefreq: 'weekly', priority: '0.9' },
  { path: '/courses/ai-for-teachers', changefreq: 'weekly', priority: '0.9' },
  { path: '/courses/proposed-class-4-7-foundation', changefreq: 'monthly', priority: '0.75' },
  { path: '/courses/proposed-class-8-10-ai-builder', changefreq: 'monthly', priority: '0.75' },
  { path: '/courses/proposed-class-11-12-ai-capstone', changefreq: 'monthly', priority: '0.75' },
  { path: '/about', changefreq: 'monthly', priority: '0.8' },
  { path: '/schools', changefreq: 'weekly', priority: '0.9' },
  { path: '/events', changefreq: 'weekly', priority: '0.85' },
  { path: '/playground', changefreq: 'weekly', priority: '0.85' },
  { path: '/admission', changefreq: 'weekly', priority: '0.9' },
  { path: '/book-demo', changefreq: 'weekly', priority: '0.9' },
  { path: '/contact', changefreq: 'monthly', priority: '0.8' },
  { path: '/resources/blogs', changefreq: 'daily', priority: '0.9' },
  { path: '/resources/projects', changefreq: 'weekly', priority: '0.75' },
  { path: '/resources/gallery', changefreq: 'weekly', priority: '0.7' },
  { path: '/resources/brochure', changefreq: 'monthly', priority: '0.75' },
  { path: '/resources/faqs', changefreq: 'weekly', priority: '0.8' },
  { path: '/verify-certificate', changefreq: 'monthly', priority: '0.65' },
  { path: '/legal/privacy', changefreq: 'yearly', priority: '0.4' },
  { path: '/legal/child-safety', changefreq: 'yearly', priority: '0.4' },
  { path: '/legal/terms', changefreq: 'yearly', priority: '0.4' },
  { path: '/legal/cookies', changefreq: 'yearly', priority: '0.4' },
];

const DEFAULT_BLOG_SLUGS = [
  'how-to-introduce-ai-safely-to-school-students',
  'ai-for-teachers-practical-nep-2020-classroom-workflows',
];

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function resolveBaseUrl(override?: string): string {
  const seoCfg = getStoreCmsSetting('seo_settings') as { canonicalBaseUrl?: string } | null;
  const candidate = (override || seoCfg?.canonicalBaseUrl || 'https://nattonskillx.com/junior').trim();
  return candidate.replace(/\/+$/, '');
}

export function generateSitemapEntries(): SitemapEntry[] {
  const seoCfg = getStoreCmsSetting('seo_settings') as {
    pages?: { routePath?: string; noIndex?: boolean }[];
  } | null;

  const noIndexRoutes = new Set(
    Array.isArray(seoCfg?.pages)
      ? seoCfg.pages.filter((p) => p.noIndex && p.routePath).map((p) => String(p.routePath))
      : [],
  );

  const byPath = new Map<string, SitemapEntry>();
  const today = new Date().toISOString().slice(0, 10);

  for (const item of STATIC_SITEMAP_ROUTES) {
    if (!noIndexRoutes.has(item.path)) {
      byPath.set(item.path, { ...item, lastmod: today });
    }
  }

  // Merge custom SEO routes configured in Admin
  if (Array.isArray(seoCfg?.pages)) {
    for (const p of seoCfg.pages) {
      if (p.routePath && !p.noIndex && !byPath.has(p.routePath)) {
        byPath.set(p.routePath, {
          path: p.routePath,
          changefreq: 'weekly',
          priority: '0.7',
          lastmod: today,
        });
      }
    }
  }

  // Merge published dynamic courses
  const deletedCourses = new Set(getStoreDeletedIds('courses'));
  for (const c of listStoreCollection('courses')) {
    if (c.published === true && !deletedCourses.has(String(c.id)) && typeof c.slug === 'string' && c.slug) {
      const p = `/courses/${c.slug}`;
      if (!noIndexRoutes.has(p)) {
        byPath.set(p, { path: p, changefreq: 'weekly', priority: '0.85', lastmod: today });
      }
    }
  }

  // Merge baseline + published dynamic WordPress blog posts
  const deletedBlogs = new Set(getStoreDeletedIds('blogs'));
  for (const slug of DEFAULT_BLOG_SLUGS) {
    const p = `/resources/blogs/${slug}`;
    if (!noIndexRoutes.has(p)) {
      byPath.set(p, { path: p, changefreq: 'weekly', priority: '0.8', lastmod: today });
    }
  }
  for (const b of listStoreCollection('blogs')) {
    if (b.status === 'published' && !deletedBlogs.has(String(b.id)) && typeof b.slug === 'string' && b.slug) {
      const p = `/resources/blogs/${b.slug}`;
      if (!noIndexRoutes.has(p)) {
        const lastmod =
          typeof b.publishedAt === 'string' && /^\d{4}-\d{2}-\d{2}/.test(b.publishedAt)
            ? b.publishedAt.slice(0, 10)
            : today;
        byPath.set(p, { path: p, changefreq: 'weekly', priority: '0.8', lastmod });
      }
    }
  }

  return Array.from(byPath.values());
}

export function generateSitemapXml(baseUrlOverride?: string): string {
  const baseUrl = resolveBaseUrl(baseUrlOverride);
  const entries = generateSitemapEntries();
  const urlsXml = entries
    .map((entry) => {
      const fullLoc = entry.path === '/' ? `${baseUrl}/` : `${baseUrl}${entry.path}`;
      return [
        '  <url>',
        `    <loc>${escapeXml(fullLoc)}</loc>`,
        entry.lastmod ? `    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '',
        `    <changefreq>${entry.changefreq}</changefreq>`,
        `    <priority>${entry.priority}</priority>`,
        '  </url>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    urlsXml,
    '</urlset>',
  ].join('\n');
}

export function generateRobotsTxt(originOverride?: string): string {
  const base = resolveBaseUrl(originOverride);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /portal/',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    `# AI & LLM Directory: ${base}/llms.txt`,
  ].join('\n');
}

export function generateLlmsTxt(originOverride?: string): string {
  const base = resolveBaseUrl(originOverride);
  const dynamicCourses = listStoreCollection('courses').filter((c) => c.published === true);
  const dynamicBlogs = listStoreCollection('blogs').filter((b) => b.status === 'published');

  const lines: string[] = [
    '# NATTON SkillX Junior',
    '',
    '> Hands-on Artificial Intelligence, coding, creative tech, and future-ready skills education for Class 4 to Class 12 students and school educators by Natton Technologies Private Limited.',
    '',
    '## Core Information',
    '- Website: https://nattonskillx.com/junior',
    '- Phone: +91 7795512226',
    '- Email: juniornattonskillx@gmail.com',
    '- Learning Centers: Pride Icon Complex, Gokul Road, Hubballi (Karnataka 580030) & MTS Colony, T. Dasarahalli, Bengaluru (Karnataka 560057)',
    '- Delivery Modes: Weekday Online (Mon–Fri, 6:00 PM – 7:00 PM IST, ₹1,999) & Weekend Offline (Sat–Sun, 6:00 PM – 8:00 PM IST, ₹999)',
    '- Social Media: https://www.instagram.com/nattonskillxjunior/ | https://www.facebook.com/nattonskillxjunior',
    '',
    '## Main Pages',
    `- [Home](${base}/): Program overview, learning modes, and inquiry agent`,
    `- [All Courses & Tracks](${base}/courses): Unified AI Explorer & Creator (Class 4–12) and AI for Teachers`,
    `- [AI Explorer & Creator](${base}/courses/ai-explorer-creator): Progressive K-12 AI, Scratch, Python, Web & ML track`,
    `- [AI for Teachers](${base}/courses/ai-for-teachers): Practical NEP 2020 AI classroom workflow training for educators`,
    `- [Schools & Workshops](${base}/schools): Free School AI Awareness Seminars & full-year campus partnerships`,
    `- [Interactive Playground](${base}/playground): Browser-based visual block coding, prompt studio, Python & educator labs`,
    `- [Book Free Demo](${base}/book-demo): Live 30-minute consultation & trial class scheduling`,
    `- [Online Admission](${base}/admission): Class 4–12 registration with mandatory guardian consent`,
    `- [Contact Us](${base}/contact): Counsellor support for parents, students, and educators`,
    `- [Blogs & Parent Guides](${base}/resources/blogs): Editorial articles on child-safe AI and NEP 2020 classrooms`,
    '',
  ];

  if (dynamicCourses.length > 0) {
    lines.push('## Published Catalog Courses');
    for (const c of dynamicCourses) {
      lines.push(`- [${String(c.title)}](${base}/courses/${String(c.slug)}): ${String(c.summary || c.targetClass || '')}`);
    }
    lines.push('');
  }

  lines.push('## Featured Articles & Guides');
  lines.push(
    `- [How to Introduce AI Safely to School Students](${base}/resources/blogs/how-to-introduce-ai-safely-to-school-students): Parent & student safety checklist`,
  );
  lines.push(
    `- [AI for Teachers & NEP 2020 Classroom Workflows](${base}/resources/blogs/ai-for-teachers-practical-nep-2020-classroom-workflows): Practical educator guide`,
  );
  for (const b of dynamicBlogs) {
    if (!DEFAULT_BLOG_SLUGS.includes(String(b.slug))) {
      lines.push(`- [${String(b.title)}](${base}/resources/blogs/${String(b.slug)}): ${String(b.excerpt || '')}`);
    }
  }
  lines.push('');

  lines.push('## Policies & Legal');
  lines.push(`- [Privacy Policy](${base}/legal/privacy)`);
  lines.push(`- [Child Safety & Guardian Consent](${base}/legal/child-safety)`);
  lines.push(`- [Terms of Use](${base}/legal/terms)`);
  lines.push(`- [Cookie Policy](${base}/legal/cookies)`);

  return lines.join('\n');
}
