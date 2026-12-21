import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, googleAuthProvider, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import { apiFetch, setCustomAuthToken } from '../services/firestoreService.ts';
import type { StaffInvite, UserAccount, UserPrivateProfile, UserRole } from '../types/platform.ts';

const SUPER_ADMIN_EMAIL = 'uanusha017@gmail.com';
const SINGLE_AUTHORIZED_EMAIL = 'nattonskillxjunior@gmail.com';
const ALLOWED_ADMIN_EMAILS = new Set([SUPER_ADMIN_EMAIL, SINGLE_AUTHORIZED_EMAIL]);

interface AuthContextValue {
  firebaseUser: User | null;
  firebaseLinked: boolean;
  authMode: 'firebase' | 'custom_session' | null;
  account: UserAccount | null;
  privateProfile: UserPrivateProfile | null;
  authReady: boolean;
  loadingProfile: boolean;
  signInWithGoogle: () => Promise<UserAccount | null>;
  signInTeacherWithGoogle: () => Promise<UserAccount | null>;
  signInWithDefaultCredentials: (username: string, password: string) => Promise<UserAccount>;
  setupDefaultAdminPassword: (username: string, password: string) => Promise<UserAccount>;
  signInAsTeacher: (username: string, password: string) => Promise<UserAccount>;
  setupTeacherPassword: (username: string, password: string) => Promise<UserAccount>;
  logout: () => Promise<void>;
  updatePrivateProfile: (updates: Partial<UserPrivateProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
  isStaff: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authMode, setAuthMode] = useState<'firebase' | 'custom_session' | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [privateProfile, setPrivateProfile] = useState<UserPrivateProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(false);

  const inFlightSyncRef = useRef<Map<string, Promise<UserAccount | null>>>(new Map());

