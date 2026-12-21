# NATTON SkillX Junior — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **No Self-Assigned Admin/Staff Roles**: Public users creating `/users/{userId}` may only register as `student` or `parent` (unless invited in `/staff_invites` or matching the bootstrapped admin email with verified email).
2. **PII Isolation**: Phone numbers, city, school name, guardian email, and linked student UIDs live in `/users/{userId}/private/{docId}` or private owner-scoped documents (`admissions`, `appointments`, `enquiries`, `event_registrations`, `school_partnerships`). Unauthenticated or non-owner/non-staff users cannot `get` or `list` any PII collection.
3. **Slot Uniqueness Lock**: Booking an appointment writes both `/appointments/{appointmentId}` and `/booked_slots/{slotKey}` atomically in a Firestore transaction. `booked_slots` contains zero PII and rejects duplicate slot creation via `!exists` and `allow create` rules.
4. **Payment Integrity**: Paid enrollments cannot be self-activated by a student/parent; only authorized staff/admins (or verified server-signed Razorpay flows verified by staff/admin reconciliation) can mark `status == 'Enrolled'` or `paymentStatus == 'Paid'`.
5. **Student Media & Project Consent**: `student_projects` and `media_files` are only publicly readable when `approved == true && consentVerified == true` (or `published == true && consentVerified == true`).
6. **Strict Server Timestamps & Key Allowlists**: Every document creation requires `createdAt == request.time`, every update preserves immutable fields (`createdAt`, owner UID) and enforces `affectedKeys().hasOnly(...)` + `isValid[Entity](incoming())`.

## 2. The "Dirty Dozen" Attack Payloads
1. **Privilege Escalation on Signup**: `POST /users/{uid}` with `{ role: "super_admin" }` by unprivileged user -> `PERMISSION_DENIED`.
2. **Role Mutation on Update**: `PATCH /users/{uid}` changing `role` from `"student"` to `"admin"` -> `PERMISSION_DENIED`.
3. **PII Blanket List**: `LIST /admissions` or `LIST /enquiries` by a student or parent -> `PERMISSION_DENIED` (unless scoped `where('applicantUid', '==', uid)`).
4. **Cross-Student Private Profile Read**: `GET /users/{otherUid}/private/profile` by another student -> `PERMISSION_DENIED`.
5. **Email Spoofing**: Token with `email: "uanusha017@gmail.com"` and `email_verified: false` attempting admin write -> `PERMISSION_DENIED`.
6. **Shadow Field Injection**: `CREATE /admissions/{id}` adding `{ isVerified: true, freeScholarship: true }` -> `PERMISSION_DENIED` via `hasOnly()`.
7. **Timestamp Forgery**: `CREATE /enquiries/{id}` with client-backdated `createdAt` (`!= request.time`) -> `PERMISSION_DENIED`.
8. **ID Poisoning**: `CREATE /courses/{2000-char-id}` -> `PERMISSION_DENIED` via `isValidId()`.
9. **Terminal State Override**: Updating an `Enrolled` admission back to `Under Review` as applicant -> `PERMISSION_DENIED`.
10. **Student Self-Grading**: Student updating `score` or `status: "Reviewed"` on `/assignment_submissions/{id}` -> `PERMISSION_DENIED`.
11. **Double Booking Slot Hijack**: Overwriting an existing `/booked_slots/{slotKey}` -> `PERMISSION_DENIED` (`allow create` only for non-admins).
12. **Unconsented Student Project Exposure**: `GET /student_projects/{id}` where `consentVerified: false` by public visitor -> `PERMISSION_DENIED`.
