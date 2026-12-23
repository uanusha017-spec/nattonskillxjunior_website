import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  BarChart3,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileText,
  Globe,
  Layers,
  LogOut,
  Menu,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext.tsx';
import {
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_CURRICULUM_CATEGORIES,
  DEFAULT_PRICING_PLANS,
  DEFAULT_SEO_SETTINGS,
  DEFAULT_SLOT_CONFIG,
  OFFICIAL_LOGO_URL,
} from '../data/seedCatalog.ts';
import {
  apiFetch,
  bookAppointmentAtomic,
  createNotification,
  createOrUpdateDoc,
  downloadAdmissionLetterPdf,
  downloadPaymentReceiptPdf,
  fetchAdminServerSync,
  fetchAllEnrollmentsForStaff,
  fetchAllProjects,
  fetchAllStaffUsers,
  fetchAllTestimonials,
  fetchAppointments,
  fetchBatches,
  fetchBlogs,
  fetchCmsSetting,
  fetchEnquiries,
  fetchEventRegistrations,
  fetchEvents,
  fetchFaqs,
  fetchPayments,
  fetchPublishedCourses,
  fetchPublishedMedia,
  fetchSchoolPartnerships,
  fetchScopedDocs,
  fetchStaffInvites,
  getSortTime,
  logAuditEvent,
  makeDocId,
  mergeCatalogRecords,
  removeDoc,
  saveCmsSetting,
  submitAdmission,
  submitEnquiry,
  submitSchoolPartnership,
  syncLocalServerToFirestore,
} from '../services/firestoreService.ts';
import { AdminAnalyticsPanel } from '../components/admin/AdminAnalyticsPanel.tsx';
import { AdminCmsAndCatalogPanel } from '../components/admin/AdminCmsAndCatalogPanel.tsx';
import { AdminLeadCrmPanel } from '../components/admin/AdminLeadCrmPanel.tsx';
import { AdminSeoPanel } from '../components/admin/AdminSeoPanel.tsx';
import type {
  Admission,
  Appointment,
  Batch,
  BlogPost,
  Course,
  Enquiry,
  Enrollment,
  EventRegistration,
  FaqItem,
  JuniorEvent,
  MediaFile,
  PaymentRecord,
  PipelineStage,
  PricingPlanConfig,
  SchoolPartnership,
  SeoSettingsConfig,
  SlotConfig,
  StaffInvite,
  StudentProject,
  Testimonial,
  UserAccount,
  UserRole,
} from '../types/platform.ts';

type AdminTab =
  | 'analytics'
  | 'cms'
  | 'seo'
  | 'admissions'
  | 'users'
  | 'appointments'
  | 'events'
  | 'enquiries'
  | 'payments'
  | 'schools'
  | 'audit';

interface AuditLogDoc {
  id: string;
  actorEmail: string;
  action: string;
  targetCollection: string;
  targetId: string;
  details?: string;
}