  const findTeacherInvite = async (normalizedEmail: string): Promise<(StaffInvite & { id: string }) | null> => {
    try {
      const snap = await getDocs(
        query(collection(db, 'staff_invites'), where('email', '==', normalizedEmail), limit(5)),
      );
      const activeInvite = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<StaffInvite, 'id'>) }))
        .find((inv) => inv.role === 'teacher' && inv.status !== 'revoked');
      return activeInvite || null;
    } catch {
      return null;
    }
  };

  const runSyncAccount = async (user: User, allowTeacherPortal = false): Promise<UserAccount | null> => {
    setLoadingProfile(true);
    try {
      const normalizedEmail = (user.email || '').trim().toLowerCase();
      if (!user.emailVerified) {
        await signOut(auth);
        setAccount(null);
        setPrivateProfile(null);
        setAuthMode(null);
        throw new Error('Verified Google email is required to sign in.');
      }

      const isAuthorizedAdmin = ALLOWED_ADMIN_EMAILS.has(normalizedEmail);
      const userRef = doc(db, 'users', user.uid);
      let existingSnap = null;
      try {
        existingSnap = await getDoc(userRef);
      } catch (err) {
        if (isAuthorizedAdmin) {
          handleFirestoreError(err, OperationType.GET, `users/${user.uid}`);
        }
      }

      let resolvedRole: UserRole | null = isAuthorizedAdmin
        ? normalizedEmail === SUPER_ADMIN_EMAIL
          ? 'super_admin'
          : 'admin'
        : null;
      let resolvedInviteId: string | undefined;

      if (!resolvedRole) {
        if (existingSnap?.exists()) {
          const data = existingSnap.data() as UserAccount;
          if (data.role === 'teacher' && data.status === 'active') {
            resolvedRole = 'teacher';
            resolvedInviteId = data.inviteId;
          }
        }
        if (!resolvedRole) {
          const invite = await findTeacherInvite(normalizedEmail);
          if (invite) {
            resolvedRole = 'teacher';
            resolvedInviteId = invite.id;
          }
        }
      }

      if (!resolvedRole) {
        await signOut(auth);
        setAccount(null);
        setPrivateProfile(null);
        setAuthMode(null);
        throw new Error(
          allowTeacherPortal
            ? 'No active Teacher invite found for this Google account. Contact Admin or sign in with Faculty Portal credentials.'
            : 'Access restricted: parent and guardian logins are disabled. Only Super Admin, authorized Admin, and invited Teachers may sign in.',
        );
      }

      let resolvedAccount: UserAccount;

      if (existingSnap?.exists()) {
        resolvedAccount = existingSnap.data() as UserAccount;
        if (resolvedAccount.role !== resolvedRole || resolvedAccount.status !== 'active') {
          try {
            await updateDoc(userRef, {
              role: resolvedRole,
              status: 'active',
              updatedAt: serverTimestamp(),
            });
            resolvedAccount = { ...resolvedAccount, role: resolvedRole, status: 'active' };
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
          }
        }
      } else {
        const safeEmail = (user.email || normalizedEmail).trim().slice(0, 200);
        const safeDisplayName = (
          user.displayName ||
          (resolvedRole === 'super_admin'
            ? 'Super Admin'
            : resolvedRole === 'teacher'
              ? 'NATTON SkillX Junior Faculty'
              : 'NATTON SkillX Junior Admin')
        )
          .trim()
          .slice(0, 120);

        const newDoc: Record<string, unknown> = {
          uid: user.uid,
          email: safeEmail,
          displayName: safeDisplayName,
          role: resolvedRole,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };
        if (resolvedInviteId) {
          newDoc.inviteId = resolvedInviteId;
        }

        try {
          await setDoc(userRef, newDoc);
          resolvedAccount = {
            uid: user.uid,
            email: safeEmail,
            displayName: safeDisplayName,
            role: resolvedRole,
            status: 'active',
            ...(resolvedInviteId ? { inviteId: resolvedInviteId } : {}),
          };
        } catch (createErr) {
          const retrySnap = await getDoc(userRef).catch(() => null);
          if (retrySnap && retrySnap.exists()) {
            resolvedAccount = retrySnap.data() as UserAccount;
          } else {
            handleFirestoreError(createErr, OperationType.CREATE, `users/${user.uid}`);
          }
        }
      }

      setAccount(resolvedAccount);
      setAuthMode('firebase');

      const privRef = doc(db, 'users', user.uid, 'private', 'profile');
      try {
        const privSnap = await getDoc(privRef);
        if (privSnap.exists()) {
          setPrivateProfile(privSnap.data() as UserPrivateProfile);
        } else {
          setPrivateProfile({
            uid: user.uid,
            consentGiven: false,
            linkedStudentUids: [],
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${user.uid}/private/profile`);
      }

      return resolvedAccount;
    } finally {
      setLoadingProfile(false);
    }
  };

  const syncAccount = (user: User, allowTeacherPortal = false): Promise<UserAccount | null> => {
    const existing = inFlightSyncRef.current.get(user.uid);
    if (existing) return existing;

    const promise = runSyncAccount(user, allowTeacherPortal).finally(() => {
      inFlightSyncRef.current.delete(user.uid);
    });
    inFlightSyncRef.current.set(user.uid, promise);
    return promise;
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await syncAccount(user);
        } catch (err) {
          console.error(err);
        }
      } else {
        setAuthMode((prev) => {
          if (prev === 'firebase') {
            setAccount(null);
            setPrivateProfile(null);
            return null;
          }
          return prev;
        });
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const signInWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    setCustomAuthToken(null);
    return syncAccount(cred.user, false);
  };

  const signInTeacherWithGoogle = async () => {
    const cred = await signInWithPopup(auth, googleAuthProvider);
    setCustomAuthToken(null);
    return syncAccount(cred.user, true);
  };

  const completeCustomLogin = async (
    endpoint: '/api/auth/login' | '/api/auth/setup' | '/api/auth/teacher-login' | '/api/auth/teacher-setup',
    username: string,
    password: string,
  ): Promise<UserAccount> => {
    setLoadingProfile(true);
    try {
      const normalized = username.trim().toLowerCase();
      const data = await apiFetch<{ token: string; user: UserAccount }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ username: normalized, password }),
      });

      setCustomAuthToken(data.token);
      setAccount(data.user);
      setAuthMode('custom_session');

      // Also link Firebase Auth silently when Email/Password provider is configured in Firebase Console
      try {
        const fbCred = await signInWithEmailAndPassword(auth, normalized, password);
        if (fbCred.user.emailVerified) {
          const synced = await syncAccount(fbCred.user, endpoint.includes('teacher'));
          if (synced) return synced;
        }
      } catch {
        // Server-verified custom session remains active
      }

      return data.user;
    } finally {
      setLoadingProfile(false);
    }
  };

  const signInWithDefaultCredentials = (username: string, password: string) =>
    completeCustomLogin('/api/auth/login', username, password);

  const setupDefaultAdminPassword = (username: string, password: string) =>
    completeCustomLogin('/api/auth/setup', username, password);

  const signInAsTeacher = (username: string, password: string) =>
    completeCustomLogin('/api/auth/teacher-login', username, password);

  const setupTeacherPassword = (username: string, password: string) =>
    completeCustomLogin('/api/auth/teacher-setup', username, password);

  const logout = async () => {
    setCustomAuthToken(null);
    setAuthMode(null);
    setAccount(null);
    setPrivateProfile(null);
    if (auth.currentUser) {
      await signOut(auth);
    }
  };

  const updatePrivateProfile = async (updates: Partial<UserPrivateProfile>) => {
    if (!firebaseUser) return;
    const privRef = doc(db, 'users', firebaseUser.uid, 'private', 'profile');
    const merged = { ...privateProfile, ...updates };
    const cleanPayload: Record<string, unknown> = {
      uid: firebaseUser.uid,
      updatedAt: serverTimestamp(),
    };
    if (typeof merged.phone === 'string') cleanPayload.phone = merged.phone.slice(0, 30);
    if (typeof merged.city === 'string') cleanPayload.city = merged.city.slice(0, 80);
    if (typeof merged.schoolName === 'string') cleanPayload.schoolName = merged.schoolName.slice(0, 160);
    if (typeof merged.studentClass === 'string') cleanPayload.studentClass = merged.studentClass.slice(0, 30);
    if (typeof merged.guardianName === 'string') cleanPayload.guardianName = merged.guardianName.slice(0, 120);
    if (typeof merged.guardianEmail === 'string') cleanPayload.guardianEmail = merged.guardianEmail.slice(0, 200);
    if (typeof merged.consentGiven === 'boolean') cleanPayload.consentGiven = merged.consentGiven;
    if (Array.isArray(merged.linkedStudentUids)) {
      cleanPayload.linkedStudentUids = merged.linkedStudentUids.slice(0, 10);
    }

    try {
      await setDoc(privRef, cleanPayload, { merge: true });
      setPrivateProfile((prev) => ({ uid: firebaseUser.uid, ...prev, ...updates }));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${firebaseUser.uid}/private/profile`);
    }
  };

  const refreshProfile = async () => {
    if (firebaseUser) {
      await syncAccount(firebaseUser);
    }
  };

  const isAdmin = Boolean(account && (account.role === 'super_admin' || account.role === 'admin'));
  const isStaff = Boolean(account && (isAdmin || account.role === 'teacher'));

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        firebaseLinked: Boolean(firebaseUser),
        authMode,
        account,
        privateProfile,
        authReady,
        loadingProfile,
        signInWithGoogle,
        signInTeacherWithGoogle,
        signInWithDefaultCredentials,
        setupDefaultAdminPassword,
        signInAsTeacher,
        setupTeacherPassword,
        logout,
        updatePrivateProfile,
        refreshProfile,
        isStaff,
        isAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
