import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { DEFAULT_SEO_SETTINGS } from '../data/seedCatalog.ts';
import { fetchBlogs, fetchCmsSetting, fetchCourseBySlugOrId } from '../services/firestoreService.ts';
import type { SeoSettingsConfig } from '../types/platform.ts';

function setMetaByName(name: string, content: string) {
  if (!name) return;
  let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('name', name);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setMetaByProperty(property: string, content: string) {
  if (!property) return;
  let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
  if (!content) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute('property', property);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let el = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!href) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setJsonLdScript(id: string, data: Record<string, unknown> | null) {
  let el = document.getElementById(id) as HTMLScriptElement | null;
  if (!data) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    el = document.createElement('script');
    el.id = id;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

function toAbsoluteUrl(urlOrPath: string, origin: string): string {
  const val = (urlOrPath || '').trim();
  if (!val) return '';
  if (val.startsWith('https://') || val.startsWith('http://')) return val;
  if (val.startsWith('/')) return `${origin}${val}`;
  return `${origin}/${val}`;
}

export function SeoHeadManager() {
  const location = useLocation();
  const [seoConfig, setSeoConfig] = useState<SeoSettingsConfig>(DEFAULT_SEO_SETTINGS);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      void fetchCmsSetting<SeoSettingsConfig>('seo_settings', DEFAULT_SEO_SETTINGS).then((cfg) => {
        if (active && cfg) {
          setSeoConfig({
            ...DEFAULT_SEO_SETTINGS,
            ...cfg,
            pages: Array.isArray(cfg.pages) && cfg.pages.length ? cfg.pages : DEFAULT_SEO_SETTINGS.pages,
          });
        }
      });
    };

    refresh();

    const onSeoUpdated = (ev: Event) => {
      const custom = ev as CustomEvent<SeoSettingsConfig>;
      if (custom.detail && active) {
        setSeoConfig({
          ...DEFAULT_SEO_SETTINGS,
          ...custom.detail,
          pages: custom.detail.pages?.length ? custom.detail.pages : DEFAULT_SEO_SETTINGS.pages,
        });
      } else {
        refresh();
      }
    };

    window.addEventListener('nsxj-seo-updated', onSeoUpdated);
    return () => {
      active = false;
      window.removeEventListener('nsxj-seo-updated', onSeoUpdated);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const applyHeadMetadata = async () => {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://nattonskillx.com';
      const pathname = location.pathname || '/';
      const baseCanonical = (seoConfig.canonicalBaseUrl || `${origin}/junior`).replace(/\/+$/, '');
      const canonicalUrl = pathname === '/' ? `${baseCanonical}/` : `${baseCanonical}${pathname}`;

      const pageRule = seoConfig.pages?.find((p) => p.routePath === pathname);

      let title = pageRule?.title || seoConfig.defaultTitle;
      let description = pageRule?.description || seoConfig.defaultDescription;
      let keywords = pageRule?.keywords || seoConfig.defaultKeywords;
      let ogImage = toAbsoluteUrl(pageRule?.ogImageUrl || seoConfig.defaultOgImageUrl, origin);
      let ogType = 'website';
      let noIndex = Boolean(pageRule?.noIndex) || !seoConfig.robotsIndex;
      let pageSchema: Record<string, unknown> | null = null;

      if (pathname.startsWith('/admin') || pathname.startsWith('/portal')) {
        noIndex = true;
        title = `${pathname.startsWith('/admin') ? 'Admin Console' : 'Learning Portal'} | ${seoConfig.siteName}`;
      } else if (pathname.startsWith('/resources/blogs/')) {
        const slug = decodeURIComponent(pathname.replace('/resources/blogs/', '').replace(/\/+$/, ''));
        if (slug) {
          const blogs = await fetchBlogs(false);
          if (cancelled) return;
          const post = blogs.find((b) => b.slug === slug || b.id === slug);
          if (post) {
            title = post.seoTitle?.trim() || `${post.title} | ${seoConfig.siteName}`;
            description = post.metaDescription?.trim() || post.excerpt || description;
            keywords = [post.focusKeyword, ...(post.tags || []), post.category]
              .filter(Boolean)
              .join(', ') || keywords;
            if (post.featuredImageUrl) {
              ogImage = toAbsoluteUrl(post.featuredImageUrl, origin);
            }
            ogType = 'article';
            if (seoConfig.schemaOrgEnabled) {
              pageSchema = {
                '@context': 'https://schema.org',
                '@type': 'Article',
                headline: post.title,
                description,
                image: ogImage ? [ogImage] : undefined,
                datePublished: post.publishedAt || undefined,
                author: {
                  '@type': 'Person',
                  name: post.authorName || seoConfig.siteName,
                },
                publisher: {
                  '@type': 'EducationalOrganization',
                  name: seoConfig.schemaOrgName || seoConfig.siteName,
                },
                mainEntityOfPage: canonicalUrl,
              };
            }
          }
        }
      } else if (pathname.startsWith('/courses/')) {
        const slug = decodeURIComponent(pathname.replace('/courses/', '').replace(/\/+$/, ''));
        if (slug) {
          const course = await fetchCourseBySlugOrId(slug);
          if (cancelled) return;
          if (course) {
            title = `${course.title} (${course.targetClass}) | ${seoConfig.siteName}`;
            description = course.summary || description;
            keywords = `${course.title}, ${course.program}, ${course.category}, ${course.targetClass}, ${seoConfig.defaultKeywords}`;
            if (seoConfig.schemaOrgEnabled) {
              pageSchema = {
                '@context': 'https://schema.org',
                '@type': 'Course',
                name: course.title,
                description: course.summary,
                provider: {
                  '@type': 'EducationalOrganization',
                  name: seoConfig.schemaOrgName || seoConfig.siteName,
                },
              };
            }
          }
        }
      }

      if (cancelled) return;

      document.title = title;
      setMetaByName('description', description);
      setMetaByName('keywords', keywords);
      setMetaByName('robots', noIndex ? 'noindex, nofollow' : 'index, follow');
      setMetaByName('google-site-verification', seoConfig.googleSiteVerification || '');

      setMetaByProperty('og:site_name', seoConfig.siteName || 'NATTON SkillX Junior');
      setMetaByProperty('og:type', ogType);
      setMetaByProperty('og:title', title);
      setMetaByProperty('og:description', description);
      setMetaByProperty('og:url', canonicalUrl);
      if (ogImage) {
        setMetaByProperty('og:image', ogImage);
      }

      setMetaByName('twitter:card', seoConfig.twitterCard || 'summary_large_image');
      if (seoConfig.twitterHandle) {
        setMetaByName('twitter:site', seoConfig.twitterHandle);
      }
      setMetaByName('twitter:title', title);
      setMetaByName('twitter:description', description);
      if (ogImage) {
        setMetaByName('twitter:image', ogImage);
      }

      setCanonicalLink(canonicalUrl);

      if (seoConfig.schemaOrgEnabled) {
        setJsonLdScript('nsxj-base-schema', {
          '@context': 'https://schema.org',
          '@type': 'EducationalOrganization',
          name: seoConfig.schemaOrgName || seoConfig.siteName,
          url: seoConfig.canonicalBaseUrl || origin,
          description: seoConfig.schemaOrgDescription || seoConfig.defaultDescription,
          telephone: seoConfig.schemaOrgPhone,
          email: seoConfig.schemaOrgEmail,
          areaServed: ['Hubballi', 'Bengaluru', 'India'],
        });
      } else {
        setJsonLdScript('nsxj-base-schema', null);
      }

      setJsonLdScript('nsxj-page-schema', pageSchema);
    };

    void applyHeadMetadata();

    return () => {
      cancelled = true;
    };
  }, [location.pathname, seoConfig]);

  return null;
}
