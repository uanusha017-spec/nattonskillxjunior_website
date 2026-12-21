import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, CheckCircle2, GraduationCap, MapPin, ShieldCheck } from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { BRAND_CONTACT, GENERATED_ILLUSTRATIONS, PAGE_HERO_SLIDES } from '../data/seedCatalog.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { submitSchoolPartnership } from '../services/firestoreService.ts';

export function AboutPage() {
  return (
    <div className="bg-white">
      <PageHeroCarousel
        eyebrow="About Us"
        title="Building Confident Young Tech Creators Across Karnataka & India"
        subtitle={`Operated by ${BRAND_CONTACT.company} with centers in Hubballi and Bengaluru plus live interactive online batches for Class 4 to Class 12 learners and teachers.`}
        slides={PAGE_HERO_SLIDES.about}
        initialSlideIndex={0}
      >
        <div className="flex flex-wrap gap-3">
          <Link to="/courses" className="px-5 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors">
            Explore Courses
          </Link>
          <Link to="/book-demo" className="px-5 py-3 rounded-xl bg-[#35C5E6] hover:bg-[#23b2d4] text-[#101641] text-sm font-semibold transition-colors">
            Book Free Trial
          </Link>
        </div>
      </PageHeroCarousel>

      <div className="max-w-7xl mx-auto px-6 py-16 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-wider text-[#086A9D] uppercase">Our Educational Philosophy</p>
            <h2 className="text-3xl sm:text-4xl font-bold text-[#101641] text-balance">
              Safe, Project-First AI &amp; Future Tech Learning
            </h2>
            <p className="text-slate-600 leading-relaxed">
              NATTON SkillX Junior is operated by {BRAND_CONTACT.company}, with dedicated physical centers in Hubballi and Bengaluru as well as live interactive online batches across India.
            </p>
            <p className="text-slate-600 leading-relaxed">
              Instead of overwhelming theory, children from Class 4 to Class 12—and the teachers mentoring them—build stories, games, websites, and responsible AI workflows aligned with NEP 2020.
            </p>
          </div>
          <div className="lg:col-span-6">
            <img
              src={GENERATED_ILLUSTRATIONS.aboutUniverse}
              alt="NATTON SkillX Junior educational illustration"
              referrerPolicy="no-referrer"
              className="rounded-3xl border border-slate-200 w-full h-auto"
            />
          </div>
        </div>

        {/* Numbered Core Pillars Band */}
        <div className="border-y border-slate-200 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-[#086A9D]">
              <span className="font-mono text-xs font-bold tabular-nums">01.</span>
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-[#101641]">Child Privacy &amp; Guardian Consent</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Student profiles remain strictly private, guardian consent is mandatory for minor enrollments, and zero personal student data is exposed publicly.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-[#F47B20]">
              <span className="font-mono text-xs font-bold tabular-nums">02.</span>
              <GraduationCap className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-[#101641]">NEP 2020 Experiential Pedagogy</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Hands-on computational thinking, creative design, and faculty enablement structured around project milestones rather than rote testing.
            </p>
          </div>
          <div className="space-y-2.5">
            <div className="flex items-center gap-2.5 text-[#086A9D]">
              <span className="font-mono text-xs font-bold tabular-nums">03.</span>
              <Building2 className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-lg text-[#101641]">Hybrid Online + Campus Hubs</h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Join weekend offline campus mentors in Hubballi or Bengaluru, or attend structured weekday live online classes from anywhere.
            </p>
          </div>
        </div>
      </div>

      {/* Karnataka Centers Deep Band */}
      <section className="py-16 bg-[#101641] text-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#35C5E6] uppercase mb-2">
                Karnataka Campuses &amp; Live Online
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold">Where Our Students Learn</h2>
            </div>
            <Link to="/contact" className="text-sm font-semibold text-[#35C5E6] hover:text-white inline-flex items-center gap-1.5">
              <span>Visit Support &amp; Directions</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {BRAND_CONTACT.offices.map((office) => (
              <div key={office.city} className="rounded-2xl bg-white/5 border border-white/15 p-6 space-y-2">
                <div className="flex items-center gap-2 text-[#F47B20] font-semibold text-sm">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span>{office.city} Learning Hub</span>
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{office.address}</p>
                <p className="text-xs text-[#35C5E6] pt-1">Weekend Offline · Sat–Sun, 6:00 PM–8:00 PM</p>
              </div>
            ))}
            <div className="rounded-2xl bg-white/10 border border-[#35C5E6]/40 p-6 space-y-2">
              <div className="text-[#35C5E6] font-semibold text-sm">All-India Live Online Studio</div>
              <p className="text-sm text-slate-200 leading-relaxed">
                Small mentor-led online cohorts uniting Class 4–12 students and school teachers across every district.
              </p>
              <p className="text-xs text-[#F5CB36] pt-1">Weekday Online · Mon–Fri, 6:00 PM–7:00 PM</p>
            </div>
          </div>
        </div>
      </section>

      <PageFaqSection
        categories={['About & Centers']}
        eyebrow="About NATTON SkillX Junior"
        heading="Questions About Our Story & Campuses"
        description="Learn how our Karnataka centers, online mentors, and NEP 2020 mission come together for young learners."
        variant="clean-split"
        ctaLabel="Contact Our Team"
        ctaTo="/contact"
      />
    </div>
  );
}

export function SchoolsPage() {
  const { firebaseUser } = useAuth();
  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('Hubballi');
  const [contactPerson, setContactPerson] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [requestType, setRequestType] = useState<'AI Awareness Workshop' | 'Teacher Training' | 'Full School AI Program'>('AI Awareness Workshop');
  const [estimatedStudents, setEstimatedStudents] = useState(120);
  const [preferredDates, setPreferredDates] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const id = await submitSchoolPartnership({
        requesterUid: firebaseUser?.uid || 'public_guest',
        schoolName,
        city,
        contactPerson,
        email,
        phone,
        requestType,
        estimatedStudents: Number(estimatedStudents),
        preferredDates,
        notes,
      });
      setSubmittedId(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit school request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#FFFBF2]">
      <PageHeroCarousel
        eyebrow="School Collaborations"
        title="Free AI Awareness Workshops & School AI Programs"
        subtitle="Partner with NATTON SkillX Junior to organize engaging on-campus AI awareness seminars for students (Class 4–12), AI for Teachers faculty workshops, or structured annual campus labs."
        slides={PAGE_HERO_SLIDES.schools}
        initialSlideIndex={0}
      />

      <div className="max-w-7xl mx-auto px-6 py-14 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold tracking-wider text-[#F47B20] uppercase mb-2">
              Campus Impact
            </p>
            <h2 className="text-3xl font-bold text-[#101641] mb-4">
              Empowering Schools Under NEP 2020
            </h2>
            <p className="text-slate-600 leading-relaxed mb-6">
              Our mentors visit partner schools across Hubballi, Bengaluru, and neighboring districts or host interactive live sessions for teachers and students.
            </p>
            <ul className="space-y-2.5 text-sm text-slate-700">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#086A9D]" /> Free On-Campus AI Awareness Workshops</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#086A9D]" /> AI for Teachers Professional Development</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-[#086A9D]" /> NEP 2020 Aligned Practical Modules</li>
            </ul>
          </div>
          <div className="lg:col-span-6">
            <img
              src={GENERATED_ILLUSTRATIONS.schoolWorkshop}
              alt="School AI workshop 3D illustration"
              referrerPolicy="no-referrer"
              className="rounded-3xl border border-amber-200/80 w-full h-auto"
            />
          </div>
        </div>

        {/* 3-Step Campus Rollout Timeline */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              step: '01 · Submit Campus Request',
              title: 'Select Format & Student Count',
              desc: 'Share preferred dates, student grade bands (Class 4–12), or faculty workshop needs below.',
            },
            {
              step: '02 · Mentor Campus / Live Delivery',
              title: 'Engaging Hands-On Seminar',
              desc: 'Our academic facilitators run interactive demonstrations covering safe AI literacy and project building.',
            },
            {
              step: '03 · Certificates & NEP Handover',
              title: 'Digital Certificates & Guide',
              desc: 'Participating schools receive faculty activity guides and verifiable digital participation certificates.',
            },
          ].map((item) => (
            <div key={item.step} className="bg-white rounded-2xl border border-amber-200/80 p-6 space-y-1.5">
              <div className="font-mono text-xs font-bold text-[#F47B20]">{item.step}</div>
              <h3 className="font-bold text-[#101641] text-base">{item.title}</h3>
              <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-amber-200/90 p-8 max-w-3xl mx-auto shadow-sm">
          <h2 className="text-2xl font-bold text-[#101641] mb-2">Book a School Workshop or Partnership Call</h2>
          <p className="text-sm text-slate-600 mb-6">
            Submit your school details below. Our School Coordinator will review and schedule a call.
          </p>

          {submittedId ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
              <h3 className="font-bold text-lg mb-1">School Request Recorded</h3>
              <p className="text-sm">Reference ID: <span className="font-mono-data">{submittedId}</span>. Our School Coordinator will contact you shortly.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">School Name *</label>
                  <input required value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">City / District *</label>
                  <input required value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Authorized Contact Person *</label>
                  <input required value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone Number *</label>
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Official Email *</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Program Type</label>
                  <select value={requestType} onChange={(e) => setRequestType(e.target.value as typeof requestType)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm">
                    <option value="AI Awareness Workshop">AI Awareness Workshop</option>
                    <option value="Teacher Training">Teacher Training</option>
                    <option value="Full School AI Program">Full School AI Program</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Estimated Students / Teachers</label>
                  <input type="number" min={10} value={estimatedStudents} onChange={(e) => setEstimatedStudents(Number(e.target.value))} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Dates</label>
                  <input value={preferredDates} onChange={(e) => setPreferredDates(e.target.value)} placeholder="e.g. Next month, Saturday morning" className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Additional Notes</label>
                <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm" />
              </div>
              {error && <p className="text-sm text-red-600">{error}</p>}
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Submit Workshop Request'}
              </button>
            </form>
          )}
        </div>
      </div>

      <PageFaqSection
        categories={['School Workshops']}
        eyebrow="School Partnership FAQs"
        heading="Campus Seminars & Faculty Workshop Details"
        description="Answers for principals, department heads, and school coordinators planning AI sessions."
        variant="dark-blueprint"
        ctaLabel="View Educator Track"
        ctaTo="/courses/ai-for-teachers"
      />
    </div>
  );
}
