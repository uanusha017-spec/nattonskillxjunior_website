import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { SEED_FAQS } from '../data/seedCatalog.ts';
import { fetchFaqs } from '../services/firestoreService.ts';
import type { FaqItem } from '../types/platform.ts';

export type FaqVisualVariant =
  | 'clean-split'
  | 'dark-blueprint'
  | 'warm-accordion'
  | 'two-column-grid'
  | 'compact-cards';

interface PageFaqSectionProps {
  categories: string[];
  eyebrow: string;
  heading: string;
  description?: string;
  variant: FaqVisualVariant;
  ctaLabel?: string;
  ctaTo?: string;
}

export function PageFaqSection({
  categories,
  eyebrow,
  heading,
  description,
  variant,
  ctaLabel = 'View All Help Topics',
  ctaTo = '/resources/faqs',
}: PageFaqSectionProps) {
  const [allFaqs, setAllFaqs] = useState<FaqItem[]>(SEED_FAQS);
  const [openId, setOpenId] = useState<string>('');

  useEffect(() => {
    void fetchFaqs().then((loaded) => {
      if (loaded.length > 0) {
        setAllFaqs(loaded);
      }
    });
  }, []);

  const scopedFromLive = allFaqs.filter((f) => categories.includes(f.category));
  const fallbackScoped = SEED_FAQS.filter((f) => categories.includes(f.category));
  const items = (scopedFromLive.length > 0 ? scopedFromLive : fallbackScoped).sort(
    (a, b) => a.orderIndex - b.orderIndex,
  );

  const activeOpenId = openId || items[0]?.id || '';

  if (items.length === 0) return null;

  if (variant === 'dark-blueprint') {
    return (
      <section className="py-16 bg-[#101641] text-white border-t border-white/10">
        <div className="max-w-6xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#35C5E6] uppercase mb-2">
                {eyebrow}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-balance">{heading}</h2>
              {description && <p className="text-sm text-slate-300 mt-2">{description}</p>}
            </div>
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#35C5E6] hover:text-white transition-colors whitespace-nowrap shrink-0"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="divide-y divide-white/10 border-y border-white/15">
            {items.map((faq, idx) => {
              const isOpen = activeOpenId === faq.id;
              return (
                <div key={faq.id} className="py-5">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? '' : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-start justify-between gap-4 text-left"
                  >
                    <div className="flex items-start gap-4">
                      <span className="font-mono text-xs text-[#35C5E6] pt-1 tabular-nums">
                        {String(idx + 1).padStart(2, '0')}.
                      </span>
                      <span className="font-semibold text-base text-white">{faq.question}</span>
                    </div>
                    <ChevronDown
                      className={`w-5 h-5 text-[#35C5E6] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="mt-3 pl-9 pr-6 text-sm text-slate-300 leading-relaxed max-w-3xl">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'clean-split') {
    return (
      <section className="py-16 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 lg:sticky lg:top-28">
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
              {eyebrow}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#101641] mb-3 text-balance">
              {heading}
            </h2>
            {description && (
              <p className="text-sm text-slate-600 leading-relaxed mb-6">{description}</p>
            )}
            <Link
              to={ctaTo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F8FAFF] border border-slate-300 text-[#101641] text-sm font-semibold hover:border-[#086A9D] transition-colors"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="lg:col-span-7 divide-y divide-slate-200 border-y border-slate-200">
            {items.map((faq) => {
              const isOpen = activeOpenId === faq.id;
              return (
                <div key={faq.id} className="py-4">
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? '' : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 text-left py-1"
                  >
                    <span className="font-semibold text-[#101641] text-base">{faq.question}</span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#086A9D] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="pt-2 pb-1 text-sm text-slate-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'warm-accordion') {
    return (
      <section className="py-16 bg-[#FFFBF2] border-t border-amber-200/60">
        <div className="max-w-4xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#F47B20] uppercase mb-1.5">
                {eyebrow}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#101641]">{heading}</h2>
            </div>
            <Link
              to={ctaTo}
              className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="space-y-3">
            {items.map((faq) => {
              const isOpen = activeOpenId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-white rounded-2xl border border-amber-200/80 overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenId(isOpen ? '' : faq.id)}
                    aria-expanded={isOpen}
                    className="w-full px-6 py-4 flex items-center justify-between gap-4 text-left"
                  >
                    <span className="font-semibold text-[#101641] text-sm sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-5 h-5 text-[#F47B20] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-6 pb-5 pt-1 text-sm text-slate-600 leading-relaxed border-t border-amber-100">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    );
  }

  if (variant === 'two-column-grid') {
    return (
      <section className="py-16 bg-[#F8FAFF] border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
                {eyebrow}
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#101641] text-balance">
                {heading}
              </h2>
              {description && <p className="text-sm text-slate-600 mt-2">{description}</p>}
            </div>
            <Link
              to={ctaTo}
              className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>{ctaLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((faq) => (
              <div
                key={faq.id}
                className="bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-medium text-[#086A9D] mb-2">{faq.category}</div>
                  <h3 className="text-base font-bold text-[#101641] mb-2.5">{faq.question}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  // compact-cards
  return (
    <section className="py-14 bg-white border-t border-slate-200/80">
      <div className="max-w-6xl mx-auto px-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7">
          <div>
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-1">
              {eyebrow}
            </p>
            <h2 className="text-2xl font-bold text-[#101641]">{heading}</h2>
          </div>
          <Link
            to={ctaTo}
            className="text-xs font-semibold text-[#086A9D] hover:underline whitespace-nowrap shrink-0"
          >
            {ctaLabel} →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {items.map((faq) => (
            <div key={faq.id} className="rounded-2xl bg-[#F8FAFF] border border-slate-200 p-5">
              <h3 className="font-bold text-[#101641] text-sm mb-2">{faq.question}</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
