import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, Download, Laptop, ShieldAlert } from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { PAGE_HERO_SLIDES } from '../data/seedCatalog.ts';
import {
  downloadBrochurePdf,
  fetchBatches,
  fetchCourseBySlugOrId,
  fetchPublishedCourses,
} from '../services/firestoreService.ts';
import type { Batch, Course } from '../types/platform.ts';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [allCourses, setAllCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    Promise.all([fetchCourseBySlugOrId(slug), fetchBatches(), fetchPublishedCourses()])
      .then(([c, b, all]) => {
        setCourse(c);
        setBatches(b.filter((batch) => batch.courseId === c?.id || batch.courseTitle === c?.title));
        setAllCourses(all);
        if (c) {
          document.title = `${c.title} | NATTON SkillX Junior`;
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return <div className="max-w-5xl mx-auto px-6 py-20 text-slate-500">Loading course details...</div>;
  }

  if (!course) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-20 text-center">
        <h1 className="text-3xl font-bold text-[#101641] mb-4">Course Not Found</h1>
        <Link to="/courses" className="px-5 py-3 rounded-xl bg-[#086A9D] text-white text-sm font-semibold">
          Browse All Courses
        </Link>
      </div>
    );
  }

  const courseHeroSlides = course.thumbnailUrl
    ? [
        {
          id: `course-thumb-${course.id}`,
          label: course.title,
          caption: `${course.program} · ${course.targetClass} · ${course.mode}`,
          imageUrl: course.thumbnailUrl,
          alt: course.title,
        },
        ...PAGE_HERO_SLIDES.courseDetailExtras.filter((s) => s.imageUrl !== course.thumbnailUrl),
      ]
    : PAGE_HERO_SLIDES.courseDetailExtras;

  const isTeachersCourse =
    course.program === 'AI for Teachers' ||
    course.slug === 'ai-for-teachers' ||
    course.id === 'course_ai_for_teachers';

  const faqCategories = isTeachersCourse
    ? ['School Workshops', 'Courses & Curriculum']
    : ['Courses & Curriculum', 'Fees & Timings'];

  return (
    <div className="bg-[#F8FAFF]">
      <PageHeroCarousel
        eyebrow={`${course.program} · ${course.targetClass} · ${course.level}`}
        title={course.title}
        subtitle={course.summary}
        slides={courseHeroSlides}
        initialSlideIndex={0}
      >
        {course.isDraftProposal && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-[#F47B20]/20 border border-[#F47B20]/40 text-xs text-[#F5CB36] mb-5 max-w-2xl">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              This curriculum structure is a draft proposal pending final Academic Admin approval. Final schedule and outcomes are confirmed upon batch activation.
            </span>
          </div>
        )}
        <div className="flex flex-wrap gap-3">
          {isTeachersCourse ? (
            <Link
              to="/contact?subject=AI+for+Teachers+Program"
              className="px-5 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors"
            >
              Contact Us
            </Link>
          ) : (
            <Link
              to={`/admission?course=${course.id}`}
              className="px-5 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors"
            >
              Enroll Now
            </Link>
          )}
          <Link
            to="/book-demo"
            className="px-5 py-3 rounded-xl bg-[#35C5E6] hover:bg-[#23b2d4] text-[#101641] text-sm font-semibold transition-colors"
          >
            Book Free Trial
          </Link>
          <Link
            to={`/playground?course=${course.id}`}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/15 border border-white/25 text-white text-sm font-semibold hover:bg-white/25 transition-colors"
          >
            <span>Try Course Lab</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={() => downloadBrochurePdf(allCourses.length ? allCourses : [course])}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-white/25 text-white text-sm font-semibold hover:bg-white/10 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download Brochure</span>
          </button>
        </div>
      </PageHeroCarousel>

      <div className="max-w-6xl mx-auto px-6 py-12">
        <nav className="text-xs text-slate-500 mb-6 flex items-center gap-2">
          <Link to="/" className="hover:text-[#086A9D]">Home</Link>
          <span>/</span>
          <Link to="/courses" className="hover:text-[#086A9D]">Courses</Link>
          <span>/</span>
          <span className="text-[#101641] font-medium">{course.title}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-8">
            <section className="bg-white rounded-3xl border border-slate-200 p-7">
              <h2 className="text-2xl font-bold text-[#101641] mb-4">Learning Objectives</h2>
              <ul className="space-y-3">
                {(course.objectives || []).map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-3 text-sm text-slate-700">
                    <CheckCircle2 className="w-5 h-5 text-[#086A9D] shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="bg-white rounded-3xl border border-slate-200 p-7">
              <h2 className="text-2xl font-bold text-[#101641] mb-5">Module-Wise Syllabus Roadmap</h2>
              <div className="space-y-4">
                {(course.syllabus || []).map((mod, idx) => (
                  <div key={idx} className="rounded-2xl bg-[#F8FAFF] border border-slate-200 p-5">
                    <div className="font-mono text-xs font-bold text-[#F47B20] mb-1 tabular-nums">
                      MODULE {String(idx + 1).padStart(2, '0')}
                    </div>
                    <h3 className="font-bold text-[#101641] mb-2">{mod.title}</h3>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-600">
                      {mod.topics.map((topic, tIdx) => (
                        <li key={tIdx}>· {topic}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white rounded-3xl border border-slate-200 p-7">
              <h2 className="text-2xl font-bold text-[#101641] mb-4">Practical Projects &amp; Certification</h2>
              <ul className="space-y-2 text-sm text-slate-700 mb-5">
                {(course.projects || []).map((p, idx) => (
                  <li key={idx}>• {p}</li>
                ))}
              </ul>
              <div className="text-sm text-slate-600 border-t border-slate-100 pt-4">
                <strong className="text-[#101641]">Certification Criteria:</strong> {course.certificationCriteria}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-[#101641] text-white rounded-3xl p-6 space-y-4">
              <div className="text-xs font-semibold text-[#35C5E6] uppercase">Program Summary</div>
              {isTeachersCourse ? (
                <>
                  <div className="text-2xl font-bold text-white">
                    Custom School &amp; Educator Track
                  </div>
                  <div className="text-xs text-slate-300">
                    Tailored institutional workshops &amp; faculty batches
                  </div>
                  <Link
                    to="/contact?subject=AI+for+Teachers+Program"
                    className="inline-flex items-center justify-center w-full py-3 px-4 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors"
                  >
                    Contact Us for Schedule
                  </Link>
                </>
              ) : (
                <>
                  <div className="text-3xl font-bold tabular-nums">
                    ₹{course.feeAmount.toLocaleString('en-IN')}
                  </div>
                  <div className="text-xs text-slate-300">{course.billingPeriod}</div>
                </>
              )}
              <div className="border-t border-white/15 pt-4 space-y-3 text-sm text-slate-200">
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-[#35C5E6]" />
                  <span>Duration: {course.duration}</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Laptop className="w-4 h-4 text-[#35C5E6] shrink-0 mt-0.5" />
                  <span>Devices: {course.devices}</span>
                </div>
                <div>
                  <span className="font-semibold text-white">Eligibility:</span> {course.targetClass}
                </div>
                <div>
                  <span className="font-semibold text-white">Learning Mode:</span> {course.mode}
                </div>
                <div>
                  <span className="font-semibold text-white">Instructor:</span> {course.instructorName || 'NATTON SkillX Junior Faculty'}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 p-6">
              <h3 className="font-bold text-[#101641] mb-3">Available Batches</h3>
              {batches.length === 0 ? (
                <p className="text-sm text-slate-600">
                  Weekday Online (Mon–Fri, 6–7 PM) and Weekend Offline (Sat–Sun, 6–8 PM) schedules available upon admission.
                </p>
              ) : (
                <div className="space-y-3">
                  {batches.map((b) => (
                    <div key={b.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs">
                      <div className="font-bold text-[#101641] mb-1">{b.name}</div>
                      <div className="text-slate-600">{b.scheduleDays} · {b.scheduleTime}</div>
                      <div className="text-slate-500 mt-1">{b.mode} · {b.status}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      <PageFaqSection
        categories={faqCategories}
        eyebrow="Track Questions"
        heading={`FAQs for ${course.title}`}
        description="Clarity on syllabus depth, class timings, fees, and mode flexibility."
        variant="clean-split"
        ctaLabel="Open Playground Lab"
        ctaTo={`/playground?course=${course.id}`}
      />
    </div>
  );
}
