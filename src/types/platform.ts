export type UserRole =
  | 'super_admin'
  | 'admin'
  | 'course_coordinator'
  | 'counsellor'
  | 'teacher'
  | 'content_editor'
  | 'accountant'
  | 'school_coordinator'
  | 'student'
  | 'parent';

export const STAFF_ROLES: UserRole[] = [
  'super_admin',
  'admin',
  'course_coordinator',
  'counsellor',
  'teacher',
  'content_editor',
  'accountant',
  'school_coordinator',
];

export interface UserAccount {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'active' | 'pending_consent' | 'suspended';
  inviteId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateProfile {
  uid: string;
  phone?: string;
  city?: string;
  schoolName?: string;
  studentClass?: string;
  guardianName?: string;
  guardianEmail?: string;
  consentGiven?: boolean;
  linkedStudentUids?: string[];
  updatedAt?: unknown;
}

export interface StaffInvite {
  id: string;
  email: string;
  name: string;
  role: Exclude<UserRole, 'student' | 'parent'>;
  status: 'pending' | 'accepted' | 'revoked';
  invitedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SyllabusModule {
  title: string;
  topics: string[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  program: 'AI Explorer & Creator' | 'AI Explorer' | 'AI Creator' | 'AI for Teachers' | 'Proposed Track';
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced';
  targetClass: string;
  mode: 'Online' | 'Offline' | 'Online & Offline';
  duration: string;
  feeAmount: number;
  billingPeriod: string;
  isDraftProposal: boolean;
  published: boolean;
  summary: string;
  objectives?: string[];
  syllabus?: SyllabusModule[];
  projects?: string[];
  devices?: string;
  certificationCriteria?: string;
  instructorName?: string;
  thumbnailUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CourseLesson {
  id: string;
  courseId: string;
  title: string;
  moduleTitle: string;
  orderIndex: number;
  contentType: 'text' | 'video' | 'exercise' | 'quiz';
  body: string;
  videoUrl?: string;
  durationMinutes?: number;
  published: boolean;
}

export interface Batch {
  id: string;
  name: string;
  courseId: string;
  courseTitle: string;
  teacherUid?: string;
  teacherName?: string;
  scheduleDays: string;
  scheduleTime: string;
  mode: 'Online' | 'Offline';
  location?: string;
  meetingLink?: string;
  capacity: number;
  enrolledCount: number;
  status: 'Open' | 'Full' | 'In Progress' | 'Completed';
  startDate?: string;
  endDate?: string;
}

export type AdmissionStatus =
  | 'Application Submitted'
  | 'Under Review'
  | 'Consultation'
  | 'Approved'
  | 'Payment Pending'
  | 'Enrolled'
  | 'Info Requested'
  | 'Rejected';

export interface Admission {
  id: string;
  applicationId: string;
  applicantUid: string;
  studentName: string;
  studentClass: string;
  dobOrAge?: string;
  schoolName: string;
  city: string;
  parentName: string;
  parentEmail: string;
  parentPhone: string;
  courseId: string;
  courseTitle: string;
  batchId?: string;
  mode: 'Online' | 'Offline';
  preferredLanguage?: string;
  notes?: string;
  guardianConsent: boolean;
  privacyAccepted: boolean;
  status: AdmissionStatus;
  counsellorUid?: string;
  paymentStatus: 'Unpaid' | 'Pending' | 'Paid' | 'Offline Approved';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Enrollment {
  id: string;
  studentUid: string;
  parentUid?: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
  batchId: string;
  teacherUid?: string;
  admissionId?: string;
  completedLessonIds?: string[];
  progressPercent: number;
  stars: number;
  badges?: string[];
  status: 'active' | 'completed' | 'paused';
}

export interface Assignment {
  id: string;
  courseId: string;
  batchId?: string;
  teacherUid: string;
  title: string;
  instructions: string;
  dueDate: string;
  maxScore: number;
  published: boolean;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  courseId: string;
  studentUid: string;
  studentName: string;
  teacherUid?: string;
  submissionText: string;
  projectUrl?: string;
  status: 'Submitted' | 'Reviewed' | 'Needs Revision';
  score?: number;
  feedback?: string;
}

export interface QuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface Quiz {
  id: string;
  courseId: string;
  teacherUid: string;
  title: string;
  difficulty?: 'Beginner' | 'Intermediate' | 'Advanced';
  questions: QuizQuestion[];
  published: boolean;
}

export interface AttendanceRecord {
  id: string;
  batchId: string;
  courseId: string;
  studentUid: string;
  studentName: string;
  teacherUid: string;
  sessionDate: string;
  status: 'Present' | 'Absent' | 'Late' | 'Excused';
  notes?: string;
}

export interface Appointment {
  id: string;
  requesterUid: string;
  parentName: string;
  studentClass?: string;
  email: string;
  phone: string;
  appointmentType: string;
  mode: 'Online' | 'Offline';
  date: string;
  timeSlot: string;
  slotKey: string;
  message?: string;
  status: 'Pending' | 'Confirmed' | 'Rescheduled' | 'Completed' | 'Cancelled' | 'No Show';
  counsellorUid?: string;
  meetingLink?: string;
}

export interface JuniorEvent {
  id: string;
  slug: string;
  title: string;
  description: string;
  eventType: string;
  location: string;
  mode: 'Online' | 'Offline' | 'Hybrid';
  startDateTime: string;
  endDateTime?: string;
  registrationFee: number;
  capacity: number;
  registeredCount: number;
  published: boolean;
  featuredImageUrl?: string;
}

export interface EventRegistration {
  id: string;
  eventId: string;
  eventTitle: string;
  registrantUid: string;
  participantName: string;
  parentOrContactName?: string;
  email: string;
  phone: string;
  studentClass?: string;
  schoolName?: string;
  status: 'Confirmed' | 'Waitlisted' | 'Attended' | 'Cancelled';
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags?: string[];
  featured?: boolean;
  authorName: string;
  authorBio?: string;
  readingTime: string;
  featuredImageUrl?: string;
  status: 'draft' | 'published';
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  publishedAt?: string;
}

export type PipelineStage =
  | 'New'
  | 'Contacted'
  | 'Interested'
  | 'Demo Booked'
  | 'Follow-up'
  | 'Enrolled'
  | 'Closed';

export interface Enquiry {
  id: string;
  submitterUid: string;
  name: string;
  email: string;
  phone: string;
  studentClass?: string;
  source: string;
  subject?: string;
  message: string;
  pipelineStage: PipelineStage;
  assignedCounsellorUid?: string;
  followUpDate?: string;
  internalNotes?: string;
  createdAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  payerUid: string;
  admissionId?: string;
  studentName: string;
  courseTitle: string;
  amount: number;
  discount?: number;
  currency: string;
  method: 'Razorpay' | 'Offline Cash' | 'Bank Transfer' | 'UPI';
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  invoiceNumber: string;
  status: 'Created' | 'Paid' | 'Offline Approved' | 'Failed' | 'Refunded';
  createdAt?: unknown;
}

export interface CertificateRecord {
  id: string;
  certificateCode: string;
  recipientUid: string;
  recipientName: string;
  title: string;
  courseOrEventTitle: string;
  issuedBy: string;
  issuedDate: string;
  status: 'Issued' | 'Revoked';
}

export interface SchoolPartnership {
  id: string;
  requesterUid: string;
  schoolName: string;
  city: string;
  contactPerson: string;
  email: string;
  phone: string;
  requestType: 'AI Awareness Workshop' | 'Teacher Training' | 'Full School AI Program';
  estimatedStudents?: number;
  preferredDates?: string;
  status: 'Requested' | 'In Discussion' | 'Scheduled' | 'Completed' | 'Active Partner';
  assignedCoordinatorUid?: string;
  notes?: string;
}

export interface StudentProject {
  id: string;
  title: string;
  category: string;
  studentFirstName: string;
  studentClass: string;
  summary: string;
  demoUrl?: string;
  consentVerified: boolean;
  approved: boolean;
}

export interface Testimonial {
  id: string;
  authorName: string;
  authorRole: string;
  quote: string;
  approved: boolean;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  orderIndex: number;
  published: boolean;
}

export interface MediaFile {
  id: string;
  title: string;
  category: 'Session Photo' | 'Illustration' | 'Brochure' | 'Video' | 'Document';
  url: string;
  altText: string;
  consentVerified: boolean;
  published: boolean;
}

export interface PricingPlanConfig {
  id: string;
  title: string;
  days: string;
  timing: string;
  mode: 'Online' | 'Offline';
  feeInr: number;
  billingLabel: string;
  durationNote: string;
  taxNote: string;
  admissionOpen: boolean;
  discountNote: string;
}

export interface SlotConfig {
  weekdays: number[]; // 0=Sun..6=Sat
  slots: string[];
  holidays: string[];
  maxPerSlot: number;
  appointmentDurationMinutes: number;
}

export interface PageSeoRule {
  routePath: string;
  label: string;
  title: string;
  description: string;
  keywords: string;
  ogImageUrl?: string;
  noIndex?: boolean;
}

export interface SeoSettingsConfig {
  siteName: string;
  titleTemplate: string;
  defaultTitle: string;
  defaultDescription: string;
  defaultKeywords: string;
  canonicalBaseUrl: string;
  defaultOgImageUrl: string;
  twitterCard: 'summary_large_image' | 'summary';
  twitterHandle: string;
  robotsIndex: boolean;
  googleSiteVerification: string;
  schemaOrgEnabled: boolean;
  schemaOrgName: string;
  schemaOrgDescription: string;
  schemaOrgPhone: string;
  schemaOrgEmail: string;
  pages: PageSeoRule[];
}
