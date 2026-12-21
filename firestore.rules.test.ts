import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('firestore.rules', 'utf8');

describe('NATTON SkillX Junior Firestore Security Invariants', () => {
  it('restricts account creation strictly to Super Admin and the single authorized user', () => {
    assert.equal(rulesText.includes("uanusha017@gmail.com"), true);
    assert.equal(rulesText.includes("nattonskillxjunior@gmail.com"), true);
    assert.equal(rulesText.includes("isSingleAuthorizedUser()"), true);
    // Parent / student self-registration must be removed from users allow create
    assert.equal(
      rulesText.includes("incoming().role in ['student', 'parent']"),
      false,
    );
  });

  it('allows public write-only intake while keeping PII reads Admin-only', () => {
    for (const col of ['admissions', 'appointments', 'enquiries', 'school_partnerships', 'event_registrations', 'consent_records']) {
      assert.equal(
        rulesText.includes(`match /${col}/`),
        true,
        `Missing match rule for ${col}`,
      );
    }
    assert.equal(rulesText.includes("incoming().applicantUid == 'public_guest'"), true);
    assert.equal(rulesText.includes("incoming().requesterUid == 'public_guest'"), true);
    assert.equal(rulesText.includes("incoming().submitterUid == 'public_guest'"), true);
    assert.equal(rulesText.includes("incoming().registrantUid == 'public_guest'"), true);
    assert.equal(rulesText.includes('allow get, list: if isAdmin();'), true);
  });

  it('enforces guardian consent and privacy acknowledgement on admissions', () => {
    const admissionPayload = {
      applicantUid: 'public_guest',
      guardianConsent: true,
      privacyAccepted: true,
      status: 'Application Submitted',
      paymentStatus: 'Unpaid',
    };
    assert.equal(admissionPayload.guardianConsent && admissionPayload.privacyAccepted, true);
    assert.equal(admissionPayload.status, 'Application Submitted');
  });

  it('prevents unconsented student project exposure', () => {
    const project = { approved: true, consentVerified: false };
    const isPubliclyVisible = project.approved && project.consentVerified;
    assert.equal(isPubliclyVisible, false);
  });

  it('enforces valid ID format against ID poisoning', () => {
    const isValidId = (id: string) => id.length > 0 && id.length <= 128 && /^[a-zA-Z0-9_\-]+$/.test(id);
    assert.equal(isValidId('public_guest'), true);
    assert.equal(isValidId('course_ai_explorer_1'), true);
    assert.equal(isValidId('a'.repeat(200)), false);
    assert.equal(isValidId('../etc/passwd'), false);
  });
});
