import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  apiFetch,
  bookAppointmentAtomic,
  fetchBookedSlotKeysForDate,
  fetchCmsSetting,
  fetchEvents,
  fetchFaqs,
  fetchPublishedCourses,
  makeSlotKey,
} from '../services/firestoreService.ts';
import {
  BRAND_CONTACT,
  DEFAULT_PRICING_PLANS,
  DEFAULT_SLOT_CONFIG,
  OFFICIAL_LOGO_URL,
  SEED_COURSES,
  SEED_EVENTS,
  SEED_FAQS,
  WEBSITE_PAGE_DIRECTORY,
} from '../data/seedCatalog.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import type { Course, FaqItem, JuniorEvent, SlotConfig } from '../types/platform.ts';

interface RecommendedPageLink {
  label: string;
  path: string;
}

interface BookingFormSeed {
  id: string;
  initialDate: string;
  initialMode: 'Online' | 'Offline';
  initialTopic: string;
}

interface BookingReceipt {
  appointmentId: string;
  parentName: string;
  date: string;
  timeSlot: string;
  mode: 'Online' | 'Offline';
  email: string;
  phone: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  pages?: RecommendedPageLink[];
  bookingForm?: BookingFormSeed;
  bookingReceipt?: BookingReceipt;
}

const MONTHS: Record<string, string> = {
  jan: '01',
  january: '01',
  feb: '02',
  february: '02',
  mar: '03',
  march: '03',
  apr: '04',
  april: '04',
  may: '05',
  jun: '06',
  june: '06',
  jul: '07',
  july: '07',
  aug: '08',
  august: '08',
  sep: '09',
  sept: '09',
  september: '09',
  oct: '10',
  october: '10',
  nov: '11',
  november: '11',
  dec: '12',
  december: '12',
};

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(year: number, monthNum: number, dayNum: number): string | null {
  if (year < 2024 || year > 2035 || monthNum < 1 || monthNum > 12 || dayNum < 1 || dayNum > 31) {
    return null;
  }
  const dt = new Date(Date.UTC(year, monthNum - 1, dayNum));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== monthNum - 1 || dt.getUTCDate() !== dayNum) {
    return null;
  }
  return `${year}-${pad2(monthNum)}-${pad2(dayNum)}`;
}

