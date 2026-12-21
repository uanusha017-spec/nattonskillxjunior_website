import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { PAGE_HERO_SLIDES, SEED_COURSES } from '../data/seedCatalog.ts';
import { apiFetch, fetchPublishedCourses } from '../services/firestoreService.ts';
import type { Course } from '../types/platform.ts';

export function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>(SEED_COURSES);
  const [classFilter, setClassFilter] = useState('All');
  const [levelFilter, setLevelFilter] = useState('All');
  const [modeFilter, setModeFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // AI Course Recommendation state
  const [recClass, setRecClass] = useState('Class 6');
  const [recInterests, setRecInterests] = useState('Games, AI stories, and building a mini robot');
  const [recExp, setRecExp] = useState('Beginner');
  const [recGoals, setRecGoals] = useState('Build confidence and practical coding skills');
  const [recLoading, setRecLoading] = useState(false);
  const [recResult, setRecResult] = useState<{ recommendedSlugs?: string[]; reasoning?: string; suggestedNextStep?: string } | null>(null);
  const [recError, setRecError] = useState('');

  useEffect(() => {
    void fetchPublishedCourses().then(setCourses);
  }, []);

  const categories = ['All', ...Array.from(new Set(courses.map((c) => c.category)))];

  const filtered = courses.filter((c) => {
    if (classFilter !== 'All') {
      const isUnifiedStudentTrack = c.targetClass === 'Class 4–12' && ['4–7', '8–10', '11–12', '8–12', '4–12'].includes(classFilter);
      if (!isUnifiedStudentTrack && !c.targetClass.includes(classFilter)) return false;
    }
    if (levelFilter !== 'All' && c.level !== levelFilter) return false;
    if (modeFilter !== 'All' && !c.mode.includes(modeFilter)) return false;
    if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
    return true;
  });

  const handleRecommend = async (e: React.FormEvent) => {
    e.preventDefault();
    setRecLoading(true);
    setRecError('');
    try {
      const res = await apiFetch<{ recommendedSlugs?: string[]; reasoning?: string; suggestedNextStep?: string }>(
        '/api/ai/recommend',
        {
          method: 'POST',
          body: JSON.stringify({
            studentClass: recClass,
            interests: recInterests,
            experience: recExp,
            goals: recGoals,
            catalog: courses.map((c) => ({
              slug: c.slug,
              title: c.title,
              targetClass: c.targetClass,
              level: c.level,
              summary: c.summary,
              isDraftProposal: c.isDraftProposal,
            })),
          }),
        },
      );
      setRecResult(res);
    } catch (err) {
      setRecError(err instanceof Error ? err.message : 'Unable to generate recommendation.');
    } finally {
      setRecLoading(false);
    }
  };

  return (
    <div>
      <PageHeroCarousel
        eyebrow="Course Catalog"
        title="NATTON SkillX Junior Courses & Proposed Tracks"
        subtitle="Explore our unified AI Explorer & Creator program for Classes 4–12 and AI for Teachers alongside draft curriculum proposals."
        slides={PAGE_HERO_SLIDES.courses}
        initialSlideIndex={0}
      />
      <div className="max-w-7xl mx-auto px-6 py-14">

      {/* AI Course Recommender */}
      <div className="rounded-3xl bg-[#101641] text-white p-6 sm:p-8 mb-12">
        <div className="flex items-center gap-2 text-[#35C5E6] text-xs font-semibold uppercase tracking-wider mb-2">
          <Sparkles className="w-4 h-4" />
          <span>AI Course Recommendation</span>
        </div>
        <h2 className="text-2xl font-bold mb-4">Not sure which track fits best?</h2>
        <form onSubmit={handleRecommend} className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
          <div>
            <label className="block text-xs text-slate-300 mb-1">Student Class / Role</label>
            <select
              value={recClass}
              onChange={(e) => setRecClass(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm"
            >
              <option className="text-slate-900" value="Class 4–5">Class 4–5</option>
              <option className="text-slate-900" value="Class 6–7">Class 6–7</option>
              <option className="text-slate-900" value="Class 8–10">Class 8–10</option>
              <option className="text-slate-900" value="Class 11–12">Class 11–12</option>
              <option className="text-slate-900" value="School Teacher">School Teacher</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Experience</label>
            <select
              value={recExp}
              onChange={(e) => setRecExp(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm"
            >
              <option className="text-slate-900" value="Beginner">Beginner (No coding yet)</option>
              <option className="text-slate-900" value="Intermediate">Intermediate (Some Scratch/Python)</option>
              <option className="text-slate-900" value="Advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-slate-300 mb-1">Interests</label>
            <input
              type="text"
              value={recInterests}
              onChange={(e) => setRecInterests(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm"
            />
          </div>
          <div className="flex items-end">
            <button
              type="submit"
              disabled={recLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {recLoading ? 'Analyzing...' : 'Get AI Recommendation'}
            </button>
          </div>
        </form>
        {recError && <p className="text-sm text-[#F5CB36] mt-2">{recError}</p>}
        {recResult && (
          <div className="mt-4 p-4 rounded-2xl bg-white/10 border border-white/15 text-sm">
            <p className="text-white mb-2">{recResult.reasoning}</p>
            {recResult.recommendedSlugs && recResult.recommendedSlugs.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {recResult.recommendedSlugs.map((slug) => (
                  <Link
                    key={slug}
                    to={`/courses/${slug}`}
                    className="px-3 py-1.5 rounded-lg bg-[#35C5E6] text-[#101641] font-semibold text-xs"
                  >
                    View {slug}
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 mb-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Student Class</label>
          <select
            value={classFilter}
            onChange={(e) => setClassFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="All">All Classes &amp; Educators</option>
            <option value="4–12">Class 4–12 (Combined)</option>
            <option value="4–7">Class 4–7</option>
            <option value="8–10">Class 8–10</option>
            <option value="11–12">Class 11–12</option>
            <option value="8–12">Class 8–12</option>
            <option value="Educators">Educators</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            {categories.map((cat) => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Level</label>
          <select
            value={levelFilter}
            onChange={(e) => setLevelFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="All">All Levels</option>
            <option value="Beginner">Beginner</option>
            <option value="Intermediate">Intermediate</option>
            <option value="Advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-500 mb-1">Mode</label>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
          >
            <option value="All">Online & Offline</option>
            <option value="Online">Online</option>
            <option value="Offline">Offline</option>
          </select>
        </div>
      </div>

      {/* Track Comparison Spotlight */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-10">
        <div className="rounded-2xl bg-[#FFFBF2] border border-amber-200/80 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-[#F47B20] uppercase tracking-wider mb-1">Unified Student Progression · Class 4–12</div>
            <h3 className="text-lg font-bold text-[#101641] mb-1">AI Explorer &amp; Creator Track</h3>
            <p className="text-sm text-slate-600">
              Combines visual Scratch logic &amp; AI storytelling (Classes 4–7) with Python, Generative AI, and capstone apps (Classes 8–12).
            </p>
          </div>
          <Link to="/playground?course=course_ai_explorer_creator" className="text-xs font-semibold text-[#086A9D] hover:text-[#101641] inline-flex items-center gap-1">
            <span>Try Interactive Playground Labs</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="rounded-2xl bg-[#F8FAFF] border border-slate-200 p-6 flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-[#086A9D] uppercase tracking-wider mb-1">Faculty &amp; School Mentors · NEP 2020</div>
            <h3 className="text-lg font-bold text-[#101641] mb-1">AI for Teachers Track</h3>
            <p className="text-sm text-slate-600">
              Practical classroom workflows for lesson planning, differentiated worksheets, rubric checks, and ethical student AI guidelines.
            </p>
          </div>
          <Link to="/playground?course=course_ai_teachers" className="text-xs font-semibold text-[#086A9D] hover:text-[#101641] inline-flex items-center gap-1">
            <span>Try Educator Lesson Studio</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Course Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
          No courses match those filters. Reset filters to view all programs.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filtered.map((course) => {
            const isTeachersCourse =
              course.program === 'AI for Teachers' ||
              course.slug === 'ai-for-teachers' ||
              course.id === 'course_ai_for_teachers';
            return (
              <div key={course.id} className="bg-white rounded-3xl border border-slate-200 overflow-hidden flex flex-col justify-between">
                <div>
                  {course.thumbnailUrl && (
                    <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-6">
                    <div className="text-xs text-slate-500 mb-2">
                      {course.targetClass} · {course.level} · {course.mode}
                    </div>
                    <h3 className="text-xl font-bold text-[#101641] mb-2">{course.title}</h3>
                    {course.isDraftProposal && (
                      <p className="text-xs font-semibold text-[#F47B20] mb-2">
                        Draft Curriculum Proposal (Pending Final Admin Approval)
                      </p>
                    )}
                    <p className="text-sm text-slate-600 leading-relaxed mb-4">{course.summary}</p>
                  </div>
                </div>
                <div className="px-6 pb-6 pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  {isTeachersCourse ? (
                    <>
                      <div>
                        <div className="text-sm font-bold text-[#101641]">
                          Faculty &amp; School Track
                        </div>
                        <div className="text-[11px] text-slate-500">Custom institutional inquiry</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Link
                          to={`/courses/${course.slug}`}
                          className="px-3 py-2.5 rounded-xl border border-slate-200 text-[#101641] hover:border-[#086A9D] text-xs font-semibold transition-colors whitespace-nowrap"
                        >
                          Syllabus
                        </Link>
                        <Link
                          to="/contact?subject=AI+for+Teachers+Program"
                          className="px-4 py-2.5 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                        >
                          Contact Us
                        </Link>
                      </div>
                    </>
                  ) : (
                    <>
                      <div>
                        <div className="text-lg font-bold text-[#101641] tabular-nums">
                          ₹{course.feeAmount.toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-slate-500">{course.billingPeriod}</div>
                      </div>
                      <Link
                        to={`/courses/${course.slug}`}
                        className="px-4 py-2.5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                      >
                        Course Details
                      </Link>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
      </div>

      <PageFaqSection
        categories={['Courses & Curriculum', 'Course Eligibility']}
        eyebrow="Curriculum & Eligibility"
        heading="Questions About Course Tracks & Proposed Syllabi"
        description="Understand how the unified Class 4–12 pathway works alongside draft proposals and educator tracks."
        variant="two-column-grid"
        ctaLabel="Apply for Admission"
        ctaTo="/admission"
      />
    </div>
  );
}
