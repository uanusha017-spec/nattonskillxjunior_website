import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Code2,
  Download,
  Gamepad2,
  Lightbulb,
  MapPin,
  Palette,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { HeroUniverse3D } from '../components/HeroUniverse3D.tsx';
import { LearningJourney } from '../components/LearningJourney.tsx';
import {
  DEFAULT_CURRICULUM_CATEGORIES,
  DEFAULT_PRICING_PLANS,
  GENERATED_ILLUSTRATIONS,
  SEED_BLOGS,
  SEED_COURSES,
  SEED_EVENTS,
  SEED_FAQS,
  SEED_MEDIA,
} from '../data/seedCatalog.ts';
import {
  downloadBrochurePdf,
  fetchApprovedProjects,
  fetchApprovedTestimonials,
  fetchBlogs,
  fetchCmsSetting,
  fetchEvents,
  fetchFaqs,
  fetchPublishedCourses,
  fetchPublishedMedia,
} from '../services/firestoreService.ts';
import type {
  BlogPost,
  Course,
  FaqItem,
  JuniorEvent,
  MediaFile,
  PricingPlanConfig,
  StudentProject,
  Testimonial,
} from '../types/platform.ts';

const CATEGORY_ICONS = [Sparkles, Code2, Palette, Gamepad2, Lightbulb];