export function AdminDashboardPage() {
  const { firebaseUser, firebaseLinked, account, isAdmin, signInWithGoogle, logout } = useAuth();
  const role = account?.role || 'admin';

  const allTabs: { id: AdminTab; label: string; accent: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'analytics', label: 'nattonskillxjunior Overview', accent: '#35C5E6', Icon: BarChart3 },
    { id: 'cms', label: 'CMS, Courses & Blogs', accent: '#F47B20', Icon: Layers },
    { id: 'seo', label: 'SEO & Meta', accent: '#6366F1', Icon: Globe },
    { id: 'admissions', label: 'Admissions', accent: '#A4CF39', Icon: UserCheck },
    { id: 'enquiries', label: 'Lead CRM', accent: '#F5CB36', Icon: MessageSquare },
    { id: 'appointments', label: 'Appointments & Slots', accent: '#EC4899', Icon: Calendar },
    { id: 'events', label: 'Events & Workshops', accent: '#F15B40', Icon: Sparkles },
    { id: 'payments', label: 'Payments & Invoices', accent: '#10B981', Icon: CreditCard },
    { id: 'schools', label: 'School Partnerships', accent: '#60A5FA', Icon: Building2 },
    { id: 'users', label: 'Users & Staff Invites', accent: '#C084FC', Icon: Users },
    { id: 'audit', label: 'Audit & Integrations', accent: '#2DD4BF', Icon: ShieldCheck },
  ];

  const allowedTabs = allTabs.filter((item) => {
    if (role === 'super_admin' || role === 'admin') return true;
    if (role === 'course_coordinator') return ['analytics', 'cms', 'admissions', 'appointments', 'events'].includes(item.id);
    if (role === 'counsellor') return ['admissions', 'appointments', 'enquiries'].includes(item.id);
    if (role === 'content_editor') return ['cms', 'seo', 'events'].includes(item.id);
    if (role === 'accountant') return ['admissions', 'payments'].includes(item.id);
    if (role === 'school_coordinator') return ['appointments', 'events', 'enquiries', 'schools'].includes(item.id);
    return item.id === 'analytics';
  });

  const [tab, setTab] = useState<AdminTab>(allowedTabs[0]?.id || 'analytics');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toast, setToast] = useState('');
  const [needsGoogleSync, setNeedsGoogleSync] = useState(false);

  // Data collections
  const [courses, setCourses] = useState<Course[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [admissions, setAdmissions] = useState<Admission[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [invites, setInvites] = useState<StaffInvite[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [events, setEvents] = useState<JuniorEvent[]>([]);
  const [eventRegs, setEventRegs] = useState<EventRegistration[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [partnerships, setPartnerships] = useState<SchoolPartnership[]>([]);
  const [faqs, setFaqs] = useState<FaqItem[]>([]);
  const [projects, setProjects] = useState<StudentProject[]>([]);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogDoc[]>([]);
  const [slotConfig, setSlotConfig] = useState<SlotConfig>(DEFAULT_SLOT_CONFIG);
  const [pricingPlans, setPricingPlans] = useState<PricingPlanConfig[]>(DEFAULT_PRICING_PLANS);
  const [categories, setCategories] = useState(DEFAULT_CURRICULUM_CATEGORIES);
  const [announcement, setAnnouncement] = useState(DEFAULT_ANNOUNCEMENT);
  const [seoSettings, setSeoSettings] = useState<SeoSettingsConfig>(DEFAULT_SEO_SETTINGS);
  const [integrationStatus, setIntegrationStatus] = useState<Record<string, unknown>>({});

  // Admissions Create & Edit states
  const [showAdmCreate, setShowAdmCreate] = useState(false);
  const [admStudentName, setAdmStudentName] = useState('');
  const [admStudentClass, setAdmStudentClass] = useState('Class 6');
  const [admSchool, setAdmSchool] = useState('');
  const [admCity, setAdmCity] = useState('Hubballi');
  const [admParentName, setAdmParentName] = useState('');
  const [admParentEmail, setAdmParentEmail] = useState('');
  const [admParentPhone, setAdmParentPhone] = useState('');
  const [admCourseId, setAdmCourseId] = useState('course_ai_explorer_creator');
  const [admMode, setAdmMode] = useState<'Online' | 'Offline'>('Online');
  const [editingAdmId, setEditingAdmId] = useState<string | null>(null);
  const [editAdmForm, setEditAdmForm] = useState<{
    studentName: string;
    studentClass: string;
    city: string;
    mode: 'Online' | 'Offline';
    status: Admission['status'];
    paymentStatus: Admission['paymentStatus'];
    notes: string;
  }>({
    studentName: '',
    studentClass: '',
    city: '',
    mode: 'Online',
    status: 'Application Submitted',
    paymentStatus: 'Unpaid',
    notes: '',
  });

  // Appointments Create & Edit states
  const [showApptCreate, setShowApptCreate] = useState(false);
  const [apptParent, setApptParent] = useState('');
  const [apptClass, setApptClass] = useState('Class 6');
  const [apptEmail, setApptEmail] = useState('');
  const [apptPhone, setApptPhone] = useState('');
  const [apptType, setApptType] = useState('Parent Counselling & Free AI Demo');
  const [apptMode, setApptMode] = useState<'Online' | 'Offline'>('Online');
  const [apptDate, setApptDate] = useState(new Date().toISOString().slice(0, 10));
  const [apptTimeSlot, setApptTimeSlot] = useState('04:00 PM');
  const [apptMsg, setApptMsg] = useState('');
  const [editingApptId, setEditingApptId] = useState<string | null>(null);
  const [editApptForm, setEditApptForm] = useState<{
    parentName: string;
    studentClass: string;
    phone: string;
    email: string;
    meetingLink: string;
    status: Appointment['status'];
  }>({
    parentName: '',
    studentClass: '',
    phone: '',
    email: '',
    meetingLink: '',
    status: 'Pending',
  });

  // Events Create & Edit states
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState('School AI Awareness Session');
  const [evLocation, setEvLocation] = useState('Hubballi / Bengaluru / Online');
  const [evMode, setEvMode] = useState<JuniorEvent['mode']>('Hybrid');
  const [evDate, setEvDate] = useState('Upcoming Saturday, 11:00 AM IST');
  const [evCap, setEvCap] = useState(60);
  const [evDesc, setEvDesc] = useState('');
  const [evPublished, setEvPublished] = useState(true);

  // Payments Create & Edit states
  const [editingPayId, setEditingPayId] = useState<string | null>(null);
  const [payStudent, setPayStudent] = useState('');
  const [payCourse, setPayCourse] = useState('AI Explorer & Creator (Classes 4–12)');
  const [payAmount, setPayAmount] = useState(1999);
  const [payDiscount, setPayDiscount] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentRecord['method']>('UPI');
  const [payStatus, setPayStatus] = useState<PaymentRecord['status']>('Offline Approved');
  const [payPayerUid, setPayPayerUid] = useState('');

  // Schools Create & Edit states
  const [showSchoolCreate, setShowSchoolCreate] = useState(false);
  const [schName, setSchName] = useState('');
  const [schCity, setSchCity] = useState('Hubballi');
  const [schContact, setSchContact] = useState('');
  const [schEmail, setSchEmail] = useState('');
  const [schPhone, setSchPhone] = useState('');
  const [schType, setSchType] = useState<SchoolPartnership['requestType']>('AI Awareness Workshop');
  const [schStudents, setSchStudents] = useState(120);
  const [schDates, setSchDates] = useState('');
  const [schNotes, setSchNotes] = useState('');
  const [editingSchoolId, setEditingSchoolId] = useState<string | null>(null);
  const [editSchoolForm, setEditSchoolForm] = useState<{
    schoolName: string;
    city: string;
    contactPerson: string;
    email: string;
    phone: string;
    requestType: SchoolPartnership['requestType'];
    estimatedStudents: number;
    preferredDates: string;
    notes: string;
    status: SchoolPartnership['status'];
  }>({
    schoolName: '',
    city: '',
    contactPerson: '',
    email: '',
    phone: '',
    requestType: 'AI Awareness Workshop',
    estimatedStudents: 100,
    preferredDates: '',
    notes: '',
    status: 'Requested',
  });

  // Users & Invites Create & Edit states
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteName, setInviteName] = useState('');
  const [inviteRole, setInviteRole] = useState<StaffInvite['role']>('teacher');
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUserName, setEditUserName] = useState('');
  const [editUserStatus, setEditUserStatus] = useState<UserAccount['status']>('active');

  const [newSlotStr, setNewSlotStr] = useState('');
  const [newHolidayStr, setNewHolidayStr] = useState('');

  const actorUid = firebaseUser?.uid || account?.uid || 'admin_session';

  const sortNewest = <T,>(items: T[]): T[] => [...items].sort((a, b) => getSortTime(b) - getSortTime(a));

  const loadAll = async () => {
    const syncPromise = fetchAdminServerSync().catch(() => null);

    const publicLoaders: Promise<void>[] = [
      fetchPublishedCourses(true).then(setCourses),
      fetchBatches().then(setBatches),
      fetchEvents(true).then(setEvents),
      fetchBlogs(true).then(setBlogs),
      fetchFaqs(true).then(setFaqs),
      fetchPublishedMedia(true).then(setMediaFiles),
      fetchCmsSetting<SlotConfig>('slot_config', DEFAULT_SLOT_CONFIG).then(setSlotConfig),
      fetchCmsSetting<{ items: PricingPlanConfig[] }>('pricing_plans', { items: DEFAULT_PRICING_PLANS }).then((r) =>
        r.items && setPricingPlans(r.items),
      ),
      fetchCmsSetting('curriculum_categories', { items: DEFAULT_CURRICULUM_CATEGORIES }).then((r) => {
        if (r.items) {
          setCategories(
            r.items.filter(
              (c) =>
                c.id !== ['cat', 'robotics'].join('-') &&
                !c.title.toLowerCase().includes('smart technology'),
            ),
          );
        }
      }),
      fetchCmsSetting('announcement', DEFAULT_ANNOUNCEMENT).then(setAnnouncement),
      fetchCmsSetting<SeoSettingsConfig>('seo_settings', DEFAULT_SEO_SETTINGS).then(setSeoSettings),
      apiFetch<Record<string, unknown>>('/api/integrations/status')
        .then(setIntegrationStatus)
        .catch(() => {}),
    ];

    const safeFs = async <T,>(fn: () => Promise<T[]>): Promise<T[]> => {
      if (!firebaseLinked) return [];
      try {
        return await fn();
      } catch {
        return [];
      }
    };

    const canAdm = ['super_admin', 'admin', 'course_coordinator', 'counsellor', 'accountant'].includes(role);
    const canAppt = ['super_admin', 'admin', 'counsellor', 'school_coordinator', 'course_coordinator'].includes(role);
    const canEvtReg = ['super_admin', 'admin', 'content_editor', 'school_coordinator', 'course_coordinator'].includes(role);
    const canTest = ['super_admin', 'admin', 'content_editor'].includes(role);
    const canEnq = ['super_admin', 'admin', 'counsellor', 'school_coordinator'].includes(role);
    const canPay = ['super_admin', 'admin', 'accountant'].includes(role);
    const canSch = ['super_admin', 'admin', 'school_coordinator'].includes(role);

    const [
      syncSnap,
      fsAdmissions,
      fsEnrollments,
      fsAppointments,
      fsEventRegs,
      mergedProjects,
      mergedTestimonials,
      fsEnquiries,
      fsPayments,
      fsPartnerships,
      fsUsers,
      fsInvites,
      fsAuditLogs,
    ] = await Promise.all([
      syncPromise,
      canAdm ? safeFs(() => fetchScopedDocs<Admission>('admissions')) : Promise.resolve([]),
      canAdm ? safeFs(() => fetchAllEnrollmentsForStaff()) : Promise.resolve([]),
      canAppt ? safeFs(() => fetchAppointments()) : Promise.resolve([]),
      canEvtReg ? safeFs(() => fetchEventRegistrations()) : Promise.resolve([]),
      canEvtReg ? fetchAllProjects().catch(() => [] as StudentProject[]) : Promise.resolve([]),
      canTest ? fetchAllTestimonials().catch(() => [] as Testimonial[]) : Promise.resolve([]),
      canEnq ? safeFs(() => fetchEnquiries()) : Promise.resolve([]),
      canPay ? safeFs(() => fetchPayments()) : Promise.resolve([]),
      canSch ? safeFs(() => fetchSchoolPartnerships()) : Promise.resolve([]),
      isAdmin ? safeFs(() => fetchAllStaffUsers()) : Promise.resolve([]),
      isAdmin ? safeFs(() => fetchStaffInvites()) : Promise.resolve([]),
      isAdmin ? safeFs(() => fetchScopedDocs<AuditLogDoc>('audit_logs')) : Promise.resolve([]),
      ...publicLoaders.map((p) => p.catch(() => {})),
    ]);

    const sCol = syncSnap?.collections || {};
    const sDel = syncSnap?.deletedIds || {};
    const srv = <T,>(name: string): T[] => (Array.isArray(sCol[name]) ? (sCol[name] as T[]) : []);
    const del = (name: string): string[] => (Array.isArray(sDel[name]) ? sDel[name] : []);

    if (canAdm) {
      setAdmissions(sortNewest(mergeCatalogRecords([], fsAdmissions, srv<Admission>('admissions'), del('admissions'))));
      setEnrollments(sortNewest(mergeCatalogRecords([], fsEnrollments, srv<Enrollment>('enrollments'), del('enrollments'))));
    }
    if (canAppt) {
      setAppointments(sortNewest(mergeCatalogRecords([], fsAppointments, srv<Appointment>('appointments'), del('appointments'))));
    }
    if (canEvtReg) {
      setEventRegs(sortNewest(mergeCatalogRecords([], fsEventRegs, srv<EventRegistration>('event_registrations'), del('event_registrations'))));
      setProjects(mergedProjects);
    }
    if (canTest) {
      setTestimonials(mergedTestimonials);
    }
    if (canEnq) {
      setEnquiries(sortNewest(mergeCatalogRecords([], fsEnquiries, srv<Enquiry>('enquiries'), del('enquiries'))));
    }
    if (canPay) {
      setPayments(sortNewest(mergeCatalogRecords([], fsPayments, srv<PaymentRecord>('payments'), del('payments'))));
    }
    if (canSch) {
      setPartnerships(sortNewest(mergeCatalogRecords([], fsPartnerships, srv<SchoolPartnership>('school_partnerships'), del('school_partnerships'))));
    }
    if (isAdmin) {
      const normFsUsers = fsUsers.map((u) => {
        const rec = u as UserAccount & { id?: string };
        return { ...rec, id: rec.id || rec.uid, uid: rec.uid || rec.id || '' };
      });
      const normSrvUsers = srv<UserAccount & { id?: string }>('users').map((u) => ({
        ...u,
        id: u.id || u.uid,
        uid: u.uid || u.id || '',
      }));
      setUsers(mergeCatalogRecords([], normFsUsers, normSrvUsers, del('users')));
      setInvites(sortNewest(mergeCatalogRecords([], fsInvites, srv<StaffInvite>('staff_invites'), del('staff_invites'))));
      setAuditLogs(sortNewest(mergeCatalogRecords([], fsAuditLogs, srv<AuditLogDoc>('audit_logs'), del('audit_logs'))));
    }
  };

  useEffect(() => {
    void loadAll();
  }, [account?.uid, role, firebaseLinked]);

  const formatWriteError = (err: unknown): string => {
    const raw = err instanceof Error ? err.message : String(err);
    if (
      raw.includes('Unauthorized') ||
      raw.includes('Forbidden') ||
      raw.includes('Missing or insufficient permissions') ||
      raw.includes('"operationType"')
    ) {
      if (!firebaseLinked) setNeedsGoogleSync(true);
      return 'Sign in with an authorized administrator session to save changes.';
    }
    return raw || 'Unable to save changes.';
  };

  const requireLiveDb = (): boolean => {
    if (!account) {
      setToast('Please sign in with an authorized administrator session.');
      return false;
    }
    return true;
  };

  const handleConnectGoogle = async () => {
    try {
      await signInWithGoogle();
      const pushed = await syncLocalServerToFirestore();
      setNeedsGoogleSync(false);
      setToast(
        pushed > 0
          ? `Google account connected & synced ${pushed} record(s) to Cloud across all devices.`
          : 'Google account connected. Live cross-device Cloud sync is active.',
      );
      await loadAll();
    } catch (err) {
      setToast(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    }
  };

  const audit = (action: string, targetCollection: string, targetId: string, details = '') => {
    if (!account) return;
    void logAuditEvent(actorUid, account.email, action, targetCollection, targetId, details);
  };

  // ---------------- Admissions Handlers ----------------
  const handleCreateAdmission = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    const selectedCourse = courses.find((c) => c.id === admCourseId) || courses[0];
    try {
      const res = await submitAdmission({
        applicantUid: actorUid,
        studentName: admStudentName.trim(),
        studentClass: admStudentClass.trim(),
        schoolName: admSchool.trim() || 'Partner School',
        city: admCity.trim(),
        parentName: admParentName.trim(),
        parentEmail: admParentEmail.trim(),
        parentPhone: admParentPhone.trim(),
        courseId: selectedCourse?.id || admCourseId,
        courseTitle: selectedCourse?.title || 'AI Explorer & Creator',
        mode: admMode,
        guardianConsent: true,
        privacyAccepted: true,
      });
      audit('Create Admission', 'admissions', res.id, res.applicationId);
      setAdmStudentName('');
      setAdmSchool('');
      setAdmParentName('');
      setAdmParentEmail('');
      setAdmParentPhone('');
      setShowAdmCreate(false);
      setToast(`Created admission ${res.applicationId}.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleSaveAdmissionEdit = async (e: React.FormEvent, adm: Admission) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      await createOrUpdateDoc(
        'admissions',
        adm.id,
        {
          studentName: editAdmForm.studentName.trim(),
          studentClass: editAdmForm.studentClass.trim(),
          city: editAdmForm.city.trim(),
          mode: editAdmForm.mode,
          status: editAdmForm.status,
          paymentStatus: editAdmForm.paymentStatus,
          notes: editAdmForm.notes.trim(),
        },
        false,
        adm as unknown as Record<string, unknown>,
      );
      audit('Edit Admission', 'admissions', adm.id, adm.applicationId);
      setEditingAdmId(null);
      setToast(`Saved changes to ${adm.applicationId}.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleDeleteAdmission = async (adm: Admission) => {
    if (!requireLiveDb()) return;
    try {
      await removeDoc('admissions', adm.id);
      audit('Delete Admission', 'admissions', adm.id, adm.applicationId);
      setToast(`Deleted admission ${adm.applicationId}.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleAdmissionAction = async (
    adm: Admission,
    nextStatus: Admission['status'],
    nextPayment?: Admission['paymentStatus'],
  ) => {
    if (!requireLiveDb()) return;
    try {
      await createOrUpdateDoc(
        'admissions',
        adm.id,
        {
          status: nextStatus,
          ...(nextPayment ? { paymentStatus: nextPayment } : {}),
          counsellorUid: actorUid,
        },
        false,
        adm as unknown as Record<string, unknown>,
      );
      audit(`Admission ${nextStatus}`, 'admissions', adm.id, adm.applicationId);
      void createNotification({
        recipientUid: adm.applicantUid,
        channel: 'in_app',
        template: 'admission_update',
        title: `Admission Update: ${adm.applicationId}`,
        body: `Application for ${adm.studentName} is now ${nextStatus}.`,
      }).catch(() => {});
      setToast(`Updated ${adm.applicationId} to ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleActivateEnrollment = async (adm: Admission) => {
    if (!requireLiveDb()) return;
    const batch = batches.find((b) => b.courseId === adm.courseId) || batches[0];
    if (!batch) {
      setToast('Please create a batch first in CMS & Batches.');
      return;
    }
    try {
      const enrId = makeDocId('enr');
      await createOrUpdateDoc(
        'enrollments',
        enrId,
        {
          studentUid: adm.applicantUid,
          parentUid: adm.applicantUid,
          studentName: adm.studentName,
          courseId: adm.courseId,
          courseTitle: adm.courseTitle,
          batchId: batch.id,
          teacherUid: batch.teacherUid || '',
          admissionId: adm.id,
          completedLessonIds: [],
          progressPercent: 0,
          stars: 0,
          badges: ['Junior Explorer Enrolled'],
          status: 'active',
        },
        true,
      );
      await createOrUpdateDoc(
        'admissions',
        adm.id,
        {
          status: 'Enrolled',
          batchId: batch.id,
          paymentStatus: adm.paymentStatus === 'Unpaid' ? 'Offline Approved' : adm.paymentStatus,
        },
        false,
        adm as unknown as Record<string, unknown>,
      );
      audit('Activate Enrollment', 'enrollments', enrId, adm.applicationId);
      setToast(`Activated enrollment for ${adm.studentName} in batch "${batch.name}".`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  // ---------------- Enquiries Handlers ----------------
  const handleDeleteEnquiry = async (enq: Enquiry) => {
    if (!requireLiveDb()) return;
    try {
      await removeDoc('enquiries', enq.id);
      audit('Delete Lead', 'enquiries', enq.id, enq.name);
      setToast(`Deleted lead "${enq.name}".`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  // ---------------- Appointments Handlers ----------------
  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      const res = await bookAppointmentAtomic({
        requesterUid: actorUid,
        parentName: apptParent,
        studentClass: apptClass,
        email: apptEmail,
        phone: apptPhone,
        appointmentType: apptType,
        mode: apptMode,
        date: apptDate,
        timeSlot: apptTimeSlot,
        message: apptMsg,
      });
      audit('Create Appointment', 'appointments', res.appointmentId);
      setApptParent('');
      setApptEmail('');
      setApptPhone('');
      setApptMsg('');
      setShowApptCreate(false);
      setToast(`Booked appointment for ${apptParent}.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleSaveAppointmentEdit = async (e: React.FormEvent, appt: Appointment) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      await createOrUpdateDoc(
        'appointments',
        appt.id,
        {
          parentName: editApptForm.parentName.trim(),
          studentClass: editApptForm.studentClass.trim(),
          phone: editApptForm.phone.trim(),
          email: editApptForm.email.trim(),
          meetingLink: editApptForm.meetingLink.trim(),
          status: editApptForm.status,
        },
        false,
        appt as unknown as Record<string, unknown>,
      );
      if (editApptForm.status === 'Cancelled' && appt.slotKey) {
        await createOrUpdateDoc('booked_slots', appt.slotKey, { status: 'released' }, false).catch(() => {});
      }
      audit('Edit Appointment', 'appointments', appt.id);
      setEditingApptId(null);
      setToast('Appointment updated.');
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleUpdateAppointment = async (appt: Appointment, nextStatus: Appointment['status'], link?: string) => {
    if (!requireLiveDb()) return;
    try {
      await createOrUpdateDoc(
        'appointments',
        appt.id,
        {
          status: nextStatus,
          ...(link !== undefined ? { meetingLink: link } : {}),
          counsellorUid: actorUid,
        },
        false,
        appt as unknown as Record<string, unknown>,
      );
      if (nextStatus === 'Cancelled' && appt.slotKey) {
        await createOrUpdateDoc('booked_slots', appt.slotKey, { status: 'released' }, false).catch(() => {});
      }
      audit(`Appointment ${nextStatus}`, 'appointments', appt.id);
      void createNotification({
        recipientUid: appt.requesterUid,
        channel: 'in_app',
        template: 'appointment_update',
        title: `Appointment ${nextStatus}`,
        body: `Your ${appt.mode} session on ${appt.date} at ${appt.timeSlot} is ${nextStatus}.`,
      }).catch(() => {});
      setToast(`Appointment marked ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleDeleteAppointment = async (appt: Appointment) => {
    if (!requireLiveDb()) return;
    try {
      await removeDoc('appointments', appt.id);
      if (appt.slotKey) {
        await removeDoc('booked_slots', appt.slotKey).catch(() => {});
      }
      audit('Delete Appointment', 'appointments', appt.id, appt.parentName);
      setToast('Appointment deleted and slot released.');
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleSaveSlotConfig = async (next: SlotConfig) => {
    if (!requireLiveDb()) return;
    try {
      setSlotConfig(next);
      await saveCmsSetting('slot_config', next as unknown as Record<string, unknown>);
      setToast('Counselling slot settings saved.');
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  // ---------------- Events & Registrations Handlers ----------------
  const resetEventForm = () => {
    setEditingEventId(null);
    setEvTitle('');
    setEvType('School AI Awareness Session');
    setEvLocation('Hubballi / Bengaluru / Online');
    setEvMode('Hybrid');
    setEvDate('Upcoming Saturday, 11:00 AM IST');
    setEvCap(60);
    setEvDesc('');
    setEvPublished(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      const id = editingEventId || makeDocId('evt');
      const existing = events.find((ev) => ev.id === id);
      const slug = evTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || id;
      await createOrUpdateDoc(
        'events',
        id,
        {
          slug: existing?.slug || slug,
          title: evTitle.trim(),
          description: evDesc.trim(),
          eventType: evType.trim(),
          location: evLocation.trim(),
          mode: evMode,
          startDateTime: evDate.trim(),
          registrationFee: existing?.registrationFee ?? 0,
          capacity: Number(evCap),
          registeredCount: existing?.registeredCount ?? 0,
          published: evPublished,
        },
        !editingEventId,
        existing as unknown as Record<string, unknown> | undefined,
      );
      audit(editingEventId ? 'Update Event' : 'Create Event', 'events', id, evTitle);
      resetEventForm();
      setToast(editingEventId ? 'Event updated.' : 'Event published.');
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  // ---------------- Payments Handlers ----------------
  const resetPaymentForm = () => {
    setEditingPayId(null);
    setPayStudent('');
    setPayCourse('AI Explorer & Creator (Classes 4–12)');
    setPayAmount(1999);
    setPayDiscount(0);
    setPayMethod('UPI');
    setPayStatus('Offline Approved');
    setPayPayerUid('');
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      if (editingPayId) {
        const existingPay = payments.find((p) => p.id === editingPayId);
        await createOrUpdateDoc(
          'payments',
          editingPayId,
          {
            studentName: payStudent.trim(),
            courseTitle: payCourse.trim(),
            amount: Number(payAmount),
            discount: Number(payDiscount),
            method: payMethod,
            status: payStatus,
          },
          false,
          existingPay as unknown as Record<string, unknown> | undefined,
        );
        audit('Update Payment', 'payments', editingPayId);
        resetPaymentForm();
        setToast('Payment record updated.');
        await loadAll();
      } else {
        const id = makeDocId('pay');
        const inv = `INV-${Date.now().toString().slice(-6)}`;
        await createOrUpdateDoc(
          'payments',
          id,
          {
            payerUid: payPayerUid.trim() || actorUid,
            studentName: payStudent.trim(),
            courseTitle: payCourse.trim(),
            amount: Number(payAmount),
            discount: Number(payDiscount),
            currency: 'INR',
            method: payMethod,
            invoiceNumber: inv,
            status: payStatus,
          },
          true,
        );
        audit('Record Offline Payment', 'payments', id, inv);
        resetPaymentForm();
        setToast(`Recorded payment receipt ${inv}.`);
        await loadAll();
      }
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  // ---------------- Schools Handlers ----------------
  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      const id = await submitSchoolPartnership({
        requesterUid: actorUid,
        schoolName: schName,
        city: schCity,
        contactPerson: schContact,
        email: schEmail,
        phone: schPhone,
        requestType: schType,
        estimatedStudents: Number(schStudents),
        preferredDates: schDates,
        notes: schNotes,
      });
      audit('Create School Partnership', 'school_partnerships', id, schName);
      setSchName('');
      setSchContact('');
      setSchEmail('');
      setSchPhone('');
      setSchDates('');
      setSchNotes('');
      setShowSchoolCreate(false);
      setToast(`Added school partnership "${schName}".`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const handleSaveSchoolEdit = async (e: React.FormEvent, sch: SchoolPartnership) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      await createOrUpdateDoc(
        'school_partnerships',
        sch.id,
        {
          schoolName: editSchoolForm.schoolName.trim(),
          city: editSchoolForm.city.trim(),
          contactPerson: editSchoolForm.contactPerson.trim(),
          email: editSchoolForm.email.trim(),
          phone: editSchoolForm.phone.trim(),
          requestType: editSchoolForm.requestType,
          estimatedStudents: Number(editSchoolForm.estimatedStudents),
          preferredDates: editSchoolForm.preferredDates.trim(),
          notes: editSchoolForm.notes.trim(),
          status: editSchoolForm.status,
          assignedCoordinatorUid: actorUid,
        },
        false,
        sch as unknown as Record<string, unknown>,
      );
      audit('Edit School Partnership', 'school_partnerships', sch.id, editSchoolForm.schoolName);
      setEditingSchoolId(null);
      setToast(`Updated school partnership "${editSchoolForm.schoolName}".`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  // ---------------- Users & Staff Invites ----------------
  const handleInviteStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireLiveDb()) return;
    try {
      const id = makeDocId('inv');
      await createOrUpdateDoc(
        'staff_invites',
        id,
        {
          email: inviteEmail.trim(),
          name: inviteName.trim(),
          role: inviteRole,
          status: 'pending',
          invitedBy: actorUid,
        },
        true,
      );
      audit('Create Staff Invite', 'staff_invites', id, `${inviteEmail} -> ${inviteRole}`);
      setInviteEmail('');
      setInviteName('');
      setToast(`Staff invite created for ${inviteEmail}. When they sign in with Google, they automatically receive the "${inviteRole}" role.`);
      await loadAll();
    } catch (err) {
      setToast(formatWriteError(err));
    }
  };

  const matchesSearch = (text: string) =>
    !globalSearch.trim() || text.toLowerCase().includes(globalSearch.toLowerCase());

  return (
    <div className="min-h-screen bg-[#F8FAFF] flex text-[#334155]">
      {/* Colourful Admin Sidebar + Mobile Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-[#101641]/60 backdrop-blur-[1px] lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-72 bg-gradient-to-b from-[#101641] via-[#131C52] to-[#0B2A5A] text-white flex flex-col transition-transform duration-300 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-1 bg-gradient-to-r from-[#35C5E6] via-[#A4CF39] via-[#F5CB36] to-[#F47B20]" aria-hidden="true" />
        <div className="p-4 border-b border-white/10 flex items-center justify-between gap-2">
          <Link to="/" className="bg-white rounded-xl px-3 py-2 inline-block">
            <img src={OFFICIAL_LOGO_URL} alt="NATTON SkillX Junior" className="h-12 sm:h-14 w-auto object-contain" referrerPolicy="no-referrer" />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close admin sidebar"
            className="lg:hidden p-2 rounded-lg text-slate-200 hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-4 py-3 border-b border-white/10 text-xs bg-white/5">
          <div className="font-semibold text-white truncate">{account?.displayName}</div>
          <div className="text-[#35C5E6] font-medium capitalize">{role.replace('_', ' ')}</div>
        </div>

        <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto">
          {allowedTabs.map(({ id, label, accent, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setTab(id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
                  active
                    ? 'bg-gradient-to-r from-[#086A9D] via-[#0B82B8] to-[#35C5E6] text-white shadow-md'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`}
              >
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: active ? 'rgba(255,255,255,0.22)' : `${accent}24`,
                    color: active ? '#FFFFFF' : accent,
                  }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2 bg-[#0B1033]/50">
          <div className="grid grid-cols-2 gap-2">
            <Link
              to="/portal/teacher"
              className="block w-full text-center py-2 px-2 rounded-xl bg-[#F47B20]/90 hover:bg-[#F47B20] text-white text-[11px] font-semibold transition-colors"
            >
              Teacher Portal
            </Link>
            <Link
              to="/teacher-login"
              className="block w-full text-center py-2 px-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold transition-colors"
            >
              Teacher Login
            </Link>
          </div>
          <button
            type="button"
            onClick={() => void logout()}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl border border-white/20 text-xs font-semibold hover:bg-white/10 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-1 bg-gradient-to-r from-[#35C5E6] via-[#A4CF39] via-[#F5CB36] to-[#F47B20]" aria-hidden="true" />
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 min-h-16 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin navigation"
              className="lg:hidden p-2 rounded-xl bg-[#F8FAFF] border border-slate-200 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5 text-[#101641]" />
            </button>
            <h1 className="text-sm sm:text-lg font-bold text-[#101641] truncate">
              {allowedTabs.find((t) => t.id === tab)?.label || 'nattonskillxjunior Overview'}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-1 sm:flex-initial justify-end">
            <div className="relative flex-1 sm:flex-initial sm:w-64 max-w-xs">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search students, leads, IDs..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs"
              />
            </div>
            <Link
              to="/"
              className="px-3 py-2 rounded-xl bg-[#086A9D]/10 text-xs font-semibold text-[#086A9D] hover:bg-[#086A9D] hover:text-white transition-colors whitespace-nowrap"
            >
              Public Site
            </Link>
          </div>
        </header>

        <main className="p-4 sm:p-6 space-y-6">
          {!firebaseLinked && (
            <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex flex-wrap items-center justify-between gap-3">
              <div>
                <strong>Cross-Device Cloud Sync Inactive:</strong> You are currently signed in via local session only. Connect your Google account so Blogs, Courses, FAQs, Leads &amp; Settings publish live across all devices and Vercel.
              </div>
              <button
                type="button"
                onClick={() => void handleConnectGoogle()}
                className="px-3.5 py-2 rounded-xl bg-[#086A9D] hover:bg-[#101641] text-white font-semibold whitespace-nowrap transition-colors"
              >
                Connect Google Cloud Sync
              </button>
            </div>
          )}

          {toast && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span>{toast}</span>
              <div className="flex items-center gap-3">
                {needsGoogleSync && !firebaseLinked && (
                  <button
                    type="button"
                    onClick={() => void handleConnectGoogle()}
                    className="px-3 py-1 rounded-lg bg-[#086A9D] text-white font-semibold"
                  >
                    Connect Google Account
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setToast('');
                    setNeedsGoogleSync(false);
                  }}
                  className="font-semibold underline"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          {tab === 'analytics' && (
            <AdminAnalyticsPanel
              admissions={admissions}
              enrollments={enrollments}
              payments={payments}
              appointments={appointments}
              enquiries={enquiries}
              courses={courses}
              events={events}
              partnerships={partnerships}
              firebaseLinked={firebaseLinked}
              onConnectGoogle={handleConnectGoogle}
              onSynced={loadAll}
            />
          )}

          {tab === 'cms' && (
            <AdminCmsAndCatalogPanel
              courses={courses}
              batches={batches}
              blogs={blogs}
              faqs={faqs}
              projects={projects}
              testimonials={testimonials}
              mediaFiles={mediaFiles}
              pricingPlans={pricingPlans}
              categories={categories}
              announcement={announcement}
              isAdmin={isAdmin}
              firebaseLinked={firebaseLinked}
              onConnectGoogle={handleConnectGoogle}
              onRefresh={loadAll}
            />
          )}

          {tab === 'seo' && (
            <AdminSeoPanel
              seoSettings={seoSettings}
              blogs={blogs}
              onSaveSeo={async (next) => {
                await saveCmsSetting('seo_settings', next as unknown as Record<string, unknown>);
                setSeoSettings(next);
                audit('Update SEO Settings', 'cms_settings', 'seo_settings', next.defaultTitle);
                setToast('Saved SEO, OpenGraph, and Schema settings across all devices.');
              }}
              onQuickUpdateBlogSeo={async (blog, updates) => {
                await createOrUpdateDoc(
                  'blogs',
                  blog.id,
                  updates as unknown as Record<string, unknown>,
                  false,
                  blog as unknown as Record<string, unknown>,
                );
                audit('Update Blog SEO', 'blogs', blog.id, updates.seoTitle || blog.title);
                await loadAll();
              }}
            />
          )}

          {tab === 'admissions' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-[#101641]">Admissions Workflow ({admissions.length})</h2>
                <button
                  type="button"
                  onClick={() => setShowAdmCreate((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showAdmCreate ? 'Close Form' : 'Add Admission'}
                </button>
              </div>

              {showAdmCreate && (
                <form onSubmit={handleCreateAdmission} className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <input type="text" required value={admStudentName} onChange={(e) => setAdmStudentName(e.target.value)} placeholder="Student Full Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={admStudentClass} onChange={(e) => setAdmStudentClass(e.target.value)} placeholder="Class (e.g. Class 6)" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" value={admSchool} onChange={(e) => setAdmSchool(e.target.value)} placeholder="School Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={admCity} onChange={(e) => setAdmCity(e.target.value)} placeholder="City" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={admParentName} onChange={(e) => setAdmParentName(e.target.value)} placeholder="Parent / Guardian Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="email" required value={admParentEmail} onChange={(e) => setAdmParentEmail(e.target.value)} placeholder="Parent Email" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={admParentPhone} onChange={(e) => setAdmParentPhone(e.target.value)} placeholder="Parent Phone" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <select value={admCourseId} onChange={(e) => setAdmCourseId(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>{c.title}</option>
                    ))}
                  </select>
                  <select value={admMode} onChange={(e) => setAdmMode(e.target.value as 'Online' | 'Offline')} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                    <option value="Online">Online</option>
                    <option value="Offline">Offline</option>
                  </select>
                  <div className="md:col-span-3 flex gap-2">
                    <button type="submit" className="px-5 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">Save Admission</button>
                  </div>
                </form>
              )}

              {admissions.length === 0 ? (
                <p className="text-sm text-slate-500">No admission applications submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {admissions
                    .filter((a) => matchesSearch(`${a.applicationId} ${a.studentName} ${a.parentName} ${a.courseTitle}`))
                    .map((adm) => (
                      <div key={adm.id} className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 space-y-3 text-xs">
                        {editingAdmId === adm.id ? (
                          <form onSubmit={(e) => void handleSaveAdmissionEdit(e, adm)} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <input type="text" required value={editAdmForm.studentName} onChange={(e) => setEditAdmForm((p) => ({ ...p, studentName: e.target.value }))} placeholder="Student Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                            <input type="text" required value={editAdmForm.studentClass} onChange={(e) => setEditAdmForm((p) => ({ ...p, studentClass: e.target.value }))} placeholder="Class" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                            <input type="text" required value={editAdmForm.city} onChange={(e) => setEditAdmForm((p) => ({ ...p, city: e.target.value }))} placeholder="City" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                            <select value={editAdmForm.mode} onChange={(e) => setEditAdmForm((p) => ({ ...p, mode: e.target.value as 'Online' | 'Offline' }))} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                              <option value="Online">Online</option>
                              <option value="Offline">Offline</option>
                            </select>
                            <select value={editAdmForm.status} onChange={(e) => setEditAdmForm((p) => ({ ...p, status: e.target.value as Admission['status'] }))} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                              {(['Application Submitted', 'Under Review', 'Consultation', 'Approved', 'Payment Pending', 'Enrolled', 'Info Requested', 'Rejected'] as Admission['status'][]).map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            <select value={editAdmForm.paymentStatus} onChange={(e) => setEditAdmForm((p) => ({ ...p, paymentStatus: e.target.value as Admission['paymentStatus'] }))} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                              {(['Unpaid', 'Pending', 'Paid', 'Offline Approved'] as Admission['paymentStatus'][]).map((ps) => (
                                <option key={ps} value={ps}>{ps}</option>
                              ))}
                            </select>
                            <input type="text" value={editAdmForm.notes} onChange={(e) => setEditAdmForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Counsellor Notes" className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                            <div className="sm:col-span-3 flex gap-2">
                              <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold">Save Changes</button>
                              <button type="button" onClick={() => setEditingAdmId(null)} className="px-4 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <span className="font-mono font-bold text-[#086A9D]">{adm.applicationId}</span>
                                <h3 className="text-sm font-bold text-[#101641]">
                                  {adm.studentName} ({adm.studentClass}) · {adm.courseTitle}
                                </h3>
                                <p className="text-slate-600">
                                  Parent: {adm.parentName} ({adm.parentPhone} · {adm.parentEmail}) · {adm.city} · {adm.mode}
                                </p>
                                {adm.notes && <p className="text-slate-500 mt-1">Note: {adm.notes}</p>}
                              </div>
                              <div className="text-right">
                                <div className="font-bold text-[#101641]">{adm.status}</div>
                                <div className="text-slate-500">Payment: {adm.paymentStatus}</div>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => void handleAdmissionAction(adm, 'Approved', 'Pending')}
                                className="px-3 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold"
                              >
                                Approve & Request Fee
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleActivateEnrollment(adm)}
                                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                              >
                                Activate Enrollment
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingAdmId(adm.id);
                                  setEditAdmForm({
                                    studentName: adm.studentName,
                                    studentClass: adm.studentClass,
                                    city: adm.city,
                                    mode: adm.mode,
                                    status: adm.status,
                                    paymentStatus: adm.paymentStatus,
                                    notes: adm.notes || '',
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadAdmissionLetterPdf(adm)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Letter PDF
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAdmission(adm)}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 bg-white font-semibold"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                  Delete
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          )}

          {tab === 'enquiries' && (
            <AdminLeadCrmPanel
              enquiries={enquiries}
              globalSearch={globalSearch}
              isAdmin={isAdmin}
              onCreateLead={async (data) => {
                if (!requireLiveDb()) return;
                try {
                  const id = await submitEnquiry({
                    submitterUid: actorUid,
                    name: data.name,
                    email: data.email,
                    phone: data.phone,
                    studentClass: data.studentClass,
                    source: data.source,
                    subject: data.subject,
                    message: data.message,
                  });
                  audit('Create Lead', 'enquiries', id, data.name);
                  setToast(`Added lead "${data.name}" to CRM.`);
                  await loadAll();
                } catch (err) {
                  setToast(formatWriteError(err));
                }
              }}
              onStageChange={async (enq, nextStage) => {
                if (!requireLiveDb()) return;
                try {
                  await createOrUpdateDoc(
                    'enquiries',
                    enq.id,
                    { pipelineStage: nextStage },
                    false,
                    enq as unknown as Record<string, unknown>,
                  );
                  audit('Update Lead Stage', 'enquiries', enq.id, nextStage);
                  setEnquiries((p) => p.map((x) => (x.id === enq.id ? { ...x, pipelineStage: nextStage } : x)));
                } catch (err) {
                  setToast(formatWriteError(err));
                }
              }}
              onSaveEdit={async (enq, updates) => {
                if (!requireLiveDb()) return;
                try {
                  await createOrUpdateDoc(
                    'enquiries',
                    enq.id,
                    {
                      name: updates.name.trim(),
                      phone: updates.phone.trim(),
                      email: updates.email.trim(),
                      studentClass: updates.studentClass.trim(),
                      subject: updates.subject.trim(),
                      message: updates.message.trim(),
                      followUpDate: updates.followUpDate.trim(),
                      internalNotes: updates.internalNotes.trim(),
                    },
                    false,
                    enq as unknown as Record<string, unknown>,
                  );
                  audit('Edit Lead', 'enquiries', enq.id, updates.name);
                  setToast(`Updated lead "${updates.name}".`);
                  await loadAll();
                } catch (err) {
                  setToast(formatWriteError(err));
                }
              }}
              onDeleteLead={handleDeleteEnquiry}
            />
          )}

          {tab === 'appointments' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-bold text-[#101641]">Booked Appointments ({appointments.length})</h2>
                  <button
                    type="button"
                    onClick={() => setShowApptCreate((p) => !p)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {showApptCreate ? 'Close' : 'Book Appointment'}
                  </button>
                </div>

                {showApptCreate && (
                  <form onSubmit={handleCreateAppointment} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <input type="text" required value={apptParent} onChange={(e) => setApptParent(e.target.value)} placeholder="Parent / Guardian Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <input type="text" value={apptClass} onChange={(e) => setApptClass(e.target.value)} placeholder="Student Class" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <input type="email" required value={apptEmail} onChange={(e) => setApptEmail(e.target.value)} placeholder="Email Address" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <input type="text" required value={apptPhone} onChange={(e) => setApptPhone(e.target.value)} placeholder="Phone Number" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <input type="text" required value={apptType} onChange={(e) => setApptType(e.target.value)} placeholder="Session Type" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <select value={apptMode} onChange={(e) => setApptMode(e.target.value as 'Online' | 'Offline')} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                      <option value="Online">Online</option>
                      <option value="Offline">Offline</option>
                    </select>
                    <input type="date" required value={apptDate} onChange={(e) => setApptDate(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <select value={apptTimeSlot} onChange={(e) => setApptTimeSlot(e.target.value)} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                      {slotConfig.slots.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                    <input type="text" value={apptMsg} onChange={(e) => setApptMsg(e.target.value)} placeholder="Notes (Optional)" className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                    <div className="sm:col-span-2">
                      <button type="submit" className="px-4 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">Reserve Slot & Create</button>
                    </div>
                  </form>
                )}

                {appointments.length === 0 ? (
                  <p className="text-sm text-slate-500">No slot appointments booked yet.</p>
                ) : (
                  appointments
                    .filter((a) => matchesSearch(`${a.parentName} ${a.email} ${a.phone} ${a.date}`))
                    .map((appt) => (
                      <div key={appt.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2.5 text-xs">
                        {editingApptId === appt.id ? (
                          <form onSubmit={(e) => void handleSaveAppointmentEdit(e, appt)} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <input type="text" required value={editApptForm.parentName} onChange={(e) => setEditApptForm((p) => ({ ...p, parentName: e.target.value }))} placeholder="Parent Name" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white" />
                            <input type="text" value={editApptForm.studentClass} onChange={(e) => setEditApptForm((p) => ({ ...p, studentClass: e.target.value }))} placeholder="Class" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white" />
                            <input type="text" required value={editApptForm.phone} onChange={(e) => setEditApptForm((p) => ({ ...p, phone: e.target.value }))} placeholder="Phone" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white" />
                            <input type="email" required value={editApptForm.email} onChange={(e) => setEditApptForm((p) => ({ ...p, email: e.target.value }))} placeholder="Email" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white" />
                            <input type="text" value={editApptForm.meetingLink} onChange={(e) => setEditApptForm((p) => ({ ...p, meetingLink: e.target.value }))} placeholder="Meeting Link (https://...)" className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white" />
                            <select value={editApptForm.status} onChange={(e) => setEditApptForm((p) => ({ ...p, status: e.target.value as Appointment['status'] }))} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white">
                              {(['Pending', 'Confirmed', 'Rescheduled', 'Completed', 'Cancelled', 'No Show'] as Appointment['status'][]).map((st) => (
                                <option key={st} value={st}>{st}</option>
                              ))}
                            </select>
                            <div className="sm:col-span-2 flex gap-2">
                              <button type="submit" className="px-3.5 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold">Save</button>
                              <button type="button" onClick={() => setEditingApptId(null)} className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>
                            </div>
                          </form>
                        ) : (
                          <>
                            <div className="flex justify-between font-bold text-[#101641]">
                              <span>{appt.parentName} ({appt.studentClass}) — {appt.date} {appt.timeSlot}</span>
                              <span className="text-[#086A9D]">{appt.status}</span>
                            </div>
                            <div className="text-slate-600">{appt.phone} · {appt.email} · {appt.mode} · {appt.appointmentType}</div>
                            {appt.meetingLink && (
                              <div className="text-[#086A9D] truncate">Link: {appt.meetingLink}</div>
                            )}
                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => void handleUpdateAppointment(appt, 'Confirmed')}
                                className="px-3 py-1 rounded-lg bg-[#086A9D] text-white font-semibold"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleUpdateAppointment(appt, 'Completed')}
                                className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-semibold"
                              >
                                Mark Completed
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleUpdateAppointment(appt, 'Cancelled')}
                                className="px-3 py-1 rounded-lg border border-amber-300 text-amber-800 bg-white font-semibold"
                              >
                                Cancel & Release Slot
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingApptId(appt.id);
                                  setEditApptForm({
                                    parentName: appt.parentName,
                                    studentClass: appt.studentClass || '',
                                    phone: appt.phone,
                                    email: appt.email,
                                    meetingLink: appt.meetingLink || '',
                                    status: appt.status,
                                  });
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                              >
                                <Edit3 className="w-3 h-3" />
                                Edit
                              </button>
                              {isAdmin && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteAppointment(appt)}
                                  className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 text-rose-700 bg-white font-semibold"
                                >
                                  <Trash2 className="w-3 h-3" />
                                  Delete
                                </button>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    ))
                )}
              </div>

              <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-4 text-xs">
                <h2 className="font-bold text-[#101641] text-sm">Configure Available Slots & Holidays</h2>
                <div>
                  <div className="font-semibold mb-1.5">Active Time Slots:</div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {slotConfig.slots.map((s) => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-[#F8FAFF] border border-slate-200 inline-flex items-center gap-1.5">
                        {s}
                        <button
                          type="button"
                          onClick={() => void handleSaveSlotConfig({ ...slotConfig, slots: slotConfig.slots.filter((x) => x !== s) })}
                          className="text-rose-600 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input type="text" value={newSlotStr} onChange={(e) => setNewSlotStr(e.target.value)} placeholder="e.g. 04:00 PM" className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300" />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newSlotStr.trim()) return;
                        void handleSaveSlotConfig({ ...slotConfig, slots: [...slotConfig.slots, newSlotStr.trim()] });
                        setNewSlotStr('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#101641] text-white font-semibold"
                    >
                      Add Slot
                    </button>
                  </div>
                </div>

                <div>
                  <div className="font-semibold mb-1.5">Blocked Holiday Dates:</div>
                  <div className="flex flex-wrap gap-1.5 mb-2">
                    {slotConfig.holidays.map((h) => (
                      <span key={h} className="px-2.5 py-1 rounded-lg bg-rose-50 border border-rose-200 inline-flex items-center gap-1.5">
                        {h}
                        <button
                          type="button"
                          onClick={() => void handleSaveSlotConfig({ ...slotConfig, holidays: slotConfig.holidays.filter((x) => x !== h) })}
                          className="text-rose-700 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <input type="date" value={newHolidayStr} onChange={(e) => setNewHolidayStr(e.target.value)} className="flex-1 px-3 py-1.5 rounded-lg border border-slate-300" />
                    <button
                      type="button"
                      onClick={() => {
                        if (!newHolidayStr) return;
                        void handleSaveSlotConfig({ ...slotConfig, holidays: [...slotConfig.holidays, newHolidayStr] });
                        setNewHolidayStr('');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#101641] text-white font-semibold"
                    >
                      Block Date
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'events' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSaveEvent}
                  className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-[#101641] text-sm">
                      {editingEventId ? 'Edit Event / Workshop' : 'Create Event / Workshop'}
                    </h2>
                    {editingEventId && (
                      <button type="button" onClick={resetEventForm} className="text-xs font-semibold text-slate-500 underline">
                        Cancel Edit
                      </button>
                    )}
                  </div>
                  <input type="text" required value={evTitle} onChange={(e) => setEvTitle(e.target.value)} placeholder="Event Title" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                  <input type="text" required value={evType} onChange={(e) => setEvType(e.target.value)} placeholder="Event Type" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                  <div className="grid grid-cols-2 gap-2">
                    <select value={evMode} onChange={(e) => setEvMode(e.target.value as JuniorEvent['mode'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                      <option>Hybrid</option>
                      <option>Online</option>
                      <option>Offline</option>
                    </select>
                    <input type="number" min={1} required value={evCap} onChange={(e) => setEvCap(Number(e.target.value))} placeholder="Capacity" className="px-3 py-2 rounded-xl border border-slate-300" />
                  </div>
                  <input type="text" required value={evLocation} onChange={(e) => setEvLocation(e.target.value)} placeholder="Location" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                  <input type="text" required value={evDate} onChange={(e) => setEvDate(e.target.value)} placeholder="Schedule Label" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                  <textarea rows={3} required value={evDesc} onChange={(e) => setEvDesc(e.target.value)} placeholder="Event Description" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                  <label className="flex items-center gap-2 font-semibold text-[#101641]">
                    <input type="checkbox" checked={evPublished} onChange={(e) => setEvPublished(e.target.checked)} />
                    Published on Events Page
                  </label>
                  <button type="submit" className="px-5 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
                    {editingEventId ? 'Save Event Changes' : 'Publish Event'}
                  </button>
                </form>

                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                  <h2 className="font-bold text-[#101641] text-sm">Published & Draft Events ({events.length})</h2>
                  {events.length === 0 ? (
                    <p className="text-sm text-slate-500">No events created yet.</p>
                  ) : (
                    events
                      .filter((ev) => matchesSearch(`${ev.title} ${ev.eventType} ${ev.location}`))
                      .map((ev) => (
                        <div key={ev.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div>
                            <div className="font-bold text-[#101641]">{ev.title}</div>
                            <div className="text-slate-500">
                              {ev.eventType} · {ev.mode} · {ev.startDateTime} · {ev.registeredCount}/{ev.capacity} Seats · {ev.published ? 'Published' : 'Hidden'}
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireLiveDb()) return;
                                try {
                                  await createOrUpdateDoc(
                                    'events',
                                    ev.id,
                                    { published: !ev.published },
                                    false,
                                    ev as unknown as Record<string, unknown>,
                                  );
                                  await loadAll();
                                } catch (err) {
                                  setToast(formatWriteError(err));
                                }
                              }}
                              className="px-3 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                            >
                              {ev.published ? 'Hide' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEventId(ev.id);
                                setEvTitle(ev.title);
                                setEvType(ev.eventType);
                                setEvLocation(ev.location);
                                setEvMode(ev.mode);
                                setEvDate(ev.startDateTime);
                                setEvCap(ev.capacity);
                                setEvDesc(ev.description);
                                setEvPublished(ev.published);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                            >
                              <Edit3 className="w-3 h-3" />
                              Edit
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!requireLiveDb()) return;
                                  try {
                                    await removeDoc('events', ev.id);
                                    audit('Delete Event', 'events', ev.id, ev.title);
                                    setToast('Event deleted.');
                                    await loadAll();
                                  } catch (err) {
                                    setToast(formatWriteError(err));
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 text-rose-700 bg-white font-semibold"
                              >
                                <Trash2 className="w-3 h-3" />
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
                <h2 className="font-bold text-[#101641] text-sm">Event Registrations ({eventRegs.length})</h2>
                {eventRegs.length === 0 ? (
                  <p className="text-sm text-slate-500">No participants registered yet.</p>
                ) : (
                  eventRegs
                    .filter((r) => matchesSearch(`${r.participantName} ${r.eventTitle} ${r.email}`))
                    .map((reg) => (
                      <div key={reg.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#101641]">{reg.participantName} — {reg.eventTitle}</div>
                          <div className="text-slate-500">{reg.phone} · {reg.email} · {reg.status}</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <select
                            value={reg.status}
                            onChange={async (e) => {
                              if (!requireLiveDb()) return;
                              const next = e.target.value as EventRegistration['status'];
                              try {
                                await createOrUpdateDoc(
                                  'event_registrations',
                                  reg.id,
                                  { status: next },
                                  false,
                                  reg as unknown as Record<string, unknown>,
                                );
                                setEventRegs((p) => p.map((x) => (x.id === reg.id ? { ...x, status: next } : x)));
                              } catch (err) {
                                setToast(formatWriteError(err));
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                          >
                            {(['Confirmed', 'Waitlisted', 'Attended', 'Cancelled'] as EventRegistration['status'][]).map((s) => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!requireLiveDb()) return;
                              try {
                                await createOrUpdateDoc(
                                  'event_registrations',
                                  reg.id,
                                  { status: 'Attended' },
                                  false,
                                  reg as unknown as Record<string, unknown>,
                                );
                                const certCode = `NSXJ-EVT-${Math.floor(100000 + Math.random() * 900000)}`;
                                await createOrUpdateDoc(
                                  'certificates',
                                  certCode,
                                  {
                                    certificateCode: certCode,
                                    recipientUid: reg.registrantUid,
                                    recipientName: reg.participantName,
                                    title: 'Workshop Participation Certificate',
                                    courseOrEventTitle: reg.eventTitle,
                                    issuedBy: account?.displayName || 'NATTON SkillX Junior',
                                    issuedDate: new Date().toISOString().slice(0, 10),
                                    status: 'Issued',
                                  },
                                  true,
                                );
                                setToast(`Marked Attended & issued certificate ${certCode}.`);
                                await loadAll();
                              } catch (err) {
                                setToast(formatWriteError(err));
                              }
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-[#101641] text-white font-semibold"
                          >
                            <Award className="w-3.5 h-3.5" />
                            Issue Cert
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireLiveDb()) return;
                                try {
                                  await removeDoc('event_registrations', reg.id);
                                  audit('Delete Event Registration', 'event_registrations', reg.id);
                                  setToast('Registration deleted.');
                                  await loadAll();
                                } catch (err) {
                                  setToast(formatWriteError(err));
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 text-rose-700 bg-white font-semibold"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {tab === 'payments' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleSavePayment}
                className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-[#101641] text-sm">
                    {editingPayId ? 'Edit Payment Record' : 'Record Offline / UPI / Bank Payment'}
                  </h2>
                  {editingPayId && (
                    <button type="button" onClick={resetPaymentForm} className="text-xs font-semibold text-slate-500 underline">
                      Cancel Edit
                    </button>
                  )}
                </div>
                <input type="text" required value={payStudent} onChange={(e) => setPayStudent(e.target.value)} placeholder="Student Name" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                <input type="text" required value={payCourse} onChange={(e) => setPayCourse(e.target.value)} placeholder="Program / Course" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" min={0} required value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} placeholder="Amount INR" className="px-3 py-2 rounded-xl border border-slate-300" />
                  <input type="number" min={0} value={payDiscount} onChange={(e) => setPayDiscount(Number(e.target.value))} placeholder="Discount INR" className="px-3 py-2 rounded-xl border border-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentRecord['method'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                    <option>UPI</option>
                    <option>Offline Cash</option>
                    <option>Bank Transfer</option>
                    <option>Razorpay</option>
                  </select>
                  <select value={payStatus} onChange={(e) => setPayStatus(e.target.value as PaymentRecord['status'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                    {(['Offline Approved', 'Paid', 'Created', 'Failed', 'Refunded'] as PaymentRecord['status'][]).map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                {!editingPayId && (
                  <input type="text" value={payPayerUid} onChange={(e) => setPayPayerUid(e.target.value)} placeholder="Parent/Student UID (Optional)" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                )}
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">
                  {editingPayId ? 'Save Payment Changes' : 'Record Payment Receipt'}
                </button>
              </form>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="font-bold text-[#101641] text-sm">Invoices & Payment Records ({payments.length})</h2>
                {payments.length === 0 ? (
                  <p className="text-sm text-slate-500">No payment records yet.</p>
                ) : (
                  payments
                    .filter((p) => matchesSearch(`${p.invoiceNumber} ${p.studentName} ${p.courseTitle} ${p.status}`))
                    .map((pay) => (
                      <div key={pay.id} className="p-3.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold text-[#101641]">{pay.invoiceNumber} — ₹{pay.amount.toLocaleString('en-IN')}</div>
                          <div className="text-slate-500">{pay.studentName} · {pay.courseTitle} · {pay.method} · {pay.status}</div>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => downloadPaymentReceiptPdf(pay)}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-300 font-semibold"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            PDF Receipt
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPayId(pay.id);
                              setPayStudent(pay.studentName);
                              setPayCourse(pay.courseTitle);
                              setPayAmount(pay.amount);
                              setPayDiscount(pay.discount || 0);
                              setPayMethod(pay.method);
                              setPayStatus(pay.status);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-300 font-semibold"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit
                          </button>
                          {pay.status !== 'Refunded' && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireLiveDb()) return;
                                try {
                                  await createOrUpdateDoc(
                                    'payments',
                                    pay.id,
                                    { status: 'Refunded' },
                                    false,
                                    pay as unknown as Record<string, unknown>,
                                  );
                                  audit('Refund Payment', 'payments', pay.id);
                                  await loadAll();
                                } catch (err) {
                                  setToast(formatWriteError(err));
                                }
                              }}
                              className="px-3 py-1 rounded-lg border border-amber-300 text-amber-800 bg-white font-semibold"
                            >
                              Refund
                            </button>
                          )}
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireLiveDb()) return;
                                try {
                                  await removeDoc('payments', pay.id);
                                  audit('Delete Payment', 'payments', pay.id, pay.invoiceNumber);
                                  setToast(`Deleted invoice ${pay.invoiceNumber}.`);
                                  await loadAll();
                                } catch (err) {
                                  setToast(formatWriteError(err));
                                }
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1 rounded-lg border border-rose-200 text-rose-700 bg-white font-semibold"
                            >
                              <Trash2 className="w-3 h-3" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          {tab === 'schools' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-[#101641]">School Partnership & Workshop Requests ({partnerships.length})</h2>
                <button
                  type="button"
                  onClick={() => setShowSchoolCreate((p) => !p)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#086A9D] text-white text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {showSchoolCreate ? 'Close Form' : 'Add School Partnership'}
                </button>
              </div>

              {showSchoolCreate && (
                <form onSubmit={handleCreateSchool} className="p-4 rounded-2xl bg-[#F8FAFF] border border-slate-200 grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                  <input type="text" required value={schName} onChange={(e) => setSchName(e.target.value)} placeholder="School Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={schCity} onChange={(e) => setSchCity(e.target.value)} placeholder="City" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={schContact} onChange={(e) => setSchContact(e.target.value)} placeholder="Principal / Coordinator Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="email" required value={schEmail} onChange={(e) => setSchEmail(e.target.value)} placeholder="School Email" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" required value={schPhone} onChange={(e) => setSchPhone(e.target.value)} placeholder="Phone Number" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <select value={schType} onChange={(e) => setSchType(e.target.value as SchoolPartnership['requestType'])} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                    <option value="AI Awareness Workshop">AI Awareness Workshop</option>
                    <option value="Teacher Training">Teacher Training</option>
                    <option value="Full School AI Program">Full School AI Program</option>
                  </select>
                  <input type="number" min={1} value={schStudents} onChange={(e) => setSchStudents(Number(e.target.value))} placeholder="Est. Students" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" value={schDates} onChange={(e) => setSchDates(e.target.value)} placeholder="Preferred Dates" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <input type="text" value={schNotes} onChange={(e) => setSchNotes(e.target.value)} placeholder="Notes" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                  <div className="md:col-span-3">
                    <button type="submit" className="px-5 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">Add Partnership</button>
                  </div>
                </form>
              )}

              {partnerships.length === 0 ? (
                <p className="text-sm text-slate-500">No school requests received yet.</p>
              ) : (
                partnerships
                  .filter((s) => matchesSearch(`${s.schoolName} ${s.city} ${s.contactPerson} ${s.status}`))
                  .map((sch) => (
                    <div key={sch.id} className="p-4 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-3 text-xs">
                      {editingSchoolId === sch.id ? (
                        <form onSubmit={(e) => void handleSaveSchoolEdit(e, sch)} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <input type="text" required value={editSchoolForm.schoolName} onChange={(e) => setEditSchoolForm((p) => ({ ...p, schoolName: e.target.value }))} placeholder="School Name" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <input type="text" required value={editSchoolForm.city} onChange={(e) => setEditSchoolForm((p) => ({ ...p, city: e.target.value }))} placeholder="City" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <input type="text" required value={editSchoolForm.contactPerson} onChange={(e) => setEditSchoolForm((p) => ({ ...p, contactPerson: e.target.value }))} placeholder="Contact Person" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <input type="email" required value={editSchoolForm.email} onChange={(e) => setEditSchoolForm((p) => ({ ...p, email: e.target.value }))} placeholder="Email" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <input type="text" required value={editSchoolForm.phone} onChange={(e) => setEditSchoolForm((p) => ({ ...p, phone: e.target.value }))} placeholder="Phone" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <select value={editSchoolForm.requestType} onChange={(e) => setEditSchoolForm((p) => ({ ...p, requestType: e.target.value as SchoolPartnership['requestType'] }))} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                            <option value="AI Awareness Workshop">AI Awareness Workshop</option>
                            <option value="Teacher Training">Teacher Training</option>
                            <option value="Full School AI Program">Full School AI Program</option>
                          </select>
                          <input type="number" min={1} value={editSchoolForm.estimatedStudents} onChange={(e) => setEditSchoolForm((p) => ({ ...p, estimatedStudents: Number(e.target.value) }))} placeholder="Est. Students" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <input type="text" value={editSchoolForm.preferredDates} onChange={(e) => setEditSchoolForm((p) => ({ ...p, preferredDates: e.target.value }))} placeholder="Preferred Dates" className="px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <select value={editSchoolForm.status} onChange={(e) => setEditSchoolForm((p) => ({ ...p, status: e.target.value as SchoolPartnership['status'] }))} className="px-3 py-2 rounded-xl border border-slate-300 bg-white">
                            {(['Requested', 'In Discussion', 'Scheduled', 'Completed', 'Active Partner'] as SchoolPartnership['status'][]).map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                          <input type="text" value={editSchoolForm.notes} onChange={(e) => setEditSchoolForm((p) => ({ ...p, notes: e.target.value }))} placeholder="Internal Notes" className="sm:col-span-3 px-3 py-2 rounded-xl border border-slate-300 bg-white" />
                          <div className="sm:col-span-3 flex gap-2">
                            <button type="submit" className="px-4 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold">Save Changes</button>
                            <button type="button" onClick={() => setEditingSchoolId(null)} className="px-4 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>
                          </div>
                        </form>
                      ) : (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <div className="font-bold text-sm text-[#101641]">{sch.schoolName} ({sch.city})</div>
                            <div className="text-slate-600">{sch.requestType} · {sch.contactPerson} · {sch.phone} · {sch.email}</div>
                            {sch.preferredDates && <div className="text-slate-500">Preferred Dates: {sch.preferredDates}</div>}
                            {sch.notes && <div className="text-slate-500">Notes: {sch.notes}</div>}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              value={sch.status}
                              onChange={async (e) => {
                                if (!requireLiveDb()) return;
                                const status = e.target.value as SchoolPartnership['status'];
                                try {
                                  await createOrUpdateDoc(
                                    'school_partnerships',
                                    sch.id,
                                    {
                                      status,
                                      assignedCoordinatorUid: actorUid,
                                    },
                                    false,
                                    sch as unknown as Record<string, unknown>,
                                  );
                                  setPartnerships((p) => p.map((x) => (x.id === sch.id ? { ...x, status } : x)));
                                } catch (err) {
                                  setToast(formatWriteError(err));
                                }
                              }}
                              className="px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                            >
                              {(['Requested', 'In Discussion', 'Scheduled', 'Completed', 'Active Partner'] as SchoolPartnership['status'][]).map((st) => (
                                <option key={st}>{st}</option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSchoolId(sch.id);
                                setEditSchoolForm({
                                  schoolName: sch.schoolName,
                                  city: sch.city,
                                  contactPerson: sch.contactPerson,
                                  email: sch.email,
                                  phone: sch.phone,
                                  requestType: sch.requestType,
                                  estimatedStudents: sch.estimatedStudents || 100,
                                  preferredDates: sch.preferredDates || '',
                                  notes: sch.notes || '',
                                  status: sch.status,
                                });
                              }}
                              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-300 bg-white font-semibold"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              Edit
                            </button>
                            {isAdmin && (
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!requireLiveDb()) return;
                                  try {
                                    await removeDoc('school_partnerships', sch.id);
                                    audit('Delete School Partnership', 'school_partnerships', sch.id, sch.schoolName);
                                    setToast('School partnership deleted.');
                                    await loadAll();
                                  } catch (err) {
                                    setToast(formatWriteError(err));
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-rose-700 bg-white font-semibold"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ))
              )}
            </div>
          )}

          {tab === 'users' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleInviteStaff} className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-3 text-xs">
                <h2 className="font-bold text-[#101641] text-sm">Invite Staff Member / Teacher</h2>
                <p className="text-slate-500">
                  Invited email addresses are automatically assigned their staff role upon first verified Google sign-in.
                </p>
                <input type="text" required value={inviteName} onChange={(e) => setInviteName(e.target.value)} placeholder="Staff Full Name" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                <input type="email" required value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} placeholder="Google Email Address" className="w-full px-3 py-2 rounded-xl border border-slate-300" />
                <select value={inviteRole} onChange={(e) => setInviteRole(e.target.value as StaffInvite['role'])} className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white">
                  <option value="teacher">Teacher</option>
                  <option value="course_coordinator">Course Coordinator</option>
                  <option value="counsellor">Counsellor</option>
                  <option value="content_editor">Content Editor</option>
                  <option value="accountant">Accountant</option>
                  <option value="school_coordinator">School Coordinator</option>
                  <option value="admin">Admin</option>
                </select>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#086A9D] text-white font-semibold">Create Staff Invite</button>

                {invites.length > 0 && (
                  <div className="pt-4 space-y-2 border-t border-slate-100">
                    <div className="font-bold text-[#101641]">Staff Invites ({invites.length})</div>
                    {invites.map((inv) => (
                      <div key={inv.id} className="p-2.5 rounded-xl bg-[#F8FAFF] border border-slate-200 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#101641]">{inv.name} · {inv.role}</div>
                          <div className="text-slate-500">{inv.email} · {inv.status}</div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {inv.status !== 'revoked' && (
                            <button
                              type="button"
                              onClick={async () => {
                                if (!requireLiveDb()) return;
                                try {
                                  await createOrUpdateDoc(
                                    'staff_invites',
                                    inv.id,
                                    { status: 'revoked' },
                                    false,
                                    inv as unknown as Record<string, unknown>,
                                  );
                                  await loadAll();
                                } catch (err) {
                                  setToast(formatWriteError(err));
                                }
                              }}
                              className="px-2 py-1 rounded border border-amber-300 text-amber-800 bg-white font-semibold"
                            >
                              Revoke
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              if (!requireLiveDb()) return;
                              try {
                                await removeDoc('staff_invites', inv.id);
                                audit('Delete Staff Invite', 'staff_invites', inv.id, inv.email);
                                setToast('Invite deleted.');
                                await loadAll();
                              } catch (err) {
                                setToast(formatWriteError(err));
                              }
                            }}
                            className="px-2 py-1 rounded border border-rose-200 text-rose-700 bg-white font-semibold"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </form>

              <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="font-bold text-[#101641] text-sm">Registered Users ({users.length})</h2>
                {users.map((u) => (
                  <div key={u.uid} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200 space-y-2 text-xs">
                    {editingUserId === u.uid ? (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          if (!requireLiveDb()) return;
                          try {
                            await createOrUpdateDoc(
                              'users',
                              u.uid,
                              {
                                displayName: editUserName.trim(),
                                status: editUserStatus,
                              },
                              false,
                              u as unknown as Record<string, unknown>,
                            );
                            audit('Edit User Profile', 'users', u.uid, `${u.email} -> ${editUserStatus}`);
                            setEditingUserId(null);
                            setToast('User profile updated.');
                            await loadAll();
                          } catch (err) {
                            setToast(formatWriteError(err));
                          }
                        }}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          required
                          value={editUserName}
                          onChange={(e) => setEditUserName(e.target.value)}
                          placeholder="Display Name"
                          className="flex-1 min-w-[140px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white"
                        />
                        <select
                          value={editUserStatus}
                          disabled={u.email === 'uanusha017@gmail.com'}
                          onChange={(e) => setEditUserStatus(e.target.value as UserAccount['status'])}
                          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold"
                        >
                          <option value="active">active</option>
                          <option value="pending_consent">pending_consent</option>
                          <option value="suspended">suspended</option>
                        </select>
                        <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#086A9D] text-white font-semibold">Save</button>
                        <button type="button" onClick={() => setEditingUserId(null)} className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold">Cancel</button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="font-bold text-[#101641]">{u.displayName}</div>
                          <div className="text-slate-500">{u.email}</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <select
                            value={u.role}
                            disabled={u.email === 'uanusha017@gmail.com'}
                            onChange={async (e) => {
                              if (!requireLiveDb()) return;
                              const newRole = e.target.value as UserRole;
                              try {
                                await createOrUpdateDoc(
                                  'users',
                                  u.uid,
                                  { role: newRole },
                                  false,
                                  u as unknown as Record<string, unknown>,
                                );
                                audit('Change User Role', 'users', u.uid, `${u.email} -> ${newRole}`);
                                await loadAll();
                              } catch (err) {
                                setToast(formatWriteError(err));
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                          >
                            {(['super_admin', 'admin', 'course_coordinator', 'counsellor', 'teacher', 'content_editor', 'accountant', 'school_coordinator', 'student', 'parent'] as UserRole[]).map((r) => (
                              <option key={r} value={r}>{r}</option>
                            ))}
                          </select>
                          <span className="text-emerald-700 font-semibold">{u.status}</span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUserId(u.uid);
                              setEditUserName(u.displayName);
                              setEditUserStatus(u.status);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold"
                          >
                            <Edit3 className="w-3 h-3" />
                            Edit
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'audit' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="font-bold text-[#101641] text-sm">Integration & Configuration Readiness</h2>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  {Object.entries(integrationStatus).map(([k, v]) => (
                    <div key={k} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200">
                      <div className="text-slate-500">{k}</div>
                      <div className="font-bold text-[#101641] flex items-center gap-1 mt-0.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#086A9D]" />
                        {String(v)}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 text-xs text-slate-500">
                  API Docs available at <a href="/api/docs" target="_blank" rel="noopener noreferrer" className="text-[#086A9D] underline">/api/docs</a> &amp; <a href="/api/openapi.json" target="_blank" rel="noopener noreferrer" className="text-[#086A9D] underline">/api/openapi.json</a>.
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
                <h2 className="font-bold text-[#101641] text-sm">Recent Audit Trail ({auditLogs.length})</h2>
                {auditLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">No audit entries yet.</p>
                ) : (
                  auditLogs.slice(0, 20).map((log) => (
                    <div key={log.id} className="p-2.5 rounded-xl bg-[#F8FAFF] border border-slate-200 text-xs">
                      <div className="font-semibold text-[#101641]">{log.action} · {log.targetCollection}</div>
                      <div className="text-slate-500">{log.actorEmail} {log.details ? `— ${log.details}` : ''}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
