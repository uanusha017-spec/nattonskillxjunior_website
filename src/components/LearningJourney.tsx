import { useState } from 'react';
import { Bot, Compass, Cpu, Hammer, Sparkles, Trophy } from 'lucide-react';

const STAGES = [
  {
    key: 'discover',
    label: 'Discover',
    title: 'Discover How Smart Tech Works',
    desc: 'Students explore AI in everyday life through interactive visual stories, safe demos, and curiosity-driven questions.',
    color: '#35C5E6',
    Icon: Compass,
  },
  {
    key: 'learn',
    label: 'Learn',
    title: 'Learn Core Logic & Concepts',
    desc: 'Mentors break down visual programming, Python, prompt writing, and smart automation concepts in plain, age-friendly language.',
    color: '#086A9D',
    Icon: Sparkles,
  },
  {
    key: 'practice',
    label: 'Practice',
    title: 'Practice in Guided Sandboxes',
    desc: 'Learners test code, logic puzzles, and virtual robot paths in safe interactive challenges with instant feedback.',
    color: '#A4CF39',
    Icon: Cpu,
  },
  {
    key: 'create',
    label: 'Create',
    title: 'Create Original AI Projects',
    desc: 'Every student builds practical mini-projects—from interactive games and websites to smart study tools.',
    color: '#F47B20',
    Icon: Hammer,
  },
  {
    key: 'showcase',
    label: 'Showcase',
    title: 'Showcase with Confidence',
    desc: 'Students present their creations to mentors, peers, and parents to build communication and portfolio readiness.',
    color: '#F5CB36',
    Icon: Bot,
  },
  {
    key: 'celebrate',
    label: 'Celebrate',
    title: 'Celebrate Growth & Milestones',
    desc: 'Approved milestones, learning stars, and completion certificates recognize consistent effort and creativity.',
    color: '#F15B40',
    Icon: Trophy,
  },
];

export function LearningJourney() {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = STAGES[activeIdx];
  const progressPercent = (activeIdx / (STAGES.length - 1)) * 100;

  return (
    <section className="py-14 sm:py-20 bg-white border-y border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
            Interactive Learning Journey
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold text-[#101641] mb-3">
            From Curious Explorer to Confident Creator
          </h2>
          <p className="text-slate-600">
            Select any milestone below to watch our junior robot mascot guide learners step by step.
          </p>
        </div>

        {/* Animated Track with Moving Mascot */}
        <div className="relative mb-10 pt-8 pb-4">
          <div className="hidden md:block absolute top-14 left-8 right-8 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#35C5E6] via-[#F47B20] to-[#F15B40] transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          <div
            className="hidden md:flex items-center justify-center w-11 h-11 rounded-2xl bg-[#101641] text-[#35C5E6] shadow-lg absolute top-2 transition-all duration-500 -translate-x-1/2 z-20"
            style={{ left: `calc(${activeIdx * 20}% * 0.88 + 6%)` }}
            aria-hidden="true"
          >
            <Bot className="w-6 h-6" />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 relative z-10 mt-6">
            {STAGES.map((stage, idx) => {
              const Icon = stage.Icon;
              const isActive = idx === activeIdx;
              return (
                <button
                  key={stage.key}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#101641] text-white border-[#101641] shadow-md -translate-y-0.5'
                      : 'bg-[#F8FAFF] text-[#101641] border-slate-200 hover:border-[#35C5E6]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <Icon className="w-5 h-5" style={{ color: isActive ? stage.color : '#086A9D' }} />
                    <span className="text-xs font-mono-data opacity-75">0{idx + 1}</span>
                  </div>
                  <div className="font-display font-semibold text-base whitespace-nowrap">{stage.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Stage Detail */}
        <div className="rounded-3xl bg-[#F8FAFF] border border-slate-200 p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-semibold text-[#086A9D] mb-1">
              Stage 0{activeIdx + 1} · {current.label}
            </div>
            <h3 className="text-2xl font-bold text-[#101641] mb-2">{current.title}</h3>
            <p className="text-slate-600 leading-relaxed">{current.desc}</p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveIdx((prev) => (prev - 1 + STAGES.length) % STAGES.length)}
              className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-[#101641] hover:bg-white transition-colors"
            >
              Previous
            </button>
            <button
              type="button"
              onClick={() => setActiveIdx((prev) => (prev + 1) % STAGES.length)}
              className="px-4 py-2 rounded-xl bg-[#086A9D] text-white text-sm font-medium hover:bg-[#101641] transition-colors"
            >
              Next Stage
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