export function HomePage() {
  const [courses, setCourses] = useState<Course[]>(SEED_COURSES);
  const [events, setEvents] = useState<JuniorEvent[]>(SEED_EVENTS);
  const [blogs, setBlogs] = useState<BlogPost[]>(SEED_BLOGS);
  const [faqs, setFaqs] = useState<FaqItem[]>(SEED_FAQS);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>(SEED_MEDIA);
  const [pricingPlans, setPricingPlans] = useState<PricingPlanConfig[]>(DEFAULT_PRICING_PLANS);
  const [categories, setCategories] = useState(DEFAULT_CURRICULUM_CATEGORIES);
  const [openFaqId, setOpenFaqId] = useState<string>(SEED_FAQS[0].id);

  useEffect(() => {
    void fetchPublishedCourses().then(setCourses);
    void fetchEvents().then(setEvents);
    void fetchBlogs().then(setBlogs);
    void fetchFaqs().then(setFaqs);
    void fetchApprovedProjects().then(setProjects);
    void fetchApprovedTestimonials().then(setTestimonials);
    void fetchPublishedMedia().then(setMediaFiles);
    void fetchCmsSetting<{ items: PricingPlanConfig[] }>('pricing_plans', { items: DEFAULT_PRICING_PLANS }).then(
      (res) => res.items && setPricingPlans(res.items),
    );
    void fetchCmsSetting('curriculum_categories', { items: DEFAULT_CURRICULUM_CATEGORIES }).then((res) => {
      if (res.items) {
        setCategories(
          res.items.filter(
            (c) =>
              c.id !== ['cat', 'robotics'].join('-') &&
              !c.title.toLowerCase().includes('smart technology'),
          ),
        );
      }
    });
  }, []);

  const realPhotos = mediaFiles.filter((m) => m.category === 'Session Photo' && m.consentVerified && m.published);
  const illustrations = mediaFiles.filter((m) => m.category === 'Illustration' && m.published);

  const whyChooseUs = [
    { title: 'Future-ready skills', desc: 'Build lasting computational thinking, AI literacy, and practical digital fluency.', Icon: Sparkles },
    { title: 'Safe and responsible AI', desc: 'Age-appropriate guidance focused on privacy, ethics, and thoughtful verification.', Icon: ShieldCheck },
    { title: 'Project-based learning', desc: 'Learn by creating stories, games, websites, and simulated smart automation challenges.', Icon: Code2 },
    { title: 'Creativity and innovation', desc: 'Combine imagination with coding and modern AI design tools.', Icon: Palette },
    { title: 'Confidence building', desc: 'Friendly mentor support helps every learner ask questions and present ideas.', Icon: Users },
    { title: 'Age-appropriate education', desc: 'Distinct tracks tailored separately for Classes 4–7, Classes 8–12, and Teachers.', Icon: BookOpen },
    { title: 'Online and offline flexibility', desc: 'Join live interactive online sessions or weekend campus batches in Hubballi & Bengaluru.', Icon: Calendar },
    { title: 'Completion certificates where applicable', desc: 'Verified certificates awarded upon completing instructor-reviewed milestones.', Icon: Award },
  ];

  const publishedCategories = categories.filter((c) => c.published);

  return (
    <div>
      {/* Section 2: Immersive 3D Animated Hero */}
      <HeroUniverse3D />

      {/* Section 3: About NATTON SkillX Junior */}
      <section className="py-14 sm:py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-slate-200 bg-[#F8FAFF] shadow-sm">
              <img
                src={GENERATED_ILLUSTRATIONS.aboutUniverse}
                alt="3D cartoon educational illustration of students and an AI robot exploring coding blocks"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover"
              />
            </div>
            <p className="text-xs text-slate-500 mt-2">
              3D educational illustration representing NATTON SkillX Junior hands-on learning
            </p>
          </div>
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
              About NATTON SkillX Junior
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101641] mb-5">
              Helping Young Learners Turn Curiosity Into Real-World Tech Confidence
            </h2>
            <p className="text-slate-600 leading-relaxed mb-4">
              NATTON SkillX Junior is the dedicated K–12 and educator learning vertical by Natton Technologies Private Limited. Designed specifically for students from Class 4 to Class 12, our programs make Artificial Intelligence, coding, smart automation, and digital creativity welcoming and easy to understand.
            </p>
            <p className="text-slate-600 leading-relaxed mb-7">
              Instead of passive screen time or overwhelming theory, children learn with friendly mentors, visual storytelling, practical coding exercises, and responsible AI habits aligned with India’s NEP 2020 vision.
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link
                to="/about"
                className="px-5 py-3 rounded-xl bg-[#101641] text-white text-sm font-semibold hover:bg-[#086A9D] transition-colors"
              >
                Explore Our Story
              </Link>
              <Link
                to="/admission"
                className="px-5 py-3 rounded-xl border border-slate-300 text-[#101641] text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                Apply for Admission
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Explore the World of AI and Future Technology */}
      <section className="py-20 bg-[#F8FAFF]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-wider text-[#F47B20] uppercase mb-2">
                Proposed Curriculum Categories
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#101641]">
                Explore the World of AI and Future Technology
              </h2>
            </div>
            <Link to="/courses" className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] flex items-center gap-1.5">
              <span>View Full Course Catalog</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {publishedCategories.map((cat, idx) => {
              const Icon = CATEGORY_ICONS[idx % CATEGORY_ICONS.length];
              return (
                <div
                  key={cat.id}
                  className="bg-white rounded-3xl border border-slate-200 p-7 flex flex-col justify-between hover:border-[#35C5E6] transition-colors"
                >
                  <div>
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center mb-5"
                      style={{ backgroundColor: `${cat.accentHex}1A`, color: cat.accentHex === '#F5CB36' ? '#B45309' : cat.accentHex }}
                    >
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-xl font-bold text-[#101641] mb-2">{cat.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed mb-5">{cat.shortDescription}</p>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-xs text-slate-500">
                      {cat.isDraftProposal ? 'Proposed Curriculum' : 'Active Track'}
                    </span>
                    <Link
                      to={`/courses/${cat.targetSlug}`}
                      className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] inline-flex items-center gap-1"
                    >
                      <span>Explore</span>
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 5: Choose Your Learning Path */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
              Structured Learning Paths
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101641] mb-3">
              Choose Your Learning Path
            </h2>
            <p className="text-slate-600">
              One complete AI Explorer &amp; Creator progression for students from Class 4 to Class 12, plus a dedicated AI track for school educators.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 max-w-5xl mx-auto gap-8">
            {[
              {
                slug: 'ai-explorer-creator',
                title: 'AI Explorer & Creator',
                audience: 'Class 4–12',
                desc: 'One unified track combining creative AI, Scratch games, and visual smart rover logic (Classes 4–7) with Python, Generative AI, web/app creation, and capstone portfolios (Classes 8–12).',
                img: GENERATED_ILLUSTRATIONS.aiExplorerCreator,
                accent: '#F47B20',
              },
              {
                slug: 'ai-for-teachers',
                title: 'AI for Teachers',
                audience: 'Educators',
                desc: 'Introduce AI-assisted lesson planning, classroom activities, worksheet drafting, and educational productivity aligned with NEP 2020.',
                img: GENERATED_ILLUSTRATIONS.aiTeachers,
                accent: '#086A9D',
              },
            ].map((track) => (
              <div
                key={track.slug}
                className="rounded-3xl bg-[#F8FAFF] border border-slate-200 overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <img
                      src={track.img}
                      alt={`${track.title} educational illustration`}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-7">
                    <div className="text-xs font-semibold text-[#086A9D] mb-1">
                      Track · {track.audience}
                    </div>
                    <h3 className="text-2xl font-bold text-[#101641] mb-3">{track.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{track.desc}</p>
                  </div>
                </div>
                <div className="px-7 pb-7">
                  <Link
                    to={`/courses/${track.slug}`}
                    className="inline-flex items-center justify-center w-full py-3 px-5 rounded-xl text-sm font-semibold text-white transition-colors"
                    style={{ backgroundColor: track.accent }}
                  >
                    Explore {track.title}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: Flexible Learning Plans */}
      <section className="py-20 bg-[#101641] text-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider text-[#35C5E6] uppercase mb-2">
              Batch Schedules & Fees
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold mb-3">
              Flexible Learning Plans for Every Family
            </h2>
            <p className="text-slate-300">
              Choose convenient weekday online classes or weekend in-person campus sessions. Billing period, taxes, discounts, and seat availability are configured by administration.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {pricingPlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-3xl bg-white text-[#101641] p-8 flex flex-col justify-between border border-slate-200"
              >
                <div>
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <span className="text-sm font-semibold text-[#086A9D]">{plan.mode} Classes</span>
                    <span className="text-xs font-medium text-slate-500">
                      {plan.admissionOpen ? 'Admissions Open' : 'Admissions Paused'}
                    </span>
                  </div>
                  <h3 className="text-2xl font-bold mb-2">{plan.title}</h3>
                  <div className="flex items-baseline gap-2 mb-6">
                    <span className="text-4xl font-bold tabular-nums">₹{plan.feeInr.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-slate-500">{plan.billingLabel}</span>
                  </div>

                  <ul className="space-y-3 text-sm text-slate-700 mb-7 border-t border-slate-100 pt-5">
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#086A9D] shrink-0" />
                      <span>Schedule: {plan.days}</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#086A9D] shrink-0" />
                      <span>Timing: {plan.timing}</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#086A9D] shrink-0" />
                      <span>{plan.durationNote}</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#086A9D] shrink-0" />
                      <span>{plan.taxNote} · {plan.discountNote}</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-wrap gap-3">
                  <Link
                    to={`/admission?mode=${plan.mode}`}
                    className="flex-1 text-center py-3 px-5 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Enroll Now
                  </Link>
                  <Link
                    to={`/book-demo?mode=${plan.mode}`}
                    className="flex-1 text-center py-3 px-5 rounded-xl border border-[#101641] text-[#101641] hover:bg-[#F8FAFF] text-sm font-semibold transition-colors whitespace-nowrap"
                  >
                    Book Free Demo
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Interactive Learning Journey */}
      <LearningJourney />

      {/* Section 8: Why Parents Choose Us */}
      <section className="py-20 bg-[#F8FAFF]">
        <div className="max-w-7xl mx-auto px-6">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
              Why Parents Choose Us
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101641]">
              Thoughtful, Safe & Practical Technology Education
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {whyChooseUs.map(({ title, desc, Icon }) => (
              <div key={title} className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="w-10 h-10 rounded-xl bg-[#35C5E6]/15 text-[#086A9D] flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#101641] mb-2">{title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 9: Student Projects (Only shown when consent-verified & approved projects exist) */}
      {projects.length > 0 && (
        <section className="py-20 bg-white border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-6">
            <div className="flex items-end justify-between gap-4 mb-10">
              <div>
                <p className="text-xs font-semibold tracking-wider text-[#F47B20] uppercase mb-2">
                  Student Showcase
                </p>
                <h2 className="text-3xl font-bold text-[#101641]">Consent-Approved Student Projects</h2>
              </div>
              <Link to="/resources/projects" className="text-sm font-semibold text-[#086A9D] hover:underline">
                View All Projects
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {projects.slice(0, 3).map((proj) => (
                <div key={proj.id} className="rounded-2xl bg-[#F8FAFF] border border-slate-200 p-6">
                  <div className="text-xs text-slate-500 mb-2">
                    {proj.category} · {proj.studentClass}
                  </div>
                  <h3 className="text-lg font-bold text-[#101641] mb-2">{proj.title}</h3>
                  <p className="text-sm text-slate-600 mb-3">{proj.summary}</p>
                  <div className="text-xs font-medium text-[#086A9D]">By {proj.studentFirstName} (Guardian Consent Verified)</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 10: Events and Workshops */}
      <section className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
                Events & Workshops
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#101641]">
                Upcoming AI Workshops & Trial Sessions
              </h2>
            </div>
            <Link to="/events" className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] flex items-center gap-1">
              <span>All Events</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {events.slice(0, 2).map((ev) => {
              const seatsLeft = Math.max(ev.capacity - ev.registeredCount, 0);
              return (
                <div key={ev.id} className="rounded-3xl bg-[#F8FAFF] border border-slate-200 overflow-hidden flex flex-col">
                  {ev.featuredImageUrl && (
                    <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                      <img
                        src={ev.featuredImageUrl}
                        alt={ev.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="p-7 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="text-xs text-slate-500 mb-2">
                        {ev.eventType} · {ev.mode} · {seatsLeft} seats available
                      </div>
                      <h3 className="text-xl font-bold text-[#101641] mb-2">{ev.title}</h3>
                      <p className="text-sm text-slate-600 mb-4">{ev.description}</p>
                      <div className="text-xs text-slate-600 space-y-1 mb-6">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-[#086A9D]" />
                          <span>{ev.startDateTime}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-[#F47B20]" />
                          <span>{ev.location}</span>
                        </div>
                      </div>
                    </div>
                    <Link
                      to={`/events?register=${ev.id}`}
                      className="inline-flex justify-center py-3 px-5 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-sm font-semibold transition-colors"
                    >
                      Register for Event
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 11: School Partnerships */}
      <section className="py-20 bg-[#F8FAFF]">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#F47B20] uppercase mb-2">
              School Partnerships
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101641] mb-4">
              Bring AI Awareness & Teacher Training to Your School Campus
            </h2>
            <p className="text-slate-600 leading-relaxed mb-6">
              NATTON SkillX Junior collaborates with schools across Hubballi, Bengaluru, and Karnataka to conduct free on-campus AI awareness workshops for students, NEP 2020 teacher training sessions, and structured year-round school AI clubs.
            </p>
            <Link
              to="/schools"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors"
            >
              <span>Book School Workshop</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-3xl overflow-hidden border border-slate-200 bg-white">
              <img
                src={GENERATED_ILLUSTRATIONS.schoolWorkshop}
                alt="School AI and smart technology awareness workshop illustration"
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 12: Real Learning Experiences & Media Gallery */}
      <section className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
                Media Gallery
              </p>
              <h2 className="text-3xl font-bold text-[#101641]">
                {realPhotos.length > 0 ? 'Real Learning Experiences & Concept Visuals' : 'Learning Concept Illustrations'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {realPhotos.length > 0
                  ? 'Real classroom photographs (consent-verified) are clearly distinguished from 3D educational illustrations.'
                  : '3D educational illustrations preview our learning environments. Consent-verified real classroom photographs appear here once uploaded by Administration.'}
              </p>
            </div>
            <Link to="/resources/gallery" className="text-sm font-semibold text-[#086A9D] hover:underline">
              Open Full Gallery
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {(realPhotos.length > 0 ? [...realPhotos, ...illustrations] : illustrations).slice(0, 3).map((item) => (
              <div key={item.id} className="rounded-2xl overflow-hidden border border-slate-200 bg-[#F8FAFF]">
                <div className="aspect-[4/3] overflow-hidden bg-slate-100">
                  <img
                    src={item.url}
                    alt={item.altText}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-4">
                  <div className="text-[11px] font-semibold text-[#086A9D] mb-1">
                    {item.category === 'Session Photo' ? 'Real Session Photograph' : '3D Concept Illustration'}
                  </div>
                  <div className="text-sm font-semibold text-[#101641]">{item.title}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 13: Parent Testimonials (Hidden automatically when no verified testimonials exist) */}
      {testimonials.length > 0 && (
        <section className="py-20 bg-[#F8FAFF] border-t border-slate-200/80">
          <div className="max-w-7xl mx-auto px-6">
            <div className="max-w-2xl mb-10">
              <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
                Parent & Educator Voices
              </p>
              <h2 className="text-3xl font-bold text-[#101641]">Verified Parent Testimonials</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <div key={t.id} className="rounded-2xl bg-white border border-slate-200 p-6">
                  <p className="text-sm text-slate-700 leading-relaxed mb-4">“{t.quote}”</p>
                  <div className="text-sm font-bold text-[#101641]">{t.authorName}</div>
                  <div className="text-xs text-slate-500">{t.authorRole}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 14: Latest Blogs */}
      <section className="py-20 bg-[#F8FAFF] border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
                Junior Insights
              </p>
              <h2 className="text-3xl font-bold text-[#101641]">Latest Blogs for Parents & Educators</h2>
            </div>
            <Link to="/resources/blogs" className="text-sm font-semibold text-[#086A9D] hover:underline">
              All Articles
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {blogs.slice(0, 2).map((post) => (
              <article key={post.id} className="rounded-3xl bg-white border border-slate-200 overflow-hidden flex flex-col">
                {post.featuredImageUrl && (
                  <div className="aspect-[16/9] overflow-hidden bg-slate-100">
                    <img
                      src={post.featuredImageUrl}
                      alt={post.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="p-7 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500 mb-2">
                      {post.category} · {post.readingTime} · {post.publishedAt || 'Published'}
                    </div>
                    <h3 className="text-xl font-bold text-[#101641] mb-2">{post.title}</h3>
                    <p className="text-sm text-slate-600 mb-5">{post.excerpt}</p>
                  </div>
                  <Link
                    to={`/resources/blogs/${post.slug}`}
                    className="text-sm font-semibold text-[#086A9D] hover:text-[#101641] inline-flex items-center gap-1"
                  >
                    <span>Read More</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 15: Frequently Asked Questions */}
      <section className="py-20 bg-white border-t border-slate-200/80">
        <div className="max-w-4xl mx-auto px-6">
          <div className="text-center mb-12">
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase mb-2">
              FAQs
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101641]">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs
              .filter((f) =>
                [
                  'Course Eligibility',
                  'Coding Experience',
                  'Fees & Timings',
                  'Trial Classes',
                  'Learning Devices',
                  'AI Safety',
                  'Missed Classes',
                  'Certification',
                ].includes(f.category),
              )
              .map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="rounded-2xl border border-slate-200 bg-[#F8FAFF] overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#101641] hover:bg-white transition-colors"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown className={`w-5 h-5 text-[#086A9D] shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed border-t border-slate-200/70 pt-3 bg-white">
                        {faq.answer}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      </section>

      {/* Section 16: Final Call to Action */}
      <section className="py-20 bg-gradient-to-br from-[#101641] via-[#0B2A5A] to-[#086A9D] text-white">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <Bot className="w-12 h-12 text-[#35C5E6] mx-auto mb-5" />
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-6">
            Give Your Child a Head Start in the AI-Powered Future.
          </h2>
          <p className="text-slate-200 max-w-2xl mx-auto mb-9">
            Join NATTON SkillX Junior in Hubballi, Bengaluru, or Online from anywhere across India.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/book-demo"
              className="px-6 py-3.5 rounded-xl bg-[#35C5E6] text-[#101641] font-semibold text-sm hover:bg-[#23b2d4] transition-colors"
            >
              Book a Free Consultation
            </Link>
            <Link
              to="/admission"
              className="px-6 py-3.5 rounded-xl bg-[#F47B20] text-white font-semibold text-sm hover:bg-[#e06a14] transition-colors"
            >
              Enroll Now
            </Link>
            <button
              type="button"
              onClick={() => downloadBrochurePdf(courses)}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl border border-white/30 text-white font-semibold text-sm hover:bg-white/10 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Brochure</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
