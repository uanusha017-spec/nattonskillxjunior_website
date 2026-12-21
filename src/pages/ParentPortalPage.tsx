import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { doc, serverTimestamp, setDoc, updateDoc, where } from 'firebase/firestore';
import {
  Award,
  Bell,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { db } from '../lib/firebase.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { BRAND_CONTACT, OFFICIAL_LOGO_URL } from '../data/seedCatalog.ts';
import {
  apiFetch,
  downloadAdmissionLetterPdf,
  downloadCertificatePdf,
  downloadPaymentReceiptPdf,
  fetchScopedDocs,
  makeDocId,
} from '../services/firestoreService.ts';
import type {
  Admission,
  Appointment,
  CertificateRecord,
  Enrollment,
  EventRegistration,
  PaymentRecord,
} from '../types/platform.ts';

interface ConsentRecordDoc {
  id: string;
  studentName: string;
  guardianName: string;
  guardianEmail: string;
  consentType: 'admission' | 'media_publication' | 'account_activation' | 'deletion_request';
  granted: boolean;
}

interface NotificationDoc {
  id: string;
  title: string;
  body: string;
  read: boolean;
}

export function ParentPortalPage() {
  const { firebaseUser, account, logout } = useAuth();
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [certificates, setCertificates] = useState<CertificateRecord[]>([]);
  const [eventRegs, setEventRegs] = useState<EventRegistration[]>([]);
  const [consents, setConsents] = useState<ConsentRecordDoc[]>([]);
  const [notifications, setNotifications] = useState<NotificationDoc[]>([]);
  const [razorpayConfigured, setRazorpayConfigured] = useState(false);
  const [razorpayKeyId, setRazorpayKeyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');

  // Consent / deletion request state
  const [consentStudentName, setConsentStudentName] = useState('');
  const [consentType, setConsentType] = useState<'media_publication' | 'deletion_request'>('media_publication');

  useEffect(() => {
    void apiFetch<{ configured: boolean; keyId: string | null }>('/api/payments/config')
      .then((res) => {
        setRazorpayConfigured(res.configured);
        setRazorpayKeyId(res.keyId);
      })
      .catch(() => {});
  }, []);

  const loadData = async () => {
    if (!firebaseUser) return;
    setLoading(true);
    try {
      const [adms, enrs, appts, pays, certs, evs, cns, ntfs] = await Promise.all([
        fetchScopedDocs<Admission>('admissions', [where('applicantUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<Enrollment>('enrollments', [where('parentUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<Appointment>('appointments', [where('requesterUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<PaymentRecord>('payments', [where('payerUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<CertificateRecord>('certificates', [where('recipientUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<EventRegistration>('event_registrations', [where('registrantUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<ConsentRecordDoc>('consent_records', [where('userUid', '==', firebaseUser.uid)]),
        fetchScopedDocs<NotificationDoc>('notifications', [where('recipientUid', '==', firebaseUser.uid)]),
      ]);
      setAdmissions(adms);
      setEnrollments(enrs);
      setAppointments(appts);
      setPayments(pays);
      setCertificates(certs);
      setEventRegs(evs);
      setConsents(cns);
      setNotifications(ntfs);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [firebaseUser?.uid]);

  const handleCancelAppointment = async (appt: Appointment) => {
    await updateDoc(doc(db, 'appointments', appt.id), {
      status: 'Cancelled',
      updatedAt: serverTimestamp(),
    });
    setAppointments((prev) => prev.map((a) => (a.id === appt.id ? { ...a, status: 'Cancelled' } : a)));
    setStatusMsg('Appointment cancelled.');
  };

  const handlePayFee = async (adm: Admission) => {
    if (!firebaseUser) return;
    if (!razorpayConfigured || !razorpayKeyId) {
      setStatusMsg(
        `Online Razorpay checkout is not configured yet. Please complete UPI/Bank/Center payment and share Application ID ${adm.applicationId} with ${BRAND_CONTACT.phone} so our accountant can record your official receipt.`,
      );
      return;
    }
    const feeInr = adm.mode === 'Offline' ? 999 : 1999;
    try {
      const { order } = await apiFetch<{ order: { id: string; amount: number; currency: string } }>(
        '/api/payments/create-order',
        {
          method: 'POST',
          body: JSON.stringify({ amountInr: feeInr, receipt: adm.applicationId }),
        },
      );
      const payId = makeDocId('pay');
      await setDoc(doc(db, 'payments', payId), {
        payerUid: firebaseUser.uid,
        admissionId: adm.id,
        studentName: adm.studentName,
        courseTitle: adm.courseTitle,
        amount: feeInr,
        currency: 'INR',
        method: 'Razorpay',
        gatewayOrderId: order.id,
        invoiceNumber: `INV-${Date.now()}`,
        status: 'Created',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(`Razorpay order ${order.id} created cleanly. Launch Razorpay widget when enabled on your domain.`);
      await loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to initiate payment.');
    }
  };

  const handleSubmitConsentOrDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !account) return;
    const id = makeDocId('cns');
    await setDoc(doc(db, 'consent_records', id), {
      userUid: firebaseUser.uid,
      studentName: consentStudentName.trim(),
      guardianName: account.displayName,
      guardianEmail: account.email,
      consentType,
      granted: consentType === 'media_publication',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    setConsentStudentName('');
    setStatusMsg(
      consentType === 'deletion_request'
        ? 'Account & student data deletion request logged for Admin review.'
        : 'Media consent preference recorded.',
    );
    await loadData();
  };

  return (
    <div className="min-h-screen bg-[#F8FAFF] text-[#334155]">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-20 sm:h-24 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link to="/">
              <img src={OFFICIAL_LOGO_URL} alt="NATTON SkillX Junior" className="h-14 sm:h-16 w-auto object-contain" referrerPolicy="no-referrer" />
            </Link>
            <span className="text-xs font-semibold uppercase tracking-wider text-[#086A9D] hidden sm:inline">
              Parent & Guardian Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/admission" className="px-3 py-1.5 rounded-xl bg-[#086A9D] text-white text-xs font-semibold">
              + New Admission
            </Link>
            <Link to="/book-demo" className="px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#101641]">
              Book Consultation
            </Link>
            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-[#101641]"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#086A9D] mb-1">
              Family Overview
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#101641] font-['Fredoka',sans-serif]">
              Welcome, {account?.displayName}
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Track admissions, download fee receipts & letters, monitor course progress, and manage child safety consent.
            </p>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-2xl bg-[#F8FAFF] border border-slate-200">
              <div className="text-lg font-bold text-[#101641] tabular-nums">{admissions.length}</div>
              <div className="text-[11px] text-slate-500">Applications</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#F8FAFF] border border-slate-200">
              <div className="text-lg font-bold text-[#086A9D] tabular-nums">{enrollments.length}</div>
              <div className="text-[11px] text-slate-500">Enrollments</div>
            </div>
            <div className="p-3 rounded-2xl bg-[#F8FAFF] border border-slate-200">
              <div className="text-lg font-bold text-[#F47B20] tabular-nums">{appointments.length}</div>
              <div className="text-[11px] text-slate-500">Bookings</div>
            </div>
          </div>
        </div>

        {statusMsg && (
          <div className="p-4 rounded-2xl bg-sky-50 border border-sky-200 text-sm text-[#101641] flex items-center justify-between gap-4">
            <span>{statusMsg}</span>
            <button type="button" onClick={() => setStatusMsg('')} className="text-xs font-semibold underline shrink-0">
              Close
            </button>
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-600">
            Loading parent records...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Admissions */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-[#086A9D]" />
                Admission Applications
              </h2>
              {admissions.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No applications submitted yet. <Link to="/admission" className="text-[#086A9D] font-semibold underline">Apply online</Link>.
                </p>
              ) : (
                admissions.map((adm) => (
                  <div key={adm.id} className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#086A9D]">{adm.applicationId}</span>
                        <h3 className="font-bold text-[#101641]">{adm.studentName} — {adm.courseTitle}</h3>
                      </div>
                      <span className="text-xs font-semibold text-[#101641]">
                        {adm.status} · Payment: {adm.paymentStatus}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => downloadAdmissionLetterPdf(adm)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-[#101641]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Admission Letter PDF
                      </button>
                      {adm.paymentStatus === 'Unpaid' && (
                        <button
                          type="button"
                          onClick={() => void handlePayFee(adm)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          Proceed to Fee Payment
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Child Progress */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#A4CF39]" />
                Linked Student Progress
              </h2>
              {enrollments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Student enrollments linked to your parent account appear here once activated.
                </p>
              ) : (
                enrollments.map((e) => (
                  <div key={e.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2">
                    <div className="flex justify-between text-sm font-bold text-[#101641]">
                      <span>{e.studentName}</span>
                      <span className="tabular-nums">{e.progressPercent}%</span>
                    </div>
                    <div className="text-xs text-slate-600">{e.courseTitle} · {e.stars} stars</div>
                    <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full bg-[#35C5E6]" style={{ width: `${e.progressPercent}%` }} />
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Appointments & Events */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <Calendar className="w-5 h-5 text-[#F47B20]" />
                Booked Consultations & Events
              </h2>
              {appointments.map((appt) => (
                <div key={appt.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="font-bold text-[#101641]">{appt.date} at {appt.timeSlot} ({appt.mode})</div>
                    <div className="text-slate-600">{appt.appointmentType} · Status: {appt.status}</div>
                    {appt.meetingLink && (
                      <a href={appt.meetingLink} target="_blank" rel="noopener noreferrer" className="text-[#086A9D] font-semibold underline">
                        Join Video Link →
                      </a>
                    )}
                  </div>
                  {(appt.status === 'Pending' || appt.status === 'Confirmed') && (
                    <button
                      type="button"
                      onClick={() => void handleCancelAppointment(appt)}
                      className="text-rose-600 font-semibold hover:underline"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              ))}
              {eventRegs.map((ev) => (
                <div key={ev.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs">
                  <div className="font-bold text-[#101641]">{ev.eventTitle}</div>
                  <div className="text-slate-600">Participant: {ev.participantName} · Status: {ev.status}</div>
                </div>
              ))}
              {appointments.length === 0 && eventRegs.length === 0 && (
                <p className="text-sm text-slate-500">No consultation bookings or event registrations yet.</p>
              )}
            </div>

            {/* Payments & Receipts */}
            <div className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#086A9D]" />
                Payments & Official Receipts
              </h2>
              {payments.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No fee transactions recorded yet. Support: {BRAND_CONTACT.phone}.
                </p>
              ) : (
                payments.map((pay) => (
                  <div key={pay.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <div className="font-bold text-[#101641]">{pay.invoiceNumber} · ₹{pay.amount.toLocaleString('en-IN')}</div>
                      <div className="text-slate-600">{pay.studentName} · {pay.method} · {pay.status}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => downloadPaymentReceiptPdf(pay)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#101641] text-white font-semibold"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Receipt PDF
                    </button>
                  </div>
                ))
              )}

              {certificates.length > 0 && (
                <div className="pt-3 border-t border-slate-100 space-y-2">
                  <h3 className="text-sm font-bold text-[#101641] flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-[#F5CB36]" />
                    Certificates
                  </h3>
                  {certificates.map((c) => (
                    <div key={c.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50">
                      <span>{c.recipientName} — {c.title}</span>
                      <button type="button" onClick={() => downloadCertificatePdf(c)} className="text-[#086A9D] font-semibold">
                        Download PDF
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Child Privacy Consent & Account Deletion Request */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#086A9D]" />
                Guardian Consent & Child Data Controls
              </h2>
              <form onSubmit={handleSubmitConsentOrDeletion} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={consentStudentName}
                    onChange={(e) => setConsentStudentName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1">Request Type</label>
                  <select
                    value={consentType}
                    onChange={(e) => setConsentType(e.target.value as 'media_publication' | 'deletion_request')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs bg-white"
                  >
                    <option value="media_publication">Grant Project Showcase Consent</option>
                    <option value="deletion_request">Request Child Data Deletion</option>
                  </select>
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#101641] text-white text-xs font-semibold">
                  Submit Record
                </button>
              </form>
              {consents.length > 0 && (
                <div className="space-y-1.5 text-xs text-slate-600 pt-2">
                  {consents.map((c) => (
                    <div key={c.id} className="p-2.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex justify-between">
                      <span>{c.studentName} — {c.consentType}</span>
                      <span className="font-semibold text-[#101641]">{c.granted ? 'Granted' : 'Logged'}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Notifications */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#101641] flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#F47B20]" />
                Notifications
              </h2>
              {notifications.length === 0 ? (
                <p className="text-sm text-slate-500">No new alerts.</p>
              ) : (
                notifications.map((n) => (
                  <div key={n.id} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs flex justify-between gap-3">
                    <div>
                      <div className="font-bold text-[#101641]">{n.title}</div>
                      <div className="text-slate-600">{n.body}</div>
                    </div>
                    {!n.read && (
                      <button
                        type="button"
                        onClick={async () => {
                          await updateDoc(doc(db, 'notifications', n.id), { read: true });
                          setNotifications((p) => p.map((x) => (x.id === n.id ? { ...x, read: true } : x)));
                        }}
                        className="text-[#086A9D] font-semibold shrink-0"
                      >
                        Read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
