import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_CAROUSEL_SLIDES } from '../data/seedCatalog.ts';

export function HeroUniverse3D() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const slideCount = HERO_CAROUSEL_SLIDES.length;
  const activeSlide = HERO_CAROUSEL_SLIDES[activeIndex] || HERO_CAROUSEL_SLIDES[0];

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    if (isPaused || reducedMotion || slideCount <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
    }, 5200);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion, slideCount]);

  const goPrev = () => {
    setActiveIndex((prev) => (prev - 1 + slideCount) % slideCount);
  };

  const goNext = () => {
    setActiveIndex((prev) => (prev + 1) % slideCount);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  return (
    <section
      aria-label="NATTON SkillX Junior Hero Showcase"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      className="relative w-full min-h-[76vh] sm:min-h-[84vh] lg:min-h-[90vh] bg-gradient-to-br from-[#0B1033] via-[#101641] to-[#08446E] overflow-hidden flex items-center"
    >
      {/* 3D Cartoon Image Carousel Layer */}
      <div className="absolute inset-0 w-full h-full">
        {HERO_CAROUSEL_SLIDES.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            <div
              key={slide.id}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 w-full h-full ${
                reducedMotion ? 'transition-none' : 'transition-all duration-700 ease-out'
              } ${isCurrent ? 'opacity-100 scale-100 z-0' : 'opacity-0 scale-[1.03] -z-10 pointer-events-none'}`}
            >
              <img
                src={slide.imageUrl}
                alt={slide.alt}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover object-center"
              />
            </div>
          );
        })}
      </div>

      {/* Contrast Scrim for Guaranteed WCAG AA Readability */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0E153D]/95 via-[#101641]/85 to-[#101641]/35 z-[1]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-36 pointer-events-none bg-gradient-to-t from-[#0E153D]/90 to-transparent z-[1]"
        aria-hidden="true"
      />

      {/* Foreground Content + Carousel Controls */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-16 lg:py-24 w-full flex flex-col justify-between gap-8 sm:gap-12">
        <div className="max-w-2xl">
          <p className="text-[11px] sm:text-sm font-semibold tracking-[0.16em] text-[#35C5E6] mb-3 sm:mb-4">
            THE FUTURE OF LEARNING STARTS HERE
          </p>
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-[1.08] tracking-tight mb-4 sm:mb-6">
            Little Minds. Big Ideas. Limitless Futures.
          </h1>
          <p className="text-sm sm:text-lg text-slate-100 leading-relaxed mb-4 sm:mb-5 max-w-xl">
            Help your child explore Artificial Intelligence, coding, smart technology and creative problem solving through exciting hands-on learning experiences.
          </p>
          <p className="text-xs sm:text-base font-semibold text-[#F5CB36] tracking-wide mb-6 sm:mb-8">
            Learn <span aria-hidden="true">·</span> Explore <span aria-hidden="true">·</span> Create <span aria-hidden="true">·</span> Innovate
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-4 mb-7 sm:mb-10">
            <Link
              to="/courses/ai-explorer-creator"
              className="px-6 py-3.5 min-h-[44px] flex items-center justify-center rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0 shadow-lg shadow-[#F47B20]/25"
            >
              Explore Courses
            </Link>
            <Link
              to="/book-demo"
              className="px-6 py-3.5 min-h-[44px] flex items-center justify-center rounded-xl bg-[#35C5E6] hover:bg-[#23b2d4] text-[#101641] font-semibold text-sm sm:text-base transition-colors whitespace-nowrap shrink-0"
            >
              Book a Free Trial Class
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 sm:gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-200 border-t border-white/15 pt-4 sm:pt-5">
            <span>Class 4 to Class 12</span>
            <span className="text-[#35C5E6]" aria-hidden="true">·</span>
            <span>Online and Offline Learning</span>
            <span className="text-[#35C5E6]" aria-hidden="true">·</span>
            <span>Hands-on AI Projects</span>
          </div>
        </div>

        {/* Bottom Carousel Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-white/15 pt-5">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-mono font-semibold text-[#35C5E6] shrink-0">
              0{activeIndex + 1} / 0{slideCount}
            </span>
            <span className="text-white/30" aria-hidden="true">|</span>
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">{activeSlide.label}</div>
              <div className="text-xs text-slate-300 truncate">{activeSlide.caption}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose hero scene">
              {HERO_CAROUSEL_SLIDES.map((slide, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-label={`Show slide ${idx + 1}: ${slide.label}`}
                    onClick={() => setActiveIndex(idx)}
                    className={`h-2 rounded-full transition-all cursor-pointer ${
                      selected ? 'w-8 bg-[#35C5E6]' : 'w-2.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 ml-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous hero slide"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next hero slide"
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
