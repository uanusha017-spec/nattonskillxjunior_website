import { useEffect, useState } from 'react';
import { Calendar, MapPin, Users } from 'lucide-react';
import { PageFaqSection } from '../components/PageFaqSection.tsx';
import { PageHeroCarousel } from '../components/PageHeroCarousel.tsx';
import { PAGE_HERO_SLIDES, SEED_EVENTS } from '../data/seedCatalog.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { fetchEvents, registerForEventAtomic } from '../services/firestoreService.ts';
import type { JuniorEvent } from '../types/platform.ts';

export function EventsPage() {
  const { firebaseUser } = useAuth();
  const [events, setEvents] = useState<JuniorEvent[]>(SEED_EVENTS);
  const [modeFilter, setModeFilter] = useState('All');
  const [selectedEvent, setSelectedEvent] = useState<JuniorEvent | null>(null);

  const [participantName, setParticipantName] = useState('');
  const [parentOrContactName, setParentOrContactName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [studentClass, setStudentClass] = useState('Class 6');
  const [schoolName, setSchoolName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{ id: string; status: string } | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    void fetchEvents().then(setEvents);
  }, []);

  const filtered = events.filter((e) => modeFilter === 'All' || e.mode === modeFilter);
  const spotlight = filtered[0] || events[0];

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    setError('');
    setSubmitting(true);
    try {
      const res = await registerForEventAtomic({
        eventId: selectedEvent.id,
        eventTitle: selectedEvent.title,
        registrantUid: firebaseUser?.uid || 'public_guest',
        participantName,
        parentOrContactName,
        email,
        phone,
        studentClass,
        schoolName,
      });
      setConfirmation({ id: res.registrationId, status: res.status });
      void fetchEvents().then(setEvents);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white">
      <PageHeroCarousel
        eyebrow="Events & Workshops"
        title="Upcoming Junior Events & Webinars"
        subtitle="Join live AI awareness sessions, interactive trial workshops, and school showcases led by NATTON SkillX Junior mentors."
        slides={PAGE_HERO_SLIDES.events}
        initialSlideIndex={0}
      />

      {spotlight && (
        <section className="bg-[#101641] text-white border-b border-white/10">
          <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1.5">
              <div className="text-xs font-semibold tracking-wider text-[#35C5E6] uppercase">
                Featured Next Session · {spotlight.mode}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold">{spotlight.title}</h2>
              <p className="text-xs sm:text-sm text-slate-300">
                {spotlight.startDateTime} · {spotlight.location} ·{' '}
                <span className="tabular-nums">
                  {Math.max(spotlight.capacity - spotlight.registeredCount, 0)} seats remaining
                </span>
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedEvent(spotlight);
                setConfirmation(null);
                setError('');
              }}
              className="px-6 py-3 rounded-xl bg-[#F47B20] hover:bg-[#e06a14] text-white text-sm font-semibold whitespace-nowrap shrink-0 transition-colors"
            >
              Quick Reserve Seat
            </button>
          </div>
        </section>
      )}

      <div className="max-w-7xl mx-auto px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <h2 className="text-2xl font-bold text-[#101641]">Browse Scheduled Sessions</h2>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit">
            {['All', 'Online', 'Offline', 'Hybrid'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setModeFilter(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  modeFilter === m ? 'bg-white text-[#101641] shadow-sm' : 'text-slate-600'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {filtered.map((ev) => {
            const seatsLeft = Math.max(ev.capacity - ev.registeredCount, 0);
            return (
              <div key={ev.id} className="bg-[#F8FAFF] rounded-3xl border border-slate-200 overflow-hidden flex flex-col justify-between">
                <div>
                  {ev.featuredImageUrl && (
                    <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                      <img src={ev.featuredImageUrl} alt={ev.title} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                    </div>
                  )}
                  <div className="p-7">
                    <div className="text-xs text-slate-500 mb-2">
                      {ev.eventType} · {ev.mode} · {ev.registrationFee === 0 ? 'Free' : `₹${ev.registrationFee}`}
                    </div>
                    <h3 className="text-2xl font-bold text-[#101641] mb-2">{ev.title}</h3>
                    <p className="text-sm text-slate-600 mb-5">{ev.description}</p>
                    <div className="space-y-2 text-xs text-slate-600">
                      <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-[#086A9D]" /> {ev.startDateTime}</div>
                      <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#F47B20]" /> {ev.location}</div>
                      <div className="flex items-center gap-2 tabular-nums"><Users className="w-4 h-4 text-[#A4CF39]" /> {seatsLeft > 0 ? `${seatsLeft} seats remaining` : 'Waitlist open'}</div>
                    </div>
                  </div>
                </div>
                <div className="px-7 pb-7">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEvent(ev);
                      setConfirmation(null);
                      setError('');
                    }}
                    className="w-full py-3 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white text-sm font-semibold transition-colors"
                  >
                    {seatsLeft > 0 ? 'Register Now' : 'Join Waitlist'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {selectedEvent && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-lg w-full p-7 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-[#101641]">Register: {selectedEvent.title}</h3>
                <button type="button" onClick={() => setSelectedEvent(null)} className="text-sm text-slate-500 hover:text-slate-800">
                  Close
                </button>
              </div>

              {confirmation ? (
                <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <div className="font-bold mb-1">Registration {confirmation.status}</div>
                  <p className="text-sm">Registration ID: <span className="font-mono-data">{confirmation.id}</span></p>
                </div>
              ) : (
                <form onSubmit={handleRegister} className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Participant Name *</label>
                    <input required value={participantName} onChange={(e) => setParticipantName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1">Parent / Guardian Name</label>
                    <input value={parentOrContactName} onChange={(e) => setParentOrContactName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Email *</label>
                      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Phone *</label>
                      <input required value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">Class / Role</label>
                      <input value={studentClass} onChange={(e) => setStudentClass(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">School Name</label>
                      <input value={schoolName} onChange={(e) => setSchoolName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
                    </div>
                  </div>
                  {error && <p className="text-sm text-red-600">{error}</p>}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-[#F47B20] text-white text-sm font-semibold hover:bg-[#e06a14]"
                  >
                    {submitting ? 'Confirming...' : 'Confirm Registration'}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>

      <PageFaqSection
        categories={['Events & Webinars']}
        eyebrow="Workshops & Events Help"
        heading="Event Seat Limits & Participation Certificates"
        variant="warm-accordion"
        ctaLabel="Verify Workshop Certificate"
        ctaTo="/verify-certificate"
      />
    </div>
  );
}
