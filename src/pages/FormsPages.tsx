import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Mail, MapPin, Phone, UserCheck } from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import {
  BRAND_CONTACT,
  DEFAULT_PRICING_PLANS,
  DEFAULT_SLOT_CONFIG,
  PAGE_HERO_SLIDES,
  SEED_COURSES,
} from '../data/seedCatalog.ts';
import {
  bookAppointmentAtomic,
  fetchBookedSlotKeysForDate,
  fetchCmsSetting,
  fetchPublishedCourses,
  makeSlotKey,
  submitAdmission,
  submitEnquiry,
} from '../services/firestoreService.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import type { Course, PricingPlanConfig, SlotConfig } from '../types/platform.ts';

export function ContactPage() {
  const { firebaseUser, account } = useAuth();
  const [searchParams] = useSearchParams();
  const initialSubject = searchParams.get('subject') || 'Course & Batch Enquiry';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [studentClass, setStudentClass] = useState('');
  const [subject, setSubject] = useState(initialSubject);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const paramSub = searchParams.get('subject');
    if (paramSub) {
      setSubject(paramSub);
    }
  }, [searchParams]);

  useEffect(() => {
    if (account) {
      setName((n) => n || account.displayName);
      setEmail((e) => e || account.email);
    }
  }, [account]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const id = await submitEnquiry({
        submitterUid: firebaseUser?.uid || 'public_guest',
        name,
        email,
        phone,
        studentClass,
        source: 'Contact Page',
        subject,
        message,
      });
      setSubmittedId(id);
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Contact Us"
        title="Connect with NATTON SkillX Junior"
        subtitle="Reach our admissions team, request school workshop information, or visit our Karnataka learning centers in Hubballi and Bengaluru."
        slides={PAGE_HERO_SLIDES.contact}
        initialSlideIndex={0}
      />
      <div className="bg-[#101641] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm">
          <div>
            <span className="text-[#35C5E6] font-semibold">Direct Counsellor Desk:</span>{' '}
            {BRAND_CONTACT.supportHours}
          </div>
          <div className="flex flex-wrap items-center gap-5">
            <a href="tel:+917795512226" className="font-semibold hover:text-[#35C5E6] tabular-nums">
              {BRAND_CONTACT.phone}
            </a>
            <a href={`mailto:${BRAND_CONTACT.email}`} className="font-semibold hover:text-[#35C5E6]">
              {BRAND_CONTACT.email}
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-14">

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#086A9D] mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Phone &amp; WhatsApp Support</div>
                  <a href="tel:+917795512226" className="font-semibold text-[#101641] hover:text-[#086A9D]">
                    {BRAND_CONTACT.phone}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#086A9D] mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Email</div>
                  <a href={`mailto:${BRAND_CONTACT.email}`} className="font-semibold text-[#101641] hover:text-[#086A9D]">
                    {BRAND_CONTACT.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-[#086A9D] mt-0.5" />
                <div>
                  <div className="text-xs text-slate-500">Support Hours</div>
                  <div className="font-medium text-slate-700 text-sm">{BRAND_CONTACT.supportHours}</div>
                </div>
              </div>
            </div>

            {BRAND_CONTACT.offices.map((office) => (
              <div key={office.city} className="bg-white rounded-2xl border border-slate-200 p-6">
                <div className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#F47B20] shrink-0 mt-0.5" />
                  <div>
                    <h2 className="font-bold text-[#101641] text-base mb-1">{office.city} Center</h2>
                    <p className="text-sm text-slate-600">{office.address}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-7 sm:p-9">
            <h2 className="text-xl font-bold text-[#101641] mb-4">Send Us an Enquiry</h2>

            {submittedId ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                <div className="flex items-center gap-2 font-bold mb-1">
                  <CheckCircle2 className="w-5 h-5" />
                  Enquiry Submitted Successfully
                </div>
                <p className="text-sm">
                  Reference ID: <span className="font-mono font-semibold">{submittedId}</span>. Our academic counsellor will follow up during support hours ({BRAND_CONTACT.supportHours}).
                </p>
                <button
                  type="button"
                  onClick={() => setSubmittedId('')}
                  className="mt-4 text-xs font-semibold text-[#086A9D] underline"
                >
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Parent / Contact Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Student Class / Role</label>
                    <input
                      type="text"
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      placeholder="e.g. Class 6 / Teacher"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Message *</label>
                  <textarea
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your learning goals, preferred batch, or school questions..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                {error && <p className="text-sm text-rose-600">{error}</p>}
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-3 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold text-sm disabled:opacity-60"
                >
                  {submitting ? 'Submitting...' : 'Submit Enquiry'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      <PageFaqSection
        categories={['Contact & Support']}
        eyebrow="Support & Centers Help"
        heading="Questions About Reaching Us & Campus Visits"
        variant="compact-cards"
        ctaLabel="Book Live Demo Slot"
        ctaTo="/book-demo"
      />
    </div>
  );
}

export function BookDemoPage() {
  const { firebaseUser, account } = useAuth();
  const [slotConfig, setSlotConfig] = useState<SlotConfig>(DEFAULT_SLOT_CONFIG);
  const tomorrow = new Date(Date.now() + 86400_000).toISOString().slice(0, 10);
  const [date, setDate] = useState(tomorrow);
  const [mode, setMode] = useState<'Online' | 'Offline'>('Online');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [bookedKeys, setBookedKeys] = useState<string[]>([]);
  const [parentName, setParentName] = useState('');
  const [studentClass, setStudentClass] = useState('Class 6');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [appointmentType, setAppointmentType] = useState('Free AI Consultation & Demo');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ appointmentId: string; date: string; timeSlot: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void fetchCmsSetting<SlotConfig>('slot_config', DEFAULT_SLOT_CONFIG).then(setSlotConfig);
  }, []);

  useEffect(() => {
    if (account) {
      setParentName((v) => v || account.displayName);
      setEmail((v) => v || account.email);
    }
  }, [account]);

  useEffect(() => {
    if (!date) return;
    void fetchBookedSlotKeysForDate(date).then(setBookedKeys);
    setSelectedSlot('');
  }, [date, mode]);

  const parsedDate = date ? new Date(`${date}T12:00:00`) : new Date();
  const weekday = parsedDate.getDay();
  const isHoliday = slotConfig.holidays.includes(date);
  const isAllowedDay = slotConfig.weekdays.includes(weekday) && !isHoliday;

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAllowedDay) {
      setError('Please select an active counselling day (not a holiday or closed weekday).');
      return;
    }
    if (!selectedSlot) {
      setError('Please select an available time slot.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await bookAppointmentAtomic({
        requesterUid: firebaseUser?.uid || 'public_guest',
        parentName,
        studentClass,
        email,
        phone,
        appointmentType,
        mode,
        date,
        timeSlot: selectedSlot,
        message,
      });
      setConfirmed({ appointmentId: res.appointmentId, date, timeSlot: selectedSlot });
      setBookedKeys((prev) => [...prev, res.slotKey]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to book slot.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Real-Time Slot Reservation"
        title="Book a Free AI Consultation or Demo Class"
        subtitle="Choose an available date, mode (Online or Hubballi/Bengaluru Center), and live open time slot. Reservations lock atomically to prevent double booking."
        slides={PAGE_HERO_SLIDES.bookDemo}
        initialSlideIndex={0}
      />
      <div className="max-w-4xl mx-auto px-6 py-14 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { num: '01', title: 'Select Date & Mode', sub: 'Online video or Campus visit' },
            { num: '02', title: 'Lock Open Slot', sub: `${slotConfig.appointmentDurationMinutes} min atomic lock` },
            { num: '03', title: 'Meet Academic Mentor', sub: 'Course roadmap & trial link' },
          ].map((s) => (
            <div key={s.num} className="bg-white rounded-2xl border border-slate-200 px-5 py-4 flex items-center gap-3.5">
              <span className="font-mono text-sm font-bold text-[#F47B20] tabular-nums">{s.num}</span>
              <div>
                <div className="text-sm font-bold text-[#101641]">{s.title}</div>
                <div className="text-xs text-slate-500">{s.sub}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm">
          {confirmed ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
              <div className="flex items-center gap-2 font-bold text-lg">
                <CheckCircle2 className="w-6 h-6" />
                Slot Reserved Successfully
              </div>
              <p className="text-sm">
                Booking Reference: <span className="font-mono font-semibold">{confirmed.appointmentId}</span>
              </p>
              <p className="text-sm">
                Date & Time: <strong>{confirmed.date}</strong> at <strong>{confirmed.timeSlot}</strong> ({mode})
              </p>
              <p className="text-xs text-emerald-800">
                Our academic counsellor will confirm your appointment and send joining details to your registered email/WhatsApp ({BRAND_CONTACT.phone}).
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/courses" className="px-4 py-2 rounded-xl bg-[#101641] text-white text-xs font-semibold">
                  Explore Courses
                </Link>
                <button
                  type="button"
                  onClick={() => setConfirmed(null)}
                  className="px-4 py-2 rounded-xl border border-emerald-300 text-xs font-semibold"
                >
                  Book Another Slot
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleBook} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Preferred Date *</label>
                  <div className="relative">
                    <Calendar className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="date"
                      required
                      min={new Date().toISOString().slice(0, 10)}
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  {!isAllowedDay && (
                    <p className="text-xs text-amber-700 mt-1.5">
                      This date is marked closed/holiday in our counselling calendar. Please pick Mon–Sat.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">Session Mode *</label>
                  <div className="grid grid-cols-2 gap-3">
                    {(['Online', 'Offline'] as const).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMode(m)}
                        className={`py-2.5 px-4 rounded-xl text-sm font-semibold border transition-colors ${
                          mode === m
                            ? 'bg-[#101641] text-white border-[#101641]'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-[#086A9D]'
                        }`}
                      >
                        {m === 'Online' ? 'Online Video' : 'Offline Center'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-2">
                  Available Time Slots ({slotConfig.appointmentDurationMinutes} min) *
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {slotConfig.slots.map((slot) => {
                    const key = makeSlotKey(date, slot, mode);
                    const isBooked = bookedKeys.includes(key) || !isAllowedDay;
                    const isSelected = selectedSlot === slot;
                    return (
                      <button
                        key={slot}
                        type="button"
                        disabled={isBooked}
                        onClick={() => setSelectedSlot(slot)}
                        className={`py-2.5 px-3 rounded-xl text-xs font-semibold border transition-colors ${
                          isBooked
                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed line-through'
                            : isSelected
                              ? 'bg-[#086A9D] text-white border-[#086A9D]'
                              : 'bg-white text-[#101641] border-slate-300 hover:border-[#086A9D]'
                        }`}
                      >
                        {slot}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Parent / Guardian Name *</label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Student Class / Role *</label>
                  <input
                    type="text"
                    required
                    value={studentClass}
                    onChange={(e) => setStudentClass(e.target.value)}
                    placeholder="Class 4 to Class 12 / Educator"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Consultation Type</label>
                <select
                  value={appointmentType}
                  onChange={(e) => setAppointmentType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                >
                  <option>Free AI Consultation & Demo</option>
                  <option>Offline Center Visit (Hubballi / Bengaluru)</option>
                  <option>Course Selection Guidance</option>
                  <option>School Workshop Discussion</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Questions or Notes (Optional)</label>
                <textarea
                  rows={3}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              {error && <p className="text-sm text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="px-7 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white font-semibold text-sm disabled:opacity-60"
              >
                {submitting ? 'Reserving Slot...' : 'Confirm Slot Booking'}
              </button>
            </form>
          )}
        </div>
      </div>

      <PageFaqSection
        categories={['Demo & Consultation']}
        eyebrow="Booking Help"
        heading="Real-Time Slot Reservation & Rescheduling"
        description="Everything parents and school leads need to know before booking a free trial or campus tour."
        variant="clean-split"
        ctaLabel="Explore All Courses"
        ctaTo="/courses"
      />
    </div>
  );
}

export function AdmissionPage() {
  const { firebaseUser, account } = useAuth();
  const [courses, setCourses] = useState<Course[]>(SEED_COURSES);
  const [pricingPlans, setPricingPlans] = useState<PricingPlanConfig[]>(DEFAULT_PRICING_PLANS);
  const [studentName, setStudentName] = useState('');
  const [studentClass, setStudentClass] = useState('Class 6');
  const [dobOrAge, setDobOrAge] = useState('');
  const [schoolName, setSchoolName] = useState('');
  const [city, setCity] = useState('Hubballi');
  const [parentName, setParentName] = useState('');
  const [parentEmail, setParentEmail] = useState('');
  const [parentPhone, setParentPhone] = useState('');
  const [courseId, setCourseId] = useState(SEED_COURSES[0].id);
  const [mode, setMode] = useState<'Online' | 'Offline'>('Online');
  const [preferredLanguage, setPreferredLanguage] = useState('English');
  const [notes, setNotes] = useState('');
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedAppId, setSubmittedAppId] = useState('');
  const [error, setError] = useState('');

  const studentCourses = courses.filter(
    (c) => c.program !== 'AI for Teachers' && c.slug !== 'ai-for-teachers',
  );

  useEffect(() => {
    void fetchPublishedCourses(false).then((list) => {
      setCourses(list);
      const firstStudent = list.find(
        (c) => c.program !== 'AI for Teachers' && c.slug !== 'ai-for-teachers',
      );
      if (firstStudent) setCourseId(firstStudent.id);
    });
    void fetchCmsSetting<{ items: PricingPlanConfig[] }>('pricing_plans', { items: DEFAULT_PRICING_PLANS }).then(
      (res) => res.items && setPricingPlans(res.items),
    );
  }, []);

  useEffect(() => {
    if (account) {
      setParentName((v) => v || account.displayName);
      setParentEmail((v) => v || account.email);
    }
  }, [account]);

  const selectedCourse = studentCourses.find((c) => c.id === courseId) || studentCourses[0] || courses[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!guardianConsent || !privacyAccepted) {
      setError('Guardian consent and privacy acknowledgement are required for student admission.');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await submitAdmission({
        applicantUid: firebaseUser?.uid || 'public_guest',
        studentName: studentName.trim(),
        studentClass: studentClass.trim(),
        dobOrAge: dobOrAge.trim(),
        schoolName: schoolName.trim(),
        city: city.trim(),
        parentName: parentName.trim(),
        parentEmail: parentEmail.trim(),
        parentPhone: parentPhone.trim(),
        courseId: selectedCourse.id,
        courseTitle: selectedCourse.title,
        mode,
        preferredLanguage,
        notes: notes.trim(),
        guardianConsent,
        privacyAccepted,
      });
      setSubmittedAppId(res.applicationId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit admission.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-[#F8FAFF] min-h-screen">
      <PageHeroCarousel
        eyebrow="Online Admission Form"
        title="Apply for NATTON SkillX Junior"
        subtitle="Complete the student & guardian registration below. You will receive an Application ID immediately and our coordinator will follow up with batch and fee confirmation."
        slides={PAGE_HERO_SLIDES.admission}
        initialSlideIndex={0}
      />
      <div className="max-w-4xl mx-auto px-6 py-14 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {pricingPlans.map((pl) => (
            <div key={pl.id} className="bg-white rounded-2xl border border-slate-200 p-5 flex items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#086A9D]">{pl.mode} · {pl.days}</div>
                <div className="font-bold text-[#101641] text-base">{pl.title}</div>
                <div className="text-xs text-slate-500">{pl.timing}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-xl font-bold text-[#F47B20] tabular-nums">
                  ₹{pl.feeInr.toLocaleString('en-IN')}
                </div>
                <div className="text-[11px] text-slate-500">{pl.billingLabel}</div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm">
          {submittedAppId ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 space-y-3">
              <div className="flex items-center gap-2 font-bold text-lg">
                <UserCheck className="w-6 h-6" />
                Admission Application Submitted
              </div>
              <p className="text-sm">
                Your Application ID is <span className="font-mono font-bold">{submittedAppId}</span>.
              </p>
              <p className="text-xs text-emerald-800">
                Guardian consent is logged. Our coordinator will review your selected batch and contact you via phone/email ({BRAND_CONTACT.phone}).
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/courses" className="px-5 py-2.5 rounded-xl bg-[#101641] text-white text-xs font-semibold">
                  Browse Curriculum
                </Link>
                <button
                  type="button"
                  onClick={() => setSubmittedAppId('')}
                  className="px-4 py-2.5 rounded-xl border border-emerald-300 text-xs font-semibold"
                >
                  Submit Another Application
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#086A9D] mb-3">1. Student Details</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Student Full Name *</label>
                    <input
                      type="text"
                      required
                      value={studentName}
                      onChange={(e) => setStudentName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Class / Grade *</label>
                    <select
                      value={studentClass}
                      onChange={(e) => setStudentClass(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {['Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', 'Educator'].map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Age or Date of Birth (Optional)</label>
                    <input
                      type="text"
                      value={dobOrAge}
                      onChange={(e) => setDobOrAge(e.target.value)}
                      placeholder="e.g. 12 years"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">School / Institution Name *</label>
                    <input
                      type="text"
                      required
                      value={schoolName}
                      onChange={(e) => setSchoolName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">City *</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Support Language</label>
                    <select
                      value={preferredLanguage}
                      onChange={(e) => setPreferredLanguage(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option>English</option>
                      <option>Kannada + English</option>
                    </select>
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#086A9D] mb-3">2. Parent / Guardian Contact</h2>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Guardian Name *</label>
                    <input
                      type="text"
                      required
                      value={parentName}
                      onChange={(e) => setParentName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Guardian Email *</label>
                    <input
                      type="email"
                      required
                      value={parentEmail}
                      onChange={(e) => setParentEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Phone / WhatsApp *</label>
                    <input
                      type="tel"
                      required
                      value={parentPhone}
                      onChange={(e) => setParentPhone(e.target.value)}
                      placeholder="+91 ..."
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-[#086A9D] mb-3">3. Program & Batch Mode</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Selected Track / Course *</label>
                    <select
                      value={courseId}
                      onChange={(e) => setCourseId(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      {courses
                        .filter((c) => c.program !== 'AI for Teachers' && c.slug !== 'ai-for-teachers')
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.title} — ₹{c.feeAmount.toLocaleString('en-IN')}
                          </option>
                        ))}
                    </select>
                    <p className="text-[11px] text-slate-500 mt-1.5">
                      Looking for <strong className="text-[#101641]">AI for Teachers</strong>?{' '}
                      <Link to="/contact?subject=AI+for+Teachers+Program" className="text-[#086A9D] font-semibold underline">
                        Contact Us directly
                      </Link>.
                    </p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Preferred Class Mode *</label>
                    <select
                      value={mode}
                      onChange={(e) => setMode(e.target.value as 'Online' | 'Offline')}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
                    >
                      <option value="Online">Weekday Online (Mon–Fri, 6:00 PM–7:00 PM)</option>
                      <option value="Offline">Weekend Offline (Sat–Sun, 6:00 PM–8:00 PM)</option>
                    </select>
                  </div>
                </div>
                <div className="mt-3">
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Additional Notes (Optional)</label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred center (Hubballi/Bengaluru) or learning goals..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 space-y-3 text-xs text-slate-700">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={guardianConsent}
                    onChange={(e) => setGuardianConsent(e.target.checked)}
                    className="mt-0.5"
                    required
                  />
                  <span>
                    <strong>Parent / Guardian Consent:</strong> I am the parent or legal guardian of the student and consent to their enrollment in NATTON SkillX Junior educational sessions.
                  </span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={privacyAccepted}
                    onChange={(e) => setPrivacyAccepted(e.target.checked)}
                    className="mt-0.5"
                    required
                  />
                  <span>
                    I have reviewed the <Link to="/legal/privacy" className="text-[#086A9D] underline">Privacy Policy</Link> and <Link to="/legal/child-safety" className="text-[#086A9D] underline">Child Safety Policy</Link>.
                  </span>
                </label>
              </div>

              {error && <p className="text-sm text-rose-600">{error}</p>}

              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold text-sm disabled:opacity-60"
              >
                {submitting ? 'Submitting Application...' : 'Submit Online Admission'}
              </button>
            </form>
          )}
        </div>
      </div>

      <PageFaqSection
        categories={['Admissions & Fees', 'Fees & Timings']}
        eyebrow="Admissions & Guardian Consent"
        heading="Questions About Applications, Consent & Fee Confirmation"
        description="Transparent steps from form submission to batch seat confirmation."
        variant="two-column-grid"
        ctaLabel="Download Program Brochure"
        ctaTo="/resources/brochure"
      />
    </div>
  );
}
