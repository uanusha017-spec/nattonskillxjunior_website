import { useEffect, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { HERO_CAROUSEL_SLIDES, type HeroCarouselSlide } from '../data/seedCatalog.ts';

interface PageHeroCarouselProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  slides?: HeroCarouselSlide[];
  initialSlideIndex?: number;
  children?: ReactNode;
}

export function PageHeroCarousel({
  eyebrow,
  title,
  subtitle,
  slides = HERO_CAROUSEL_SLIDES,
  initialSlideIndex = 0,
  children,
}: PageHeroCarouselProps) {
  const safeSlides = slides.length > 0 ? slides : HERO_CAROUSEL_SLIDES;
  const slideCount = safeSlides.length;
  const [activeIndex, setActiveIndex] = useState(
    ((initialSlideIndex % slideCount) + slideCount) % slideCount,
  );
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const activeSlide = safeSlides[activeIndex] || safeSlides[0];

  useEffect(() => {
    setActiveIndex(((initialSlideIndex % slideCount) + slideCount) % slideCount);
  }, [initialSlideIndex, slideCount]);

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
      aria-label={`${title} Hero Showcase`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      onKeyDown={handleKeyDown}
      className="relative w-full min-h-[290px] sm:min-h-[390px] lg:min-h-[430px] bg-gradient-to-br from-[#0B1033] via-[#101641] to-[#08446E] overflow-hidden flex items-center"
    >
      {/* 3D Cartoon Image Carousel Background */}
      <div className="absolute inset-0 w-full h-full">
        {safeSlides.map((slide, idx) => {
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

      {/* Measured Scrims for WCAG AA Legibility */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-r from-[#0E153D]/95 via-[#101641]/84 to-[#101641]/35 z-[1]"
        aria-hidden="true"
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28 pointer-events-none bg-gradient-to-t from-[#0E153D]/90 to-transparent z-[1]"
        aria-hidden="true"
      />

      {/* Foreground Copy + Carousel Controls */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-14 w-full flex flex-col justify-between gap-6 sm:gap-8">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#35C5E6] mb-2">
            {eyebrow}
          </p>
          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-bold text-white leading-[1.12] tracking-tight mb-3 text-balance">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-100 leading-relaxed max-w-2xl">
            {subtitle}
          </p>
          {children && <div className="mt-6">{children}</div>}
        </div>

        {/* Bottom Carousel Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/15 pt-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-mono font-semibold text-[#35C5E6] shrink-0 tabular-nums">
              0{activeIndex + 1} / 0{slideCount}
            </span>
            <span className="text-white/30" aria-hidden="true">|</span>
            <div className="min-w-0">
              <div className="text-xs sm:text-sm font-semibold text-white truncate">{activeSlide.label}</div>
              <div className="text-xs text-slate-300 truncate">{activeSlide.caption}</div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose hero scene">
              {safeSlides.map((slide, idx) => {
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
                      selected ? 'w-7 bg-[#35C5E6]' : 'w-2.5 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                );
              })}
            </div>

            <div className="flex items-center gap-2 ml-1">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous hero slide"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next hero slide"
                className="w-11 h-11 sm:w-9 sm:h-9 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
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