function extractNaturalDate(text: string): string | null {
  const isoMatch = text.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
  if (isoMatch) {
    return toIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const dmyMatch = text.match(/\b(\d{1,2})\s+([a-zA-Z]{3,9})[,\s]+(20\d{2})\b/);
  if (dmyMatch) {
    const mon = MONTHS[dmyMatch[2].toLowerCase()];
    if (mon) return toIsoDate(Number(dmyMatch[3]), Number(mon), Number(dmyMatch[1]));
  }

  const mdyMatch = text.match(/\b([a-zA-Z]{3,9})\s+(\d{1,2})[,\s]+(20\d{2})\b/);
  if (mdyMatch) {
    const mon = MONTHS[mdyMatch[1].toLowerCase()];
    if (mon) return toIsoDate(Number(mdyMatch[3]), Number(mon), Number(mdyMatch[2]));
  }

  const slashMatch = text.match(/\b(\d{1,2})[/\-](\d{1,2})[/\-](20\d{2})\b/);
  if (slashMatch) {
    return toIsoDate(Number(slashMatch[3]), Number(slashMatch[2]), Number(slashMatch[1]));
  }

  const lower = text.toLowerCase();
  const now = new Date();
  if (lower.includes('tomorrow')) {
    const t = new Date(now.getTime() + 86_400_000);
    return t.toISOString().slice(0, 10);
  }
  if (lower.includes('today')) {
    return now.toISOString().slice(0, 10);
  }
  return null;
}

function detectAppointmentIntent(text: string): {
  isBooking: boolean;
  date: string;
  mode: 'Online' | 'Offline';
  topic: string;
} | null {
  const lower = text.toLowerCase();
  const hasAction = /\b(book|schedule|reserve|fix|arrange|set up|want|need|take)\b/.test(lower);
  const hasBookingNoun =
    /\b(appointment|appoinment|demo|consultation|slot|trial|counselling|counseling|meeting|visit)\b/.test(lower);
  const parsedDate = extractNaturalDate(text);

  if (!(hasBookingNoun && (hasAction || Boolean(parsedDate) || lower.startsWith('appointment')))) {
    return null;
  }

  const tomorrowIso = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
  const mode: 'Online' | 'Offline' = lower.includes('offline') || lower.includes('center') || lower.includes('visit')
    ? 'Offline'
    : 'Online';
  const topic = lower.includes('teacher')
    ? 'AI for Teachers Consultation'
    : lower.includes('trial') || lower.includes('demo')
      ? 'Free AI Demo & Consultation'
      : 'Parent Counselling & Appointment';

  return {
    isBooking: true,
    date: parsedDate || tomorrowIso,
    mode,
    topic,
  };
}

function ChatAppointmentForm({
  seed,
  slotConfig,
  requesterUid,
  onBooked,
}: {
  seed: BookingFormSeed;
  slotConfig: SlotConfig;
  requesterUid: string;
  onBooked: (formId: string, receipt: BookingReceipt) => void;
}) {
  const availableSlotsList = slotConfig.slots?.length ? slotConfig.slots : DEFAULT_SLOT_CONFIG.slots;
  const [date, setDate] = useState(seed.initialDate);
  const [mode, setMode] = useState<'Online' | 'Offline'>(seed.initialMode);
  const [timeSlot, setTimeSlot] = useState(availableSlotsList[0] || '10:00 AM');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [studentClass, setStudentClass] = useState('Class 6');
  const [bookedKeys, setBookedKeys] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!date) return;
    let active = true;
    void fetchBookedSlotKeysForDate(date).then((keys: string[]) => {
      if (!active) return;
      setBookedKeys(keys);
      const currentTaken = keys.includes(makeSlotKey(date, timeSlot, mode));
      if (currentTaken) {
        const firstFree = availableSlotsList.find((s) => !keys.includes(makeSlotKey(date, s, mode)));
        if (firstFree) setTimeSlot(firstFree);
      }
    });
    return () => {
      active = false;
    };
  }, [date, mode]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    if (!parentName.trim() || !phone.trim() || !email.trim() || !date || !timeSlot) {
      setErrMsg('Please fill your name, phone, email, date, and slot.');
      return;
    }
    setBusy(true);
    try {
      const res = await bookAppointmentAtomic({
        requesterUid,
        parentName: parentName.trim(),
        studentClass,
        email: email.trim(),
        phone: phone.trim(),
        appointmentType: seed.initialTopic,
        mode,
        date,
        timeSlot,
        message: 'Booked via nattonskillxjunior AI Chat Agent',
      });
      onBooked(seed.id, {
        appointmentId: res.appointmentId,
        parentName: parentName.trim(),
        date,
        timeSlot,
        mode,
        email: email.trim(),
        phone: phone.trim(),
      });
    } catch (err) {
      setErrMsg(err instanceof Error ? err.message : 'Unable to book this slot right now.');
      void fetchBookedSlotKeysForDate(date).then(setBookedKeys);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      onSubmit={handleBook}
      className="mt-2 p-3 rounded-xl bg-[#F8FAFF] border border-[#086A9D]/25 space-y-2 text-xs"
    >
      <div className="flex items-center justify-between text-[#101641] font-bold">
        <span className="inline-flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#086A9D]" />
          Quick Appointment Booking
        </span>
        <span className="text-[10px] font-semibold text-[#086A9D]">{seed.initialTopic}</span>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Date</label>
          <input
            type="date"
            required
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
          />
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Mode</label>
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as 'Online' | 'Offline')}
            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
          >
            <option value="Online">Online</option>
            <option value="Offline">Offline (Center)</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Time Slot</label>
          <select
            value={timeSlot}
            onChange={(e) => setTimeSlot(e.target.value)}
            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
          >
            {availableSlotsList.map((s) => {
              const taken = bookedKeys.includes(makeSlotKey(date, s, mode));
              return (
                <option key={s} value={s} disabled={taken}>
                  {s}{taken ? ' (Booked)' : ''}
                </option>
              );
            })}
          </select>
        </div>
        <div>
          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Class / Role</label>
          <select
            value={studentClass}
            onChange={(e) => setStudentClass(e.target.value)}
            className="w-full px-2 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
          >
            {['Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12', 'Educator / Teacher'].map((cls) => (
              <option key={cls} value={cls}>{cls}</option>
            ))}
          </select>
        </div>
      </div>

      <input
        type="text"
        required
        value={parentName}
        onChange={(e) => setParentName(e.target.value)}
        placeholder="Parent / Full Name *"
        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
      />
      <div className="grid grid-cols-2 gap-1.5">
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="Phone / WhatsApp *"
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
        />
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email Address *"
          className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-[#101641]"
        />
      </div>

      {errMsg && <div className="text-[11px] text-rose-700 font-semibold">{errMsg}</div>}

      <button
        type="submit"
        disabled={busy}
        className="w-full py-2 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white font-semibold transition-colors disabled:opacity-60"
      >
        {busy ? 'Confirming Appointment...' : 'Confirm Appointment'}
      </button>
    </form>
  );
}

