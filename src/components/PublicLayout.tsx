import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import {
  BRAND_CONTACT,
  DEFAULT_ANNOUNCEMENT,
  OFFICIAL_LOGO_URL,
  WEBSITE_PAGE_DIRECTORY,
} from '../data/seedCatalog.ts';
import { fetchCmsSetting } from '../services/firestoreService.ts';
import { AiFaqWidget } from './AiFaqWidget.tsx';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'courses' | 'resources' | null>(null);
  const [announcement, setAnnouncement] = useState(DEFAULT_ANNOUNCEMENT);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [cookieAck, setCookieAck] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage.getItem('nsxj_cookie_ack') === '1';
    } catch {
      return false;
    }
  });
  const searchBoxRef = useRef<HTMLDivElement>(null);

  const acceptCookies = () => {
    setCookieAck(true);
    try {
      window.localStorage.setItem('nsxj_cookie_ack', '1');
    } catch {
      // ignore storage failures
    }
  };

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
    setSearchFocused(false);
  }, [location.pathname]);

  useEffect(() => {
    void fetchCmsSetting('announcement', DEFAULT_ANNOUNCEMENT).then(setAnnouncement);
  }, []);

  useEffect(() => {
    const handleClickOutside = (ev: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(ev.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [mobileOpen]);

  const filteredPages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return WEBSITE_PAGE_DIRECTORY;
    return WEBSITE_PAGE_DIRECTORY.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.group.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.path.toLowerCase().includes(q),
    );
  }, [searchQuery]);

  const goToPage = (path: string) => {
    setSearchQuery('');
    setSearchFocused(false);
    setMobileOpen(false);
    navigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFF] text-[#334155] overflow-x-hidden">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        {announcement.enabled && (
          <div className="bg-[#101641] text-white px-4 py-1.5 text-xs flex items-center justify-center gap-3 flex-wrap text-center">
            <span>{announcement.text}</span>
            <Link
              to={announcement.ctaHref || '/schools'}
              className="px-2.5 py-0.5 rounded-md bg-[#F47B20] hover:bg-[#e06a14] text-white font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              {announcement.ctaLabel || 'Book Slot'}
            </Link>
          </div>
        )}

        {/* Primary Navbar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[88px] sm:h-[100px] flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center shrink-0" aria-label="NATTON SkillX Junior Home">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="NATTON SkillX Junior"
              className="h-16 sm:h-[74px] lg:h-20 w-auto object-contain shrink-0"
              referrerPolicy="no-referrer"
            />
          </Link>

          <nav className="hidden lg:flex items-center gap-4 xl:gap-5 text-sm font-medium text-[#101641]">
            <Link to="/" className="hover:text-[#086A9D] whitespace-nowrap shrink-0">
              Home
            </Link>
            <Link to="/about" className="hover:text-[#086A9D] whitespace-nowrap shrink-0">
              About Us
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('courses')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'courses' ? null : 'courses'))}
                className="flex items-center gap-1 hover:text-[#086A9D] whitespace-nowrap shrink-0 py-2"
                aria-expanded={openMenu === 'courses'}
              >
                <span>Courses</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {openMenu === 'courses' && (
                <div className="absolute left-0 top-full w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
                  <Link to="/courses/ai-explorer-creator" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    AI Explorer &amp; Creator (Class 4–12)
                  </Link>
                  <Link to="/courses/ai-for-teachers" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    AI for Teachers
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  <Link to="/courses" className="block px-4 py-2 text-sm font-semibold text-[#086A9D] hover:bg-[#F8FAFF]">
                    All Courses &amp; Tracks
                  </Link>
                </div>
              )}
            </div>

            <Link to="/schools" className="hover:text-[#086A9D] whitespace-nowrap shrink-0">
              Schools
            </Link>
            <Link to="/events" className="hover:text-[#086A9D] whitespace-nowrap shrink-0">
              Events
            </Link>

            <div
              className="relative"
              onMouseEnter={() => setOpenMenu('resources')}
              onMouseLeave={() => setOpenMenu(null)}
            >
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'resources' ? null : 'resources'))}
                className="flex items-center gap-1 hover:text-[#086A9D] whitespace-nowrap shrink-0 py-2"
                aria-expanded={openMenu === 'resources'}
              >
                <span>Resources</span>
                <ChevronDown className="w-4 h-4" />
              </button>
              {openMenu === 'resources' && (
                <div className="absolute left-0 top-full w-56 bg-white border border-slate-200 rounded-xl shadow-xl py-2 z-50">
                  <Link to="/resources/blogs" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    Blogs
                  </Link>
                  <Link to="/resources/projects" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    Student Projects
                  </Link>
                  <Link to="/resources/gallery" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    Media Gallery
                  </Link>
                  <Link to="/resources/brochure" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    Download Brochure
                  </Link>
                  <Link to="/resources/faqs" className="block px-4 py-2 text-sm hover:bg-[#F8FAFF] hover:text-[#086A9D]">
                    FAQs
                  </Link>
                  <div className="border-t border-slate-100 my-1" />
                  <Link to="/playground" className="block px-4 py-2 text-sm font-semibold text-[#F47B20] hover:bg-[#F8FAFF]">
                    Interactive Playground
                  </Link>
                  <Link to="/teacher-login" className="block px-4 py-2 text-sm font-semibold text-[#086A9D] hover:bg-[#F8FAFF]">
                    Teacher Portal
                  </Link>
                </div>
              )}
            </div>

            <Link to="/contact" className="hover:text-[#086A9D] whitespace-nowrap shrink-0">
              Contact
            </Link>
          </nav>

          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <Link
              to="/book-demo"
              className="px-4 py-2.5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Book Free Demo
            </Link>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#101641] hover:bg-slate-100 border border-slate-200/80 shrink-0"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>
        </div>

        {/* All-Device Page Search Bar */}
        <div className="border-t border-slate-100 bg-[#F8FAFF]/90">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex items-center justify-between gap-3">
            <div ref={searchBoxRef} className="relative w-full max-w-lg">
              <Search className="w-4 h-4 text-[#086A9D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredPages.length > 0) {
                    e.preventDefault();
                    goToPage(filteredPages[0].path);
                  }
                }}
                placeholder="Search pages, courses, labs, FAQs..."
                aria-label="Search website pages"
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs sm:text-sm text-[#101641] focus:outline-none focus:border-[#086A9D]"
              />
              {searchFocused && (
                <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl max-h-80 overflow-y-auto z-50 divide-y divide-slate-100">
                  {filteredPages.length === 0 ? (
                    <div className="px-4 py-3 text-xs text-slate-500">
                      No matching pages found. Try searching &quot;AI&quot;, &quot;Teachers&quot;, &quot;Playground&quot;, or &quot;Contact&quot;.
                    </div>
                  ) : (
                    filteredPages.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => goToPage(item.path)}
                        className="w-full px-4 py-2.5 text-left hover:bg-[#F8FAFF] flex items-center justify-between gap-3 transition-colors"
                      >
                        <div>
                          <div className="text-xs sm:text-sm font-semibold text-[#101641]">{item.label}</div>
                          <div className="text-[11px] text-slate-500">{item.group}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-[#086A9D] shrink-0" />
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Right-Side Slide-In Sidebar Drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          className="fixed inset-0 bg-[#101641]/60 backdrop-blur-xs"
          onClick={() => setMobileOpen(false)}
        />
        <aside
          className={`fixed top-0 right-0 h-full w-[min(86vw,360px)] bg-white shadow-2xl border-l border-slate-200 flex flex-col transform transition-transform duration-300 ease-out ${
            mobileOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-2 bg-[#F8FAFF]">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center shrink-0"
            >
              <img
                src={OFFICIAL_LOGO_URL}
                alt="NATTON SkillX Junior"
                className="h-14 w-auto object-contain shrink-0"
                referrerPolicy="no-referrer"
              />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#101641] hover:bg-slate-200/70"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-4 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 text-[#086A9D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && filteredPages.length > 0) {
                    e.preventDefault();
                    goToPage(filteredPages[0].path);
                  }
                }}
                placeholder="Search any page..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-sm text-[#101641]"
              />
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto px-4 py-3 space-y-1">
            {filteredPages.map((page) => {
              const active = location.pathname === page.path;
              return (
                <button
                  key={page.path}
                  type="button"
                  onClick={() => goToPage(page.path)}
                  className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
                    active
                      ? 'bg-[#101641] text-white'
                      : 'text-[#101641] hover:bg-[#F8FAFF] hover:text-[#086A9D]'
                  }`}
                >
                  <span>{page.label}</span>
                  <span className={`text-[11px] ${active ? 'text-[#35C5E6]' : 'text-slate-400'}`}>
                    {page.group}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="p-4 border-t border-slate-200 bg-[#F8FAFF] space-y-2.5">
            <Link
              to="/book-demo"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center py-3 rounded-xl bg-[#086A9D] text-white text-sm font-semibold"
            >
              Book Free Demo
            </Link>
            <Link
              to="/teacher-login"
              onClick={() => setMobileOpen(false)}
              className="block w-full text-center py-2.5 rounded-xl bg-[#F47B20] text-white text-sm font-semibold"
            >
              Teacher Portal Login
            </Link>
          </div>
        </aside>
      </div>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#101641] text-slate-300 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="bg-white rounded-2xl p-3 inline-block mb-4">
              <img
                src={OFFICIAL_LOGO_URL}
                alt="NATTON SkillX Junior"
                className="h-14 sm:h-16 w-auto object-contain"
                referrerPolicy="no-referrer"
              />
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-3">
              Future-ready Artificial Intelligence, coding, smart technology, and creative learning for Class 4 to Class 12 students and educators.
            </p>
            <p className="text-xs text-slate-400 mb-4">{BRAND_CONTACT.company}</p>
            <div className="flex items-center gap-3">
              <a
                href={BRAND_CONTACT.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow NATTON SkillX Junior on Instagram"
                title="Instagram — @nattonskillxjunior"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] text-white flex items-center justify-center border border-white/15 transition-all"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={BRAND_CONTACT.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow NATTON SkillX Junior on Facebook"
                title="Facebook — NATTON SkillX Junior"
                className="w-10 h-10 rounded-xl bg-white/10 hover:bg-[#1877F2] text-white flex items-center justify-center border border-white/15 transition-all"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.76 8.43-4.92 8.43-9.94z" />
                </svg>
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-white font-semibold text-sm mb-4">Junior Programs</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/courses/ai-explorer-creator" className="hover:text-[#35C5E6]">AI Explorer &amp; Creator (Class 4–12)</Link></li>
              <li><Link to="/courses/ai-for-teachers" className="hover:text-[#35C5E6]">AI for Teachers</Link></li>
              <li><Link to="/courses" className="hover:text-[#35C5E6]">All Courses &amp; Curriculum</Link></li>
              <li><Link to="/playground" className="hover:text-[#35C5E6]">Interactive Playground</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold text-sm mb-4">Useful Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link to="/admission" className="hover:text-[#35C5E6]">Online Admission</Link></li>
              <li><Link to="/book-demo" className="hover:text-[#35C5E6]">Book Free Demo</Link></li>
              <li><Link to="/schools" className="hover:text-[#35C5E6]">School Partnerships</Link></li>
              <li><Link to="/events" className="hover:text-[#35C5E6]">Events &amp; Workshops</Link></li>
              <li><Link to="/verify-certificate" className="hover:text-[#35C5E6]">Verify Certificate</Link></li>
              <li><Link to="/teacher-login" className="hover:text-[#35C5E6]">Teacher Portal Login</Link></li>
              <li><Link to="/resources/faqs" className="hover:text-[#35C5E6]">FAQs</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-white font-semibold text-sm mb-4">Contact &amp; Centers</h3>
            <ul className="space-y-2 text-sm">
              <li>Phone: <a href="tel:+917795512226" className="text-white hover:text-[#35C5E6]">{BRAND_CONTACT.phone}</a></li>
              <li>Email: <a href={`mailto:${BRAND_CONTACT.email}`} className="text-white hover:text-[#35C5E6]">{BRAND_CONTACT.email}</a></li>
              <li className="text-xs text-slate-400 pt-1">Hubballi: Pride Icon Complex, Gokul Road, Hubballi, Karnataka 580030</li>
              <li className="text-xs text-slate-400">Bengaluru: MTS Colony, T. Dasarahalli, Bengaluru, Karnataka 560057</li>
              <li className="text-xs text-slate-400 pt-1">Support: {BRAND_CONTACT.supportHours}</li>
            </ul>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <span>© {new Date().getFullYear()} {BRAND_CONTACT.company}. NATTON SkillX Junior.</span>
            <div className="flex flex-wrap items-center justify-center sm:justify-end gap-4 sm:gap-5">
              <Link to="/legal/privacy" className="hover:text-white">Privacy Policy</Link>
              <Link to="/legal/child-safety" className="hover:text-white">Child Safety &amp; Consent</Link>
              <Link to="/legal/terms" className="hover:text-white">Terms &amp; Conditions</Link>
              <Link to="/legal/cookies" className="hover:text-white">Cookie Policy</Link>
              <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-white">Sitemap</a>
              <a href="/llms.txt" target="_blank" rel="noopener noreferrer" className="hover:text-white">llms.txt</a>
            </div>
          </div>
        </div>
      </footer>

      {!cookieAck && (
        <div className="fixed bottom-4 left-4 right-4 sm:right-auto sm:max-w-md z-40 rounded-2xl bg-[#101641] text-white border border-white/15 shadow-2xl p-4 text-xs flex flex-col gap-3">
          <p className="text-slate-200 leading-relaxed">
            We use essential session cookies for secure portal login and preferences—never behavioral ad tracking for children. Read our{' '}
            <Link to="/legal/cookies" className="underline text-[#35C5E6]">Cookie Policy</Link>,{' '}
            <Link to="/legal/privacy" className="underline text-[#35C5E6]">Privacy Policy</Link> &amp;{' '}
            <Link to="/legal/terms" className="underline text-[#35C5E6]">Terms</Link>.
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={acceptCookies}
              className="px-4 py-1.5 rounded-xl bg-[#086A9D] hover:bg-[#35C5E6] hover:text-[#101641] text-white font-semibold transition-colors"
            >
              Accept Essential Cookies
            </button>
            <Link
              to="/legal/cookies"
              className="px-3 py-1.5 rounded-xl border border-white/20 text-slate-200 hover:bg-white/10 font-semibold"
            >
              Learn More
            </Link>
          </div>
        </div>
      )}

      <AiFaqWidget />
    </div>
  );
}