export function AiFaqWidget() {
  const location = useLocation();
  const navigate = useNavigate();
  const { firebaseUser, account } = useAuth();
  const requesterUid = firebaseUser?.uid || account?.uid || 'public_guest';
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [courses, setCourses] = useState<Course[]>(SEED_COURSES);
  const [faqs, setFaqs] = useState<FaqItem[]>(SEED_FAQS);
  const [events, setEvents] = useState<JuniorEvent[]>(SEED_EVENTS);
  const [slotConfig, setSlotConfig] = useState<SlotConfig>(DEFAULT_SLOT_CONFIG);
  const [dynamicQuestions, setDynamicQuestions] = useState<string[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      text: 'Hello! I am the nattonskillxjunior AI Agent. Ask me anything about Class 4–12 AI Explorer & Creator, AI for Teachers, or ask me to book an appointment for any date!',
      pages: [
        { label: 'Explore Courses', path: '/courses' },
        { label: 'Book Free Demo', path: '/book-demo' },
      ],
    },
  ]);

  useEffect(() => {
    if (!open) return;
    void Promise.all([
      fetchPublishedCourses(),
      fetchFaqs(),
      fetchEvents(),
      fetchCmsSetting<SlotConfig>('slot_config', DEFAULT_SLOT_CONFIG),
    ]).then(([loadedCourses, loadedFaqs, loadedEvents, loadedSlots]) => {
      if (loadedCourses.length > 0) setCourses(loadedCourses);
      if (loadedFaqs.length > 0) setFaqs(loadedFaqs);
      if (loadedEvents.length > 0) setEvents(loadedEvents);
      if (loadedSlots?.slots?.length) setSlotConfig(loadedSlots);
    });
  }, [open]);

  useEffect(() => {
    if (open) {
      scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  // Compute route-aware dynamic website questions from live FAQs & courses
  const routeSuggestions = useMemo(() => {
    if (dynamicQuestions.length > 0) return dynamicQuestions;
    const path = location.pathname;
    const suggestions: string[] = [];

    if (path.includes('ai-for-teachers') || path.includes('schools') || path.includes('teacher-login')) {
      suggestions.push('How can teachers or schools enquire about AI for Teachers?');
      suggestions.push('Book an appointment on 20 Dec 2026');
    } else if (path.includes('playground')) {
      suggestions.push('How do the Playground labs connect to real NATTON SkillX Junior courses?');
      suggestions.push('Does the Interactive Playground require installing Python or extra software?');
    } else if (path.includes('courses')) {
      suggestions.push('How does the unified AI Explorer & Creator track adapt from Class 4 to Class 12?');
      suggestions.push('What are the class timings, modes, and fees?');
    } else if (path.includes('admission') || path.includes('book-demo')) {
      suggestions.push('What happens immediately after submitting the online admission form?');
      suggestions.push('Book an appointment on 20 Dec 2026');
    } else {
      suggestions.push('Who can join NATTON SkillX Junior programs?');
      suggestions.push('Book an appointment on 20 Dec 2026');
    }

    const liveFaqExtra = faqs.find((f) => !suggestions.includes(f.question));
    if (liveFaqExtra && suggestions.length < 3) {
      suggestions.push(liveFaqExtra.question);
    }
    return suggestions.slice(0, 3);
  }, [dynamicQuestions, faqs, location.pathname]);

  const buildLocalGroundedFallback = (q: string): {
    answer: string;
    suggestedQuestions: string[];
    recommendedPages: RecommendedPageLink[];
  } => {
    const lower = q.toLowerCase();

    if (lower.includes('teacher') && (lower.includes('price') || lower.includes('fee') || lower.includes('cost') || lower.includes('enquir') || lower.includes('apply'))) {
      return {
        answer:
          'AI for Teachers does not display a fixed fee online—it is offered as a customized faculty & institutional program aligned with NEP 2020. Click Contact Us below to message our academic team for school or educator batches.',
        suggestedQuestions: [
          'How can schools organize a Free AI Awareness Workshop?',
          'Where is the Teacher Portal login?',
          'Book an appointment on 20 Dec 2026',
        ],
        recommendedPages: [
          { label: 'Contact Us for AI for Teachers', path: '/contact?subject=AI+for+Teachers+Program' },
          { label: 'AI for Teachers Syllabus', path: '/courses/ai-for-teachers' },
        ],
      };
    }

    if (lower.includes('teacher portal') || lower.includes('faculty login')) {
      return {
        answer:
          'Educators have a dedicated Teacher Portal sign-in page at /teacher-login where invited faculty can manage attendance, quizzes, lessons, and student reviews.',
        suggestedQuestions: [
          'How can teachers or schools enquire about AI for Teachers?',
          'Who can join NATTON SkillX Junior programs?',
          'What learning device does my child need?',
        ],
        recommendedPages: [
          { label: 'Teacher Portal Login', path: '/teacher-login' },
          { label: 'Schools Partnership', path: '/schools' },
        ],
      };
    }

    const tokens = lower.split(/\W+/).filter((t) => t.length >= 3);
    let bestFaq: FaqItem | null = null;
    let bestScore = 0;
    for (const f of faqs) {
      const hay = `${f.question} ${f.answer} ${f.category}`.toLowerCase();
      const score = tokens.reduce((acc, tok) => acc + (hay.includes(tok) ? 1 : 0), 0);
      if (score > bestScore) {
        bestScore = score;
        bestFaq = f;
      }
    }

    const matchedCourse = courses.find(
      (c) =>
        lower.includes(c.program.toLowerCase()) ||
        lower.includes(c.title.toLowerCase()) ||
        tokens.some((tok) => c.title.toLowerCase().includes(tok)),
    );

    const matchedPages = WEBSITE_PAGE_DIRECTORY.filter((p) =>
      tokens.some((tok) => `${p.label} ${p.keywords}`.toLowerCase().includes(tok)),
    ).slice(0, 2);

    let answer = bestFaq
      ? bestFaq.answer
      : matchedCourse
        ? `${matchedCourse.title} (${matchedCourse.targetClass}, ${matchedCourse.mode}): ${matchedCourse.summary}`
        : `We offer the unified AI Explorer & Creator track (Class 4–12, Weekday Online ₹1,999 & Weekend Offline ₹999 at Hubballi & Bengaluru) plus AI for Teachers workshops. Call ${BRAND_CONTACT.phone} or ask me to book an appointment!`;

    if (bestFaq && matchedCourse && !bestFaq.answer.includes(matchedCourse.title)) {
      answer = `${bestFaq.answer}`;
    }

    const relatedFaqs = faqs
      .filter((f) => f.id !== bestFaq?.id)
      .slice(0, 3)
      .map((f) => f.question);

    const fallbackPages: RecommendedPageLink[] =
      matchedPages.length > 0
        ? matchedPages.map((p) => ({ label: p.label, path: p.path }))
        : [
            { label: 'Browse Courses', path: '/courses' },
            { label: 'Book Free Demo', path: '/book-demo' },
          ];

    return {
      answer,
      suggestedQuestions: relatedFaqs,
      recommendedPages: fallbackPages,
    };
  };

  const handleBookingCompleted = (formId: string, receipt: BookingReceipt) => {
    setMessages((prev) =>
      prev.map((msg) =>
        msg.bookingForm?.id === formId
          ? {
              ...msg,
              text: `Appointment confirmed for ${receipt.parentName}! It has been saved to the Admin Dashboard and synced across all devices.`,
              bookingForm: undefined,
              bookingReceipt: receipt,
            }
          : msg,
      ),
    );
  };

  const askQuestion = async (rawQuestion: string) => {
    const q = rawQuestion.trim();
    if (!q || loading) return;

    setMessages((prev) => [...prev, { role: 'user', text: q }]);
    setInput('');

    // Check if user requested an appointment / consultation booking
    const bookingIntent = detectAppointmentIntent(q);
    if (bookingIntent) {
      const formId = `chat_book_${Date.now()}`;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: `Sure! Here is a quick appointment form pre-filled for ${bookingIntent.date}. Submit your details below and we will reserve your slot immediately:`,
          bookingForm: {
            id: formId,
            initialDate: bookingIntent.date,
            initialMode: bookingIntent.mode,
            initialTopic: bookingIntent.topic,
          },
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const res = await apiFetch<{
        answer: string;
        suggestedQuestions?: string[];
        recommendedPages?: RecommendedPageLink[];
      }>('/api/ai/faq-chat', {
        method: 'POST',
        body: JSON.stringify({
          question: q,
          currentRoute: location.pathname,
          context: {
            contact: BRAND_CONTACT,
            pricingPlans: DEFAULT_PRICING_PLANS,
            pages: WEBSITE_PAGE_DIRECTORY.map((p) => ({ label: p.label, path: p.path })),
            courses: courses.map((c) => ({
              title: c.title,
              slug: c.slug,
              targetClass: c.targetClass,
              mode: c.mode,
              feeNote:
                c.program === 'AI for Teachers'
                  ? 'Custom inquiry via /contact?subject=AI+for+Teachers+Program (no fixed fee displayed)'
                  : `₹${c.feeAmount} (${c.billingPeriod})`,
              isDraftProposal: c.isDraftProposal,
            })),
            events: events.map((ev) => ({
              title: ev.title,
              mode: ev.mode,
              location: ev.location,
            })),
            faqs: faqs.slice(0, 20).map((f) => ({
              question: f.question,
              answer: f.answer,
              category: f.category,
            })),
          },
        }),
      });
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res.answer,
          pages: res.recommendedPages,
        },
      ]);
      if (res.suggestedQuestions && res.suggestedQuestions.length > 0) {
        setDynamicQuestions(res.suggestedQuestions.slice(0, 3));
      }
    } catch {
      const fallback = buildLocalGroundedFallback(q);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: fallback.answer,
          pages: fallback.recommendedPages,
        },
      ]);
      if (fallback.suggestedQuestions.length > 0) {
        setDynamicQuestions(fallback.suggestedQuestions);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void askQuestion(input);
  };

  return (
    <div className="fixed bottom-4 right-4 sm:bottom-5 sm:right-5 z-40">
      {open ? (
        <div className="w-[min(94vw,400px)] bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[min(85vh,600px)]">
          <div className="bg-gradient-to-r from-[#101641] via-[#086A9D] to-[#101641] text-white px-4 py-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="bg-white rounded-lg px-1.5 py-1 shrink-0">
                <img
                  src={OFFICIAL_LOGO_URL}
                  alt="nattonskillxjunior"
                  className="h-6 w-auto object-contain"
                  referrerPolicy="no-referrer"
                />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold flex items-center gap-1.5 truncate font-['Fredoka',sans-serif]">
                  <span>nattonskillxjunior</span>
                  <Sparkles className="w-3.5 h-3.5 text-[#F5CB36] shrink-0" />
                </div>
                <div className="text-[11px] text-slate-200 truncate">
                  AI Agent · Live Answers &amp; Booking
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close nattonskillxjunior AI Agent"
              className="p-1.5 rounded-lg hover:bg-white/10 text-slate-100 shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F8FAFF]">
            {messages.map((m, idx) => (
              <div key={idx} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed space-y-2 ${
                    m.role === 'user'
                      ? 'bg-[#086A9D] text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  <p>{m.text}</p>

                  {m.role === 'assistant' && m.bookingForm && (
                    <ChatAppointmentForm
                      seed={m.bookingForm}
                      slotConfig={slotConfig}
                      requesterUid={requesterUid}
                      onBooked={handleBookingCompleted}
                    />
                  )}

                  {m.role === 'assistant' && m.bookingReceipt && (
                    <div className="mt-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-emerald-800">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>Slot Reserved &amp; Stored</span>
                      </div>
                      <div className="font-mono text-[11px] text-emerald-700">
                        ID: {m.bookingReceipt.appointmentId}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium">
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" /> {m.bookingReceipt.date}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" /> {m.bookingReceipt.timeSlot}
                        </span>
                        <span>({m.bookingReceipt.mode})</span>
                      </div>
                    </div>
                  )}

                  {m.role === 'assistant' && m.pages && m.pages.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {m.pages.map((pg) => (
                        <button
                          key={pg.path}
                          type="button"
                          onClick={() => {
                            setOpen(false);
                            navigate(pg.path);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FFFBF2] border border-amber-200 text-[#F47B20] hover:bg-[#F47B20] hover:text-white text-xs font-semibold transition-colors"
                        >
                          <span>{pg.label}</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="text-xs text-[#086A9D] font-medium px-1">
                nattonskillxjunior AI Agent is checking live courses &amp; FAQs...
              </div>
            )}

            {/* Dynamic Clickable Website Questions */}
            {!loading && routeSuggestions.length > 0 && (
              <div className="pt-1 space-y-1.5">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-0.5">
                  Suggested Questions &amp; Quick Booking
                </div>
                <div className="flex flex-col gap-1.5">
                  {routeSuggestions.map((sq) => (
                    <button
                      key={sq}
                      type="button"
                      onClick={() => void askQuestion(sq)}
                      className="text-left text-xs px-3 py-2 rounded-xl bg-white border border-slate-200 hover:border-[#086A9D] hover:bg-[#F0FAFF] text-[#101641] font-medium transition-colors"
                    >
                      {sq}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div ref={scrollEndRef} />
          </div>

          <form onSubmit={handleSubmit} className="p-3 bg-white border-t border-slate-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask a question or book an appointment..."
              className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-[#086A9D]"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Send question"
              className="p-2.5 rounded-xl bg-[#F47B20] text-white hover:bg-[#e06a14] disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-[#101641] text-white shadow-xl hover:bg-[#086A9D] transition-colors border border-white/15"
          aria-label="Open nattonskillxjunior AI Agent"
        >
          <span className="bg-white rounded-lg p-1 shrink-0">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="nattonskillxjunior"
              className="h-5 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
          </span>
          <MessageCircle className="w-4 h-4 text-[#35C5E6] shrink-0" />
          <span className="text-sm font-bold whitespace-nowrap font-['Fredoka',sans-serif]">
            nattonskillxjunior
          </span>
        </button>
      )}
    </div>
  );
}
