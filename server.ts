import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import type { DecodedIdToken } from 'firebase-admin/auth';
import {
  ADMIN_COLLECTIONS,
  ALLOWED_CMS_KEYS,
  PUBLIC_CATALOG_COLLECTIONS,
  STORE_DIR,
  deleteStoreDoc,
  getAllStoreCmsSettings,
  getStoreCmsSetting,
  getStoreDeletedIds,
  getStoreDoc,
  isSafeDocId,
  listStoreCollection,
  makeServerDocId,
  reserveStoreAppointmentAtomic,
  sanitizePlainObject,
  sanitizeSafeUrl,
  sanitizeString,
  setStoreCmsSetting,
  upsertStoreDoc,
} from './serverStore.js';
import { generateLlmsTxt, generateRobotsTxt, generateSitemapXml } from './sitemap.js';

dotenv.config();

function resolveServerDir(): string {
  try {
    if (typeof __dirname === 'string' && __dirname) {
      return __dirname;
    }
  } catch {
    // ESM runtime without __dirname
  }
  try {
    const metaUrl = import.meta.url;
    if (typeof metaUrl === 'string' && metaUrl) {
      return path.dirname(fileURLToPath(metaUrl));
    }
  } catch {
    // CJS runtime without import.meta.url
  }
  return process.cwd();
}

const serverDir = resolveServerDir();

function loadFirebaseConfig(): { projectId?: string; firestoreDatabaseId?: string } {
  const candidates = [
    path.resolve(process.cwd(), 'firebase-applet-config.json'),
    path.resolve(serverDir, 'firebase-applet-config.json'),
    path.resolve(serverDir, '..', 'firebase-applet-config.json'),
  ];
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8')) as {
          projectId?: string;
          firestoreDatabaseId?: string;
        };
      }
    } catch {
      // continue trying next candidate
    }
  }
  return {
    projectId: 'hallowed-cortex-505713-q3',
    firestoreDatabaseId: 'ai-studio-5a394fa3-bd04-4f56-91bd-d151220bed74',
  };
}

const firebaseConfig = loadFirebaseConfig();

interface LazyFirebaseAdmin {
  verifyIdToken: (token: string) => Promise<DecodedIdToken>;
  getUserDoc: (uid: string) => Promise<{ role?: string; status?: string } | null>;
}

let firebaseAdminPromise: Promise<LazyFirebaseAdmin | null> | null = null;

async function getFirebaseAdmin(): Promise<LazyFirebaseAdmin | null> {
  if (firebaseAdminPromise) return firebaseAdminPromise;
  firebaseAdminPromise = (async () => {
    try {
      const [{ initializeApp, getApps }, { getAuth }, { getFirestore }] = await Promise.all([
        import('firebase-admin/app'),
        import('firebase-admin/auth'),
        import('firebase-admin/firestore'),
      ]);
      if (!getApps().length && firebaseConfig.projectId) {
        initializeApp({
          projectId: firebaseConfig.projectId,
        });
      }
      if (!getApps().length) return null;
      const auth = getAuth();
      const db = firebaseConfig.firestoreDatabaseId
        ? getFirestore(firebaseConfig.firestoreDatabaseId)
        : getFirestore();
      return {
        verifyIdToken: (token: string) => auth.verifyIdToken(token),
        getUserDoc: async (uid: string) => {
          try {
            const snap = await db.collection('users').doc(uid).get();
            return snap.exists ? (snap.data() as { role?: string; status?: string }) : null;
          } catch {
            return null;
          }
        },
      };
    } catch (err) {
      console.warn('Firebase Admin init skipped:', err instanceof Error ? err.message : String(err));
      return null;
    }
  })();
  return firebaseAdminPromise;
}

const SUPER_ADMIN_EMAIL = 'uanusha017@gmail.com';
const DEFAULT_ADMIN_EMAIL = (process.env.DEFAULT_ADMIN_EMAIL || 'nattonskillxjunior@gmail.com')
  .trim()
  .toLowerCase();
const DEFAULT_TEACHER_EMAIL = (process.env.DEFAULT_TEACHER_EMAIL || 'nattonteacher@gmail.com')
  .trim()
  .toLowerCase();
const ALLOWED_ADMIN_EMAILS = new Set([SUPER_ADMIN_EMAIL, DEFAULT_ADMIN_EMAIL]);

function resolveSessionSecret(): string {
  if (process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.trim() !== '') {
    return process.env.ADMIN_SESSION_SECRET.trim();
  }
  if (process.env.VERCEL) {
    // Derive a deployment-consistent secret across stateless Vercel Lambda instances
    // when ADMIN_SESSION_SECRET is not explicitly configured in Vercel env vars.
    const seed = [
      process.env.VERCEL_PROJECT_ID || firebaseConfig.projectId || 'nsxj',
      process.env.VERCEL_ORG_ID || firebaseConfig.firestoreDatabaseId || 'default',
      process.env.VERCEL_GIT_REPO_ID || 'nattonskillxjunior',
      process.env.DEFAULT_ADMIN_PASSWORD || '',
    ].join(':');
    return crypto.createHash('sha256').update(seed).digest('hex');
  }
  const secretFile = path.join(STORE_DIR, '.session_secret');
  try {
    if (fs.existsSync(secretFile)) {
      const existing = fs.readFileSync(secretFile, 'utf8').trim();
      if (existing.length >= 32) return existing;
    }
    const generated = crypto.randomBytes(32).toString('hex');
    fs.mkdirSync(STORE_DIR, { recursive: true });
    fs.writeFileSync(secretFile, generated, 'utf8');
    return generated;
  } catch {
    return crypto.randomBytes(32).toString('hex');
  }
}

const ADMIN_SESSION_SECRET = resolveSessionSecret();

const ADMIN_CREDS_FILE = path.join(STORE_DIR, '.admin_creds.json');

function loadClaimedAdminCreds(): { salt: string; hashHex: string } | null {
  try {
    if (fs.existsSync(ADMIN_CREDS_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(ADMIN_CREDS_FILE, 'utf8')) as {
        salt?: string;
        hashHex?: string;
      };
      if (parsed.salt && parsed.hashHex) {
        return { salt: parsed.salt, hashHex: parsed.hashHex };
      }
    }
  } catch {
    // ignore read errors
  }
  return null;
}

function saveClaimedAdminCreds(creds: { salt: string; hashHex: string }): void {
  try {
    fs.mkdirSync(STORE_DIR, { recursive: true });
    fs.writeFileSync(ADMIN_CREDS_FILE, JSON.stringify(creds), { encoding: 'utf8', mode: 0o600 });
  } catch {
    // non-fatal
  }
}

let claimedAdminCreds: { salt: string; hashHex: string } | null = loadClaimedAdminCreds();
let claimedTeacherCreds: { salt: string; hashHex: string } | null = {
  salt: '3d673b9a14dc428c724e001900dab7d4',
  hashHex:
    'b24ecf90aa2a61e576d3bc6c9b83cbbe9c1f8520d00a39e2376ff4c79f676a7b08ae3e247c107879b3d9aa3f09213513ecdba0c9baffe114bee35449e2847e4b',
};

const getConfiguredEnvPassword = (): string => (process.env.DEFAULT_ADMIN_PASSWORD || '').trim();
const getConfiguredTeacherEnvPassword = (): string => (process.env.DEFAULT_TEACHER_PASSWORD || '').trim();

const verifyPasswordAgainst = (
  candidate: string,
  envPass: string,
  claimed: { salt: string; hashHex: string } | null,
): boolean => {
  if (typeof candidate !== 'string' || candidate.length === 0 || candidate.length > 128) {
    return false;
  }
  if (envPass) {
    const a = crypto.createHash('sha256').update(candidate).digest();
    const b = crypto.createHash('sha256').update(envPass).digest();
    return crypto.timingSafeEqual(a, b);
  }
  if (claimed) {
    const derived = crypto.scryptSync(candidate, claimed.salt, 64);
    const expected = Buffer.from(claimed.hashHex, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  }
  return false;
};

const verifyAdminPassword = (candidate: string): boolean =>
  verifyPasswordAgainst(candidate, getConfiguredEnvPassword(), claimedAdminCreds);

const verifyTeacherPassword = (candidate: string): boolean =>
  verifyPasswordAgainst(candidate, getConfiguredTeacherEnvPassword(), claimedTeacherCreds);

interface CustomSessionPayload {
  uid: string;
  email: string;
  role: 'admin' | 'super_admin' | 'teacher';
  displayName: string;
  iat: number;
  exp: number;
}

const issueSessionToken = (payload: Omit<CustomSessionPayload, 'iat' | 'exp'>): string => {
  const now = Math.floor(Date.now() / 1000);
  const fullPayload: CustomSessionPayload = {
    ...payload,
    iat: now,
    exp: now + 60 * 60 * 12,
  };
  const headerB64 = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'NSXJ' })).toString('base64url');
  const bodyB64 = Buffer.from(JSON.stringify(fullPayload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`${headerB64}.${bodyB64}`)
    .digest('base64url');
  return `${headerB64}.${bodyB64}.${sig}`;
};

const verifySessionToken = (token: string): CustomSessionPayload | null => {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [headerB64, bodyB64, sigB64] = parts;
  const expectedSig = crypto
    .createHmac('sha256', ADMIN_SESSION_SECRET)
    .update(`${headerB64}.${bodyB64}`)
    .digest('base64url');
  const sigBuf = Buffer.from(sigB64, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(bodyB64, 'base64url').toString('utf8')) as CustomSessionPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.exp || parsed.exp <= now) return null;
    const email = (parsed.email || '').toLowerCase();
    if (!email) return null;
    if (ALLOWED_ADMIN_EMAILS.has(email)) return parsed;
    if (email === DEFAULT_TEACHER_EMAIL && parsed.role === 'teacher') return parsed;
    return null;
  } catch {
    return null;
  }
};

interface AuthRequest extends Request {
  user?: (DecodedIdToken & { resolvedRole?: string }) | CustomSessionPayload;
}

const getGeminiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// Isolated sliding-window rate limiter per limiter instance & client IP
const rateLimit = (maxRequests: number, windowMs: number) => {
  const buckets = new Map<string, { count: number; resetAt: number }>();
  return (req: Request, res: Response, next: NextFunction) => {
    const forwarded = req.headers['x-forwarded-for'];
    const forwardedIp =
      typeof forwarded === 'string'
        ? forwarded.split(',')[0].trim()
        : Array.isArray(forwarded)
          ? forwarded[0]?.trim() || ''
          : '';
    const ip = forwardedIp || req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    if (buckets.size > 2000) {
      for (const [k, v] of buckets.entries()) {
        if (now > v.resetAt) buckets.delete(k);
      }
    }
    const bucket = buckets.get(ip);
    if (!bucket || now > bucket.resetAt) {
      buckets.set(ip, { count: 1, resetAt: now + windowMs });
      next();
      return;
    }
    if (bucket.count >= maxRequests) {
      res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
      return;
    }
    bucket.count += 1;
    next();
  };
};

const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized: Missing bearer token.' });
    return;
  }
  const token = authHeader.slice(7).trim();

  const customSession = verifySessionToken(token);
  if (customSession) {
    req.user = customSession;
    next();
    return;
  }

  const fbAdmin = await getFirebaseAdmin();
  if (!fbAdmin) {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
    return;
  }
  try {
    const decoded = await fbAdmin.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    if (ALLOWED_ADMIN_EMAILS.has(email)) {
      req.user = {
        ...decoded,
        resolvedRole: email === SUPER_ADMIN_EMAIL ? 'super_admin' : 'admin',
      };
      next();
      return;
    }
    const userData = await fbAdmin.getUserDoc(decoded.uid);
    if (
      userData &&
      userData.status === 'active' &&
      (userData.role === 'teacher' || userData.role === 'admin' || userData.role === 'super_admin')
    ) {
      req.user = { ...decoded, resolvedRole: userData.role };
      next();
      return;
    }
    res.status(403).json({
      error: 'Forbidden: Only authorized admin or invited teacher accounts may access this endpoint.',
    });
  } catch {
    res.status(401).json({ error: 'Unauthorized: Invalid or expired session token.' });
  }
};

const sanitizeText = (val: unknown, maxLen = 2000): string => {
  if (typeof val !== 'string') return '';
  return val.replace(/[<>]/g, '').trim().slice(0, maxLen);
};

const isSafeWebhookUrl = (urlStr: string | undefined): boolean => {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '169.254.169.254' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'NATTON SkillX Junior Platform API',
    version: '1.0.0',
    description:
      'Backend API for NATTON SkillX Junior educational platform covering AI services, Razorpay payment verification, integration status, notifications, and SEO endpoints. Core CRUD and RBAC persistence run via Firebase Firestore with enforced security rules.',
  },
  servers: [{ url: process.env.APP_URL || 'http://localhost:3000' }],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/api/health': {
      get: { summary: 'Health check', responses: { '200': { description: 'Service status' } } },
    },
    '/api/auth/status': {
      get: { summary: 'Authorized admin login configuration status', responses: { '200': { description: 'Auth readiness' } } },
    },
    '/api/auth/setup': {
      post: { summary: 'First-run password setup for the single authorized default login', responses: { '200': { description: 'Signed session token' } } },
    },
    '/api/auth/login': {
      post: { summary: 'Password sign-in for the single authorized default login', responses: { '200': { description: 'Signed session token' } } },
    },
    '/api/auth/teacher-status': {
      get: { summary: 'Teacher portal login configuration status', responses: { '200': { description: 'Teacher auth readiness' } } },
    },
    '/api/auth/teacher-setup': {
      post: { summary: 'First-run password setup for the teacher portal account', responses: { '200': { description: 'Signed teacher session token' } } },
    },
    '/api/auth/teacher-login': {
      post: { summary: 'Password sign-in for the teacher portal account', responses: { '200': { description: 'Signed teacher session token' } } },
    },
    '/api/auth/session': {
      get: { summary: 'Verify active Bearer session', security: [{ BearerAuth: [] }], responses: { '200': { description: 'Authenticated account' } } },
    },
    '/api/integrations/status': {
      get: { summary: 'Configured external integrations status', responses: { '200': { description: 'Status flags' } } },
    },
    '/api/ai/recommend': {
      post: { summary: 'AI Course Recommendation', responses: { '200': { description: 'Recommended tracks' } } },
    },
    '/api/ai/faq-chat': {
      post: { summary: 'AI FAQ Chatbot grounded in live courses & FAQs', responses: { '200': { description: 'Answer' } } },
    },
    '/api/ai/tutor': {
      post: {
        summary: 'AI Learning Assistant (English & Kannada)',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Tutor explanation' } },
      },
    },
    '/api/ai/generate-quiz': {
      post: {
        summary: 'AI Quiz Draft Generator for teachers',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Draft quiz JSON' } },
      },
    },
    '/api/ai/generate-syllabus': {
      post: {
        summary: 'AI Syllabus Proposal Generator',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Draft syllabus JSON' } },
      },
    },
    '/api/ai/generate-lesson': {
      post: {
        summary: 'AI Lesson Content Generator',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Draft lesson content' } },
      },
    },
    '/api/ai/performance-insights': {
      post: {
        summary: 'AI Performance Summary Insights',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Learning insights' } },
      },
    },
    '/api/ai/blog-draft': {
      post: {
        summary: 'AI Blog Draft & SEO Assistant',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Draft blog article' } },
      },
    },
    '/api/payments/config': {
      get: { summary: 'Razorpay configuration status', responses: { '200': { description: 'Payment config' } } },
    },
    '/api/payments/create-order': {
      post: {
        summary: 'Create Razorpay payment order',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Razorpay order details' } },
      },
    },
    '/api/payments/verify-signature': {
      post: {
        summary: 'Verify Razorpay HMAC payment signature',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Verification result' } },
      },
    },
    '/api/integrations/sync-sheet': {
      post: {
        summary: 'Sync record to Google Sheets webhook when configured',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Sync status' } },
      },
    },
    '/api/notifications/dispatch': {
      post: {
        summary: 'Dispatch email or WhatsApp notification via configured provider',
        security: [{ BearerAuth: [] }],
        responses: { '200': { description: 'Delivery status' } },
      },
    },
  },
};

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);

  // Security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  const jsonParser = express.json({ limit: '1mb' });
  app.use((req, res, next) => {
    if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
      next();
      return;
    }
    if (req.readableEnded && req.body !== undefined) {
      next();
      return;
    }
    jsonParser(req, res, next);
  });

  // Health & Config
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'NATTON SkillX Junior',
      timestamp: new Date().toISOString(),
    });
  });

  // Restricted Auth Routes (Super Admin + Single Authorized User Only)
  const authRateLimit = rateLimit(300, 60_000);

  app.get('/api/auth/status', (_req, res) => {
    const hasEnv = Boolean(getConfiguredEnvPassword());
    const hasClaimed = Boolean(claimedAdminCreds);
    res.json({
      defaultUsername: DEFAULT_ADMIN_EMAIL,
      passwordConfigured: hasEnv || hasClaimed,
      needsSetup: !hasEnv && !hasClaimed,
    });
  });

  app.post('/api/auth/setup', authRateLimit, (req, res) => {
    if (getConfiguredEnvPassword() || claimedAdminCreds) {
      res.status(409).json({ error: 'Admin password is already configured. Please sign in.' });
      return;
    }
    const username = sanitizeText(req.body?.username, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username !== DEFAULT_ADMIN_EMAIL) {
      res.status(403).json({ error: 'Access restricted: only the authorized admin username is allowed.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedAdminCreds = { salt, hashHex };
    saveClaimedAdminCreds(claimedAdminCreds);

    const user = {
      uid: 'default_admin_user',
      email: DEFAULT_ADMIN_EMAIL,
      displayName: 'NATTON SkillX Junior Admin',
      role: 'admin' as const,
      status: 'active' as const,
    };
    const token = issueSessionToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    });
    res.json({ token, user });
  });

  app.post('/api/auth/login', authRateLimit, (req, res) => {
    const username = sanitizeText(req.body?.username, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username !== DEFAULT_ADMIN_EMAIL) {
      res.status(403).json({ error: 'Access restricted: parent/guardian logins are disabled. Only Super Admin and the authorized account may sign in.' });
      return;
    }
    if (!getConfiguredEnvPassword() && !claimedAdminCreds) {
      res.status(409).json({ error: 'First-run password setup is required before signing in.' });
      return;
    }
    if (!verifyAdminPassword(password)) {
      res.status(401).json({ error: 'Invalid username or password.' });
      return;
    }
    const user = {
      uid: 'default_admin_user',
      email: DEFAULT_ADMIN_EMAIL,
      displayName: 'NATTON SkillX Junior Admin',
      role: 'admin' as const,
      status: 'active' as const,
    };
    const token = issueSessionToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    });
    res.json({ token, user });
  });

  app.get('/api/auth/teacher-status', (_req, res) => {
    const hasEnv = Boolean(getConfiguredTeacherEnvPassword());
    const hasClaimed = Boolean(claimedTeacherCreds);
    res.json({
      defaultUsername: DEFAULT_TEACHER_EMAIL,
      passwordConfigured: hasEnv || hasClaimed,
      needsSetup: !hasEnv && !hasClaimed,
    });
  });

  app.post('/api/auth/teacher-setup', authRateLimit, (req, res) => {
    if (getConfiguredTeacherEnvPassword() || claimedTeacherCreds) {
      res.status(409).json({ error: 'Teacher password is already configured. Please sign in.' });
      return;
    }
    const username = sanitizeText(req.body?.username, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username !== DEFAULT_TEACHER_EMAIL) {
      res.status(403).json({ error: 'Access restricted: use the authorized Teacher Portal email or Google Teacher Sign-In.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hashHex = crypto.scryptSync(password, salt, 64).toString('hex');
    claimedTeacherCreds = { salt, hashHex };

    const user = {
      uid: 'default_teacher_user',
      email: DEFAULT_TEACHER_EMAIL,
      displayName: 'NATTON SkillX Junior Faculty',
      role: 'teacher' as const,
      status: 'active' as const,
    };
    const token = issueSessionToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    });
    res.json({ token, user });
  });

  app.post('/api/auth/teacher-login', authRateLimit, (req, res) => {
    const username = sanitizeText(req.body?.username, 200).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    if (username !== DEFAULT_TEACHER_EMAIL) {
      res.status(403).json({ error: 'Access restricted: parent/guardian logins are disabled. Use your authorized Faculty credentials or Google Teacher Sign-In.' });
      return;
    }
    if (!getConfiguredTeacherEnvPassword() && !claimedTeacherCreds) {
      res.status(409).json({ error: 'First-run faculty password setup is required before signing in.' });
      return;
    }
    if (!verifyTeacherPassword(password)) {
      res.status(401).json({ error: 'Invalid faculty username or password.' });
      return;
    }
    const user = {
      uid: 'default_teacher_user',
      email: DEFAULT_TEACHER_EMAIL,
      displayName: 'NATTON SkillX Junior Faculty',
      role: 'teacher' as const,
      status: 'active' as const,
    };
    const token = issueSessionToken({
      uid: user.uid,
      email: user.email,
      role: user.role,
      displayName: user.displayName,
    });
    res.json({ token, user });
  });

  app.get('/api/auth/session', requireAuth, (req: AuthRequest, res) => {
    const u = req.user;
    const email = (u?.email || '').toLowerCase();
    const role =
      u && 'resolvedRole' in u && u.resolvedRole
        ? u.resolvedRole
        : u && 'role' in u && u.role
          ? u.role
          : email === SUPER_ADMIN_EMAIL
            ? 'super_admin'
            : 'admin';
    res.json({
      user: {
        uid: u?.uid || 'default_admin_user',
        email,
        displayName:
          (u && 'displayName' in u && u.displayName) ||
          (email === SUPER_ADMIN_EMAIL
            ? 'Super Admin'
            : role === 'teacher'
              ? 'NATTON SkillX Junior Faculty'
              : 'NATTON SkillX Junior Admin'),
        role,
        status: 'active',
      },
    });
  });

  app.get('/api/integrations/status', (_req, res) => {
    const ai = getGeminiClient();
    const razorpayConfigured = Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
    const sheetsConfigured = isSafeWebhookUrl(process.env.GOOGLE_SHEETS_WEBHOOK_URL);
    const emailConfigured = isSafeWebhookUrl(process.env.EMAIL_NOTIFICATION_WEBHOOK_URL);
    const whatsappConfigured = isSafeWebhookUrl(process.env.WHATSAPP_NOTIFICATION_WEBHOOK_URL);
    res.json({
      geminiAi: Boolean(ai),
      razorpay: razorpayConfigured,
      razorpayMode: process.env.RAZORPAY_KEY_ID?.startsWith('rzp_live_') ? 'live' : 'test',
      googleSheets: sheetsConfigured,
      emailProvider: emailConfigured,
      whatsappProvider: whatsappConfigured,
      googleAnalytics: Boolean(process.env.VITE_GA_MEASUREMENT_ID),
      firebaseAuth: Boolean(firebaseConfig.projectId),
    });
  });

  // OpenAPI & Docs
  app.get('/api/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });

  app.get('/api/docs', (_req, res) => {
    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>NATTON SkillX Junior — API Documentation</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #F8FAFF; color: #101641; margin: 0; padding: 32px; line-height: 1.6; }
    .wrap { max-width: 960px; margin: 0 auto; background: #fff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; }
    h1 { margin-top: 0; }
    .ep { border-top: 1px solid #e2e8f0; padding: 14px 0; }
    code { background: #f1f5f9; padding: 2px 6px; border-radius: 6px; font-size: 0.9em; }
    .method { display: inline-block; font-weight: 700; color: #086A9D; min-width: 58px; }
  </style>
</head>
<body>
  <div class="wrap">
    <h1>NATTON SkillX Junior — OpenAPI Reference</h1>
    <p>Machine-readable specification: <a href="/api/openapi.json">/api/openapi.json</a></p>
    ${Object.entries(openApiSpec.paths)
      .map(([route, methods]) =>
        Object.entries(methods as Record<string, { summary: string }>)
          .map(
            ([m, info]) =>
              `<div class="ep"><span class="method">${m.toUpperCase()}</span> <code>${route}</code> — ${info.summary}</div>`,
          )
          .join(''),
      )
      .join('')}
  </div>
</body>
</html>`;
    res.type('text/html').send(html);
  });

  // ---------------- Gemini AI Routes ----------------

  app.post('/api/ai/recommend', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        configured: false,
        error: 'AI Course Recommender is currently unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }
    const studentClass = sanitizeText(req.body?.studentClass, 40);
    const interests = sanitizeText(req.body?.interests, 300);
    const experience = sanitizeText(req.body?.experience, 100);
    const goals = sanitizeText(req.body?.goals, 300);
    const catalogSummary = sanitizeText(JSON.stringify(req.body?.catalog || []), 4000);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Recommend the best NATTON SkillX Junior course(s) for:
Class/Role: ${studentClass}
Interests: ${interests}
Experience level: ${experience}
Learning goals: ${goals}

Available courses from database:
${catalogSummary}

Rules: Only recommend courses from the provided list. Do not invent fees, schedules, or outcomes. Keep language warm, parent-friendly, and concise.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              recommendedSlugs: { type: Type.ARRAY, items: { type: Type.STRING } },
              reasoning: { type: Type.STRING },
              suggestedNextStep: { type: Type.STRING },
            },
          },
        },
      });
      const data = JSON.parse((response.text ?? '{}').trim());
      res.json({ configured: true, ...data });
    } catch (err: any) {
      res.status(502).json({
        configured: true,
        error: err?.message || 'Failed to generate AI recommendation.',
      });
    }
  });

  app.post('/api/ai/faq-chat', async (req, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        configured: false,
        error: 'nattonskillxjunior AI Agent is currently using live FAQ lookup because GEMINI_API_KEY is not configured.',
      });
      return;
    }
    const question = sanitizeText(req.body?.question, 500);
    const currentRoute = sanitizeText(req.body?.currentRoute || '/', 100);
    const context = sanitizeText(JSON.stringify(req.body?.context || {}), 8000);
    if (!question) {
      res.status(400).json({ error: 'Please enter a question.' });
      return;
    }
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Current Website Route: ${currentRoute}\nUser Question: ${question}\n\nVerified Platform Facts:\n${context}`,
        config: {
          systemInstruction:
            'You are nattonskillxjunior, the helpful AI Agent for NATTON SkillX Junior (Natton Technologies Private Limited). Answer strictly using the Verified Platform Facts provided (AI Explorer & Creator Classes 4–12, AI for Teachers institutional/custom program with NO public fee listed—direct teachers/schools to /contact?subject=AI+for+Teachers+Program, Weekday ₹1,999 Online / Weekend ₹999 Offline plans, Hubballi & Bengaluru offices, phone +91 7795512226, email juniornattonskillx@gmail.com). Never invent fees, batch seats, or policies not in context. Do not use the word "robotics"; use "smart automation" or "autonomous rover". Also return 3 dynamic follow-up questions strictly grounded in this website and 1-2 relevant website page links (valid routes like /courses, /courses/ai-explorer-creator, /courses/ai-for-teachers, /playground, /admission, /book-demo, /schools, /events, /contact, /resources/faqs, /teacher-login).',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              answer: { type: Type.STRING },
              suggestedQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendedPages: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    path: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        answer?: string;
        suggestedQuestions?: string[];
        recommendedPages?: Array<{ label: string; path: string }>;
      };
      res.json({
        configured: true,
        answer: parsed.answer || 'Please contact +91 7795512226 or visit our Contact page for details.',
        suggestedQuestions: Array.isArray(parsed.suggestedQuestions) ? parsed.suggestedQuestions.slice(0, 3) : [],
        recommendedPages: Array.isArray(parsed.recommendedPages) ? parsed.recommendedPages.slice(0, 3) : [],
      });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'AI agent error.' });
    }
  });

  app.post('/api/ai/tutor', requireAuth, async (req: AuthRequest, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        configured: false,
        error: 'AI Learning Assistant is unavailable because GEMINI_API_KEY is not configured.',
      });
      return;
    }
    const topic = sanitizeText(req.body?.topic, 160);
    const question = sanitizeText(req.body?.question, 600);
    const language = req.body?.language === 'Kannada' ? 'Kannada (with simple English technical terms)' : 'Simple English';
    const studentClass = sanitizeText(req.body?.studentClass || 'Class 4 to 12', 40);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Topic: ${topic}\nStudent Level: ${studentClass}\nPreferred Language: ${language}\nQuestion: ${question}`,
        config: {
          systemInstruction:
            'You are RoboX, the nattonskillxjunior Study Mentor for school students (Class 4 to 12). Explain concepts clearly with age-appropriate analogies and zero unsafe content. Never ask for personal information. If asked in Kannada mode, explain clearly in Kannada script alongside helpful English keywords.',
        },
      });
      res.json({ configured: true, reply: response.text || '' });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'Tutor service failed.' });
    }
  });

  app.post('/api/ai/generate-quiz', requireAuth, async (req: AuthRequest, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ configured: false, error: 'GEMINI_API_KEY is not configured.' });
      return;
    }
    const topic = sanitizeText(req.body?.topic, 200);
    const difficulty = sanitizeText(req.body?.difficulty || 'Beginner', 30);
    const count = Math.min(Math.max(Number(req.body?.count || 4), 2), 10);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate ${count} age-appropriate multiple-choice draft quiz questions on "${topic}" at ${difficulty} level for school students. Require teacher review before publishing.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              questions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prompt: { type: Type.STRING },
                    options: { type: Type.ARRAY, items: { type: Type.STRING } },
                    correctIndex: { type: Type.INTEGER },
                    explanation: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });
      res.json({ configured: true, draft: JSON.parse((response.text ?? '{}').trim()) });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'Failed to generate draft quiz.' });
    }
  });

  app.post('/api/ai/generate-syllabus', requireAuth, async (req: AuthRequest, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ configured: false, error: 'GEMINI_API_KEY is not configured.' });
      return;
    }
    const targetClass = sanitizeText(req.body?.targetClass, 60);
    const subject = sanitizeText(req.body?.subject, 160);
    const level = sanitizeText(req.body?.level, 40);
    const duration = sanitizeText(req.body?.duration, 60);

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create a draft proposed syllabus for NATTON SkillX Junior:
Target Class: ${targetClass}
Subject: ${subject}
Level: ${level}
Duration: ${duration}
Note: This is a draft proposal for admin/teacher review.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              objectives: { type: Type.ARRAY, items: { type: Type.STRING } },
              modules: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    topics: { type: Type.ARRAY, items: { type: Type.STRING } },
                  },
                },
              },
              projects: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
          },
        },
      });
      res.json({ configured: true, draft: JSON.parse((response.text ?? '{}').trim()) });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'Failed to generate syllabus draft.' });
    }
  });

  app.post('/api/ai/generate-lesson', requireAuth, async (req: AuthRequest, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ configured: false, error: 'GEMINI_API_KEY is not configured.' });
      return;
    }
    const title = sanitizeText(req.body?.title, 160);
    const targetClass = sanitizeText(req.body?.targetClass || 'Class 4–12', 60);
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Create draft educational lesson notes, a hands-on activity, real-world examples, and 2 practice questions for "${title}" (${targetClass}). Mark clearly as draft notes for teacher review.`,
      });
      res.json({ configured: true, content: response.text || '' });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'Failed to generate lesson draft.' });
    }
  });

  app.post('/api/ai/performance-insights', requireAuth, async (req: AuthRequest, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ configured: false, error: 'GEMINI_API_KEY is not configured.' });
      return;
    }
    const metricsSummary = sanitizeText(JSON.stringify(req.body?.metrics || {}), 3000);
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Summarize learning progress and suggest constructive practice activities based on these anonymized learning metrics (no consequential grading decisions; teachers make all final evaluations):\n${metricsSummary}`,
      });
      res.json({ configured: true, insights: response.text || '' });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'Failed to generate performance insights.' });
    }
  });

  app.post('/api/ai/blog-draft', requireAuth, async (req: AuthRequest, res) => {
    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({ configured: false, error: 'GEMINI_API_KEY is not configured.' });
      return;
    }
    const topic = sanitizeText(req.body?.topic, 200);
    const category = sanitizeText(req.body?.category || 'AI for Students', 80);
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Write an educational, parent-friendly and student-friendly draft blog post for NATTON SkillX Junior on "${topic}" (Category: ${category}). Do not invent student statistics or testimonials.`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              excerpt: { type: Type.STRING },
              content: { type: Type.STRING },
              seoTitle: { type: Type.STRING },
              metaDescription: { type: Type.STRING },
              readingTime: { type: Type.STRING },
            },
          },
        },
      });
      res.json({ configured: true, draft: JSON.parse((response.text ?? '{}').trim()) });
    } catch (err: any) {
      res.status(502).json({ configured: true, error: err?.message || 'Failed to generate blog draft.' });
    }
  });

  // ---------------- Razorpay Payments ----------------

  app.get('/api/payments/config', (_req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const configured = Boolean(keyId && keySecret);
    res.json({
      configured,
      keyId: configured ? keyId : null,
      mode: keyId.startsWith('rzp_live_') ? 'live' : 'test',
    });
  });

  app.post('/api/payments/create-order', requireAuth, async (req: AuthRequest, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) {
      res.status(503).json({
        configured: false,
        error: 'Razorpay credentials are not configured on the server. Authorized staff can record offline payments.',
      });
      return;
    }
    const amountInr = Number(req.body?.amountInr || 0);
    const receipt = sanitizeText(req.body?.receipt || `NSXJ-${Date.now()}`, 40);
    if (!Number.isFinite(amountInr) || amountInr <= 0) {
      res.status(400).json({ error: 'Valid positive fee amount is required.' });
      return;
    }

    try {
      const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(amountInr * 100),
          currency: 'INR',
          receipt,
        }),
      });
      const data = await rzpRes.json();
      if (!rzpRes.ok) {
        res.status(rzpRes.status).json({ error: data?.error?.description || 'Razorpay order creation failed.' });
        return;
      }
      res.json({ configured: true, order: data });
    } catch (err: any) {
      res.status(502).json({ error: err?.message || 'Unable to connect to Razorpay.' });
    }
  });

  app.post('/api/payments/verify-signature', requireAuth, (req: AuthRequest, res) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      res.status(503).json({ verified: false, error: 'Razorpay secret not configured.' });
      return;
    }
    const orderId = sanitizeText(req.body?.razorpay_order_id, 128);
    const paymentId = sanitizeText(req.body?.razorpay_payment_id, 128);
    const signature = sanitizeText(req.body?.razorpay_signature, 256);
    if (!orderId || !paymentId || !signature) {
      res.status(400).json({ verified: false, error: 'Missing Razorpay signature parameters.' });
      return;
    }
    const expected = crypto.createHmac('sha256', keySecret).update(`${orderId}|${paymentId}`).digest('hex');
    const expectedBuf = Buffer.from(expected, 'utf8');
    const sigBuf = Buffer.from(signature, 'utf8');
    const verified = expectedBuf.length === sigBuf.length && crypto.timingSafeEqual(expectedBuf, sigBuf);
    if (!verified) {
      res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
      return;
    }
    res.json({ verified: true, orderId, paymentId });
  });

  app.post('/api/payments/webhook', (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      res.status(503).json({ error: 'Razorpay webhook secret not configured.' });
      return;
    }
    const sig = String(req.headers['x-razorpay-signature'] || '');
    const expected = crypto.createHmac('sha256', webhookSecret).update(JSON.stringify(req.body)).digest('hex');
    const valid =
      sig.length === expected.length &&
      crypto.timingSafeEqual(Buffer.from(sig, 'utf8'), Buffer.from(expected, 'utf8'));
    if (!valid) {
      res.status(400).json({ error: 'Invalid webhook signature.' });
      return;
    }
    res.json({ received: true });
  });

  // ---------------- Optional Google Sheets & Notification Dispatch ----------------

  app.post('/api/integrations/sync-sheet', requireAuth, async (req: AuthRequest, res) => {
    const webhook = process.env.GOOGLE_SHEETS_WEBHOOK_URL;
    if (!isSafeWebhookUrl(webhook)) {
      res.json({
        synced: false,
        status: 'not_configured',
        message: 'GOOGLE_SHEETS_WEBHOOK_URL is not configured. Record safely persisted in primary database.',
      });
      return;
    }
    try {
      const sheetRes = await fetch(webhook!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          worksheet: sanitizeText(req.body?.worksheet, 60),
          recordId: sanitizeText(req.body?.recordId, 128),
          payload: req.body?.payload || {},
          syncedAt: new Date().toISOString(),
        }),
      });
      if (!sheetRes.ok) {
        res.status(502).json({ synced: false, status: 'failed', message: `Webhook returned HTTP ${sheetRes.status}` });
        return;
      }
      res.json({ synced: true, status: 'delivered' });
    } catch (err: any) {
      res.status(502).json({ synced: false, status: 'failed', message: err?.message || 'Sheet sync error' });
    }
  });

  app.post('/api/notifications/dispatch', requireAuth, async (req: AuthRequest, res) => {
    const channel = req.body?.channel === 'whatsapp' ? 'whatsapp' : 'email';
    const targetUrl =
      channel === 'whatsapp'
        ? process.env.WHATSAPP_NOTIFICATION_WEBHOOK_URL
        : process.env.EMAIL_NOTIFICATION_WEBHOOK_URL;

    if (!isSafeWebhookUrl(targetUrl)) {
      res.json({
        delivered: false,
        deliveryStatus: 'not_configured',
        message: `${channel.toUpperCase()} provider webhook not configured. Stored as in-app notification.`,
      });
      return;
    }

    try {
      const resp = await fetch(targetUrl!, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          to: sanitizeText(req.body?.to, 200),
          subject: sanitizeText(req.body?.subject, 160),
          body: sanitizeText(req.body?.body, 1000),
          template: sanitizeText(req.body?.template, 80),
        }),
      });
      if (!resp.ok) {
        res.json({ delivered: false, deliveryStatus: 'failed', message: `HTTP ${resp.status}` });
        return;
      }
      res.json({ delivered: true, deliveryStatus: 'delivered' });
    } catch (err: any) {
      res.json({ delivered: false, deliveryStatus: 'failed', message: err?.message || 'Provider error' });
    }
  });

  // ---------------- Cross-Device Public Forms & Catalog Routes ----------------

  const publicFormRateLimit = rateLimit(300, 60_000);

  const getCallerRole = (req: AuthRequest): string => {
    const u = req.user;
    if (!u) return '';
    if ('resolvedRole' in u && u.resolvedRole) return u.resolvedRole;
    if ('role' in u && u.role) return u.role;
    const email = (u.email || '').toLowerCase();
    return email === SUPER_ADMIN_EMAIL ? 'super_admin' : ALLOWED_ADMIN_EMAILS.has(email) ? 'admin' : '';
  };

  const STAFF_VIEW_ROLES: Record<string, string[]> = {
    admissions: ['super_admin', 'admin', 'course_coordinator', 'counsellor', 'accountant'],
    enrollments: ['super_admin', 'admin', 'course_coordinator', 'counsellor', 'accountant', 'teacher'],
    appointments: ['super_admin', 'admin', 'counsellor', 'school_coordinator', 'course_coordinator'],
    booked_slots: ['super_admin', 'admin', 'counsellor', 'school_coordinator', 'course_coordinator'],
    event_registrations: ['super_admin', 'admin', 'content_editor', 'school_coordinator', 'course_coordinator'],
    student_projects: ['super_admin', 'admin', 'content_editor', 'school_coordinator', 'course_coordinator', 'teacher'],
    testimonials: ['super_admin', 'admin', 'content_editor'],
    enquiries: ['super_admin', 'admin', 'counsellor', 'school_coordinator'],
    payments: ['super_admin', 'admin', 'accountant'],
    school_partnerships: ['super_admin', 'admin', 'school_coordinator'],
    courses: ['super_admin', 'admin', 'course_coordinator', 'content_editor', 'teacher'],
    batches: ['super_admin', 'admin', 'course_coordinator', 'content_editor', 'teacher'],
    events: ['super_admin', 'admin', 'course_coordinator', 'content_editor', 'school_coordinator'],
    blogs: ['super_admin', 'admin', 'content_editor', 'course_coordinator'],
    faqs: ['super_admin', 'admin', 'content_editor', 'course_coordinator'],
    media_files: ['super_admin', 'admin', 'content_editor', 'course_coordinator'],
    certificates: ['super_admin', 'admin', 'course_coordinator', 'teacher'],
    users: ['super_admin', 'admin'],
    staff_invites: ['super_admin', 'admin'],
    audit_logs: ['super_admin', 'admin'],
    consent_records: ['super_admin', 'admin'],
  };

  const canAccessCollection = (role: string, collectionName: string): boolean => {
    if (role === 'super_admin' || role === 'admin') return true;
    return Boolean(STAFF_VIEW_ROLES[collectionName]?.includes(role));
  };

  app.post('/api/public/admissions', publicFormRateLimit, (req, res) => {
    const body = req.body || {};
    const studentName = sanitizeString(body.studentName, 120);
    const studentClass = sanitizeString(body.studentClass, 30);
    const parentName = sanitizeString(body.parentName, 120);
    const parentEmail = sanitizeString(body.parentEmail, 200);
    const parentPhone = sanitizeString(body.parentPhone, 30);
    const city = sanitizeString(body.city || 'Hubballi', 80);
    const schoolName = sanitizeString(body.schoolName || 'Not Specified', 160) || 'Not Specified';
    const courseId = isSafeDocId(body.courseId) ? body.courseId : 'course_ai_explorer_creator';
    const courseTitle = sanitizeString(body.courseTitle || 'AI Explorer & Creator (Classes 4–12)', 160);
    const mode = body.mode === 'Offline' ? 'Offline' : 'Online';

    if (!studentName || !studentClass || !parentName || !parentEmail || !parentPhone) {
      res.status(400).json({ error: 'Student and guardian contact details are required.' });
      return;
    }
    if (body.guardianConsent !== true || body.privacyAccepted !== true) {
      res.status(400).json({ error: 'Guardian consent and privacy acknowledgement are required.' });
      return;
    }

    const id = isSafeDocId(body.id) ? body.id : makeServerDocId('adm');
    const applicationId =
      typeof body.applicationId === 'string' && /^NSXJ-\d{4}-\d{4,8}$/.test(body.applicationId.trim())
        ? body.applicationId.trim()
        : `NSXJ-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;

    upsertStoreDoc(
      'admissions',
      id,
      {
        applicationId,
        applicantUid: isSafeDocId(body.applicantUid) ? body.applicantUid : 'public_guest',
        studentName,
        studentClass,
        dobOrAge: sanitizeString(body.dobOrAge, 30),
        schoolName,
        city,
        parentName,
        parentEmail,
        parentPhone,
        courseId,
        courseTitle,
        mode,
        preferredLanguage: sanitizeString(body.preferredLanguage || 'English', 40),
        notes: sanitizeString(body.notes, 1000),
        guardianConsent: true,
        privacyAccepted: true,
        status: 'Application Submitted',
        paymentStatus: 'Unpaid',
      },
      true,
    );

    upsertStoreDoc(
      'consent_records',
      makeServerDocId('cns'),
      {
        userUid: isSafeDocId(body.applicantUid) ? body.applicantUid : 'public_guest',
        studentName,
        guardianName: parentName,
        guardianEmail: parentEmail,
        consentType: 'admission',
        granted: true,
      },
      true,
    );

    res.json({ id, applicationId });
  });

  app.post('/api/public/enquiries', publicFormRateLimit, (req, res) => {
    const body = req.body || {};
    const name = sanitizeString(body.name, 120);
    const email = sanitizeString(body.email, 200);
    const phone = sanitizeString(body.phone, 30);
    const message = sanitizeString(body.message, 2000);
    if (!name || !email || !phone || !message) {
      res.status(400).json({ error: 'Name, email, phone, and message are required.' });
      return;
    }
    const id = isSafeDocId(body.id) ? body.id : makeServerDocId('enq');
    upsertStoreDoc(
      'enquiries',
      id,
      {
        submitterUid: isSafeDocId(body.submitterUid) ? body.submitterUid : 'public_guest',
        name,
        email,
        phone,
        studentClass: sanitizeString(body.studentClass, 40),
        source: sanitizeString(body.source || 'Contact Page', 80),
        subject: sanitizeString(body.subject || 'General Enquiry', 160),
        message,
        pipelineStage: 'New',
      },
      true,
    );
    res.json({ id });
  });

  app.post('/api/public/appointments', publicFormRateLimit, (req, res) => {
    const body = req.body || {};
    const parentName = sanitizeString(body.parentName, 120);
    const email = sanitizeString(body.email, 200);
    const phone = sanitizeString(body.phone, 30);
    const date = sanitizeString(body.date, 20);
    const timeSlot = sanitizeString(body.timeSlot, 30);
    const mode = body.mode === 'Offline' ? 'Offline' : 'Online';
    if (!parentName || !email || !phone || !date || !timeSlot) {
      res.status(400).json({ error: 'Date, time slot, and parent contact details are required.' });
      return;
    }
    const appointmentId = isSafeDocId(body.appointmentId) ? body.appointmentId : makeServerDocId('appt');
    const slotKey = isSafeDocId(body.slotKey)
      ? body.slotKey
      : `${date}__${timeSlot}__${mode}`.replace(/[^a-zA-Z0-9_-]/g, '_');

    try {
      const result = reserveStoreAppointmentAtomic({
        appointmentId,
        slotKey,
        requesterUid: isSafeDocId(body.requesterUid) ? body.requesterUid : 'public_guest',
        parentName,
        studentClass: sanitizeString(body.studentClass, 40),
        email,
        phone,
        appointmentType: sanitizeString(body.appointmentType || 'Free AI Consultation & Demo', 100),
        mode,
        date,
        timeSlot,
        message: sanitizeString(body.message, 1000),
      });
      res.json(result);
    } catch (err: any) {
      res.status(409).json({ error: err?.message || 'Time slot already reserved.' });
    }
  });

  app.post('/api/public/school-partnerships', publicFormRateLimit, (req, res) => {
    const body = req.body || {};
    const schoolName = sanitizeString(body.schoolName, 180);
    const city = sanitizeString(body.city, 80);
    const contactPerson = sanitizeString(body.contactPerson, 120);
    const email = sanitizeString(body.email, 200);
    const phone = sanitizeString(body.phone, 30);
    if (!schoolName || !city || !contactPerson || !email || !phone) {
      res.status(400).json({ error: 'All school contact fields are required.' });
      return;
    }
    const allowedTypes = new Set(['AI Awareness Workshop', 'Teacher Training', 'Full School AI Program']);
    const requestType = allowedTypes.has(body.requestType) ? body.requestType : 'AI Awareness Workshop';
    const id = isSafeDocId(body.id) ? body.id : makeServerDocId('sch');
    upsertStoreDoc(
      'school_partnerships',
      id,
      {
        requesterUid: isSafeDocId(body.requesterUid) ? body.requesterUid : 'public_guest',
        schoolName,
        city,
        contactPerson,
        email,
        phone,
        requestType,
        estimatedStudents: Math.max(1, Math.floor(Number(body.estimatedStudents || 100))),
        preferredDates: sanitizeString(body.preferredDates, 120),
        notes: sanitizeString(body.notes, 1500),
        status: 'Requested',
      },
      true,
    );
    res.json({ id });
  });

  app.post('/api/public/event-registrations', publicFormRateLimit, (req, res) => {
    const body = req.body || {};
    const eventId = isSafeDocId(body.eventId) ? body.eventId : '';
    const eventTitle = sanitizeString(body.eventTitle, 160);
    const participantName = sanitizeString(body.participantName, 120);
    const email = sanitizeString(body.email, 200);
    const phone = sanitizeString(body.phone, 30);
    if (!eventId || !eventTitle || !participantName || !email || !phone) {
      res.status(400).json({ error: 'Event and participant contact details are required.' });
      return;
    }

    let status: 'Confirmed' | 'Waitlisted' = body.status === 'Waitlisted' ? 'Waitlisted' : 'Confirmed';
    const existingEvent = getStoreDoc('events', eventId);
    if (existingEvent) {
      const cap = Number(existingEvent.capacity || 60);
      const regCount = Number(existingEvent.registeredCount || 0);
      if (regCount >= cap) {
        status = 'Waitlisted';
      } else {
        status = 'Confirmed';
        upsertStoreDoc(
          'events',
          eventId,
          { registeredCount: regCount + 1 },
          false,
        );
      }
    }

    const registrationId = isSafeDocId(body.registrationId) ? body.registrationId : makeServerDocId('evreg');
    upsertStoreDoc(
      'event_registrations',
      registrationId,
      {
        eventId,
        eventTitle,
        registrantUid: isSafeDocId(body.registrantUid) ? body.registrantUid : 'public_guest',
        participantName,
        parentOrContactName: sanitizeString(body.parentOrContactName, 120),
        email,
        phone,
        studentClass: sanitizeString(body.studentClass, 40),
        schoolName: sanitizeString(body.schoolName, 160),
        status,
      },
      true,
    );
    res.json({ registrationId, status });
  });

  app.get('/api/public/catalog/:collection', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const col = req.params.collection;
    if (!PUBLIC_CATALOG_COLLECTIONS.has(col)) {
      res.status(400).json({ error: 'Invalid public catalog collection.' });
      return;
    }
    const allItems = listStoreCollection(col);
    const deletedIds = getStoreDeletedIds(col);

    const items = allItems.filter((item) => {
      if (col === 'blogs') return item.status === 'published';
      if (col === 'courses' || col === 'events' || col === 'faqs') return item.published === true;
      if (col === 'student_projects') return item.approved === true && item.consentVerified === true;
      if (col === 'testimonials') return item.approved === true;
      if (col === 'media_files') return item.published === true && item.consentVerified === true;
      if (col === 'booked_slots') {
        const dateFilter = typeof req.query.date === 'string' ? req.query.date : '';
        return item.status === 'active' && (!dateFilter || item.date === dateFilter);
      }
      return true;
    });

    res.json({ items, deletedIds });
  });

  app.get('/api/public/cms/:key', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const key = req.params.key;
    if (!ALLOWED_CMS_KEYS.has(key)) {
      res.status(400).json({ error: 'Invalid CMS setting key.' });
      return;
    }
    res.json({ payload: getStoreCmsSetting(key) });
  });

  app.get('/api/public/certificates/:code', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const code = req.params.code;
    if (!isSafeDocId(code)) {
      res.status(400).json({ error: 'Invalid certificate code.' });
      return;
    }
    const cert = getStoreDoc('certificates', code);
    res.json({ certificate: cert });
  });

  // Protected Admin & Staff Sync / CRUD Endpoints
  app.get('/api/admin/sync', requireAuth, (req: AuthRequest, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const role = getCallerRole(req);
    if (!role) {
      res.status(403).json({ error: 'Forbidden.' });
      return;
    }

    const collections: Record<string, Record<string, unknown>[]> = {};
    const deletedIds: Record<string, string[]> = {};
    for (const col of ADMIN_COLLECTIONS) {
      if (canAccessCollection(role, col)) {
        collections[col] = listStoreCollection(col);
        deletedIds[col] = getStoreDeletedIds(col);
      }
    }

    res.json({
      collections,
      deletedIds,
      cmsSettings: getAllStoreCmsSettings(),
    });
  });

  app.post('/api/admin/collection/:collection', requireAuth, (req: AuthRequest, res) => {
    const col = req.params.collection;
    const role = getCallerRole(req);
    if (!ADMIN_COLLECTIONS.has(col)) {
      res.status(400).json({ error: 'Invalid collection.' });
      return;
    }
    if (!canAccessCollection(role, col)) {
      res.status(403).json({ error: 'Forbidden for your role.' });
      return;
    }
    const rawId = req.body?.id;
    const id = isSafeDocId(rawId) ? rawId : makeServerDocId(col.slice(0, 3));
    const payload = sanitizePlainObject(req.body?.data || {});
    if (col === 'blogs') {
      if (payload.featuredImageUrl) {
        payload.featuredImageUrl = sanitizeSafeUrl(payload.featuredImageUrl, 400);
      }
      if (!payload.publishedAt) {
        payload.publishedAt = new Date().toISOString().slice(0, 10);
      }
    }
    const saved = upsertStoreDoc(col, id, payload, true);
    res.json({ id, item: saved });
  });

  app.patch('/api/admin/collection/:collection/:id', requireAuth, (req: AuthRequest, res) => {
    const col = req.params.collection;
    const id = req.params.id;
    const role = getCallerRole(req);
    if (!ADMIN_COLLECTIONS.has(col) || !isSafeDocId(id)) {
      res.status(400).json({ error: 'Invalid collection or document ID.' });
      return;
    }
    if (!canAccessCollection(role, col)) {
      res.status(403).json({ error: 'Forbidden for your role.' });
      return;
    }
    const seedBase = req.body?.seedBase ? sanitizePlainObject(req.body.seedBase) : {};
    const existing = getStoreDoc(col, id);
    const updates = sanitizePlainObject(req.body?.data || {});
    const merged = existing ? updates : { ...seedBase, ...updates };
    const saved = upsertStoreDoc(col, id, merged, !existing);
    res.json({ id, item: saved });
  });

  app.delete('/api/admin/collection/:collection/:id', requireAuth, (req: AuthRequest, res) => {
    const col = req.params.collection;
    const id = req.params.id;
    const role = getCallerRole(req);
    if (!ADMIN_COLLECTIONS.has(col) || !isSafeDocId(id)) {
      res.status(400).json({ error: 'Invalid collection or document ID.' });
      return;
    }
    if (role !== 'super_admin' && role !== 'admin') {
      res.status(403).json({ error: 'Only admins can delete records.' });
      return;
    }
    deleteStoreDoc(col, id);
    res.json({ deleted: true, id });
  });

  app.put('/api/admin/cms/:key', requireAuth, (req: AuthRequest, res) => {
    const key = req.params.key;
    const role = getCallerRole(req);
    if (!ALLOWED_CMS_KEYS.has(key)) {
      res.status(400).json({ error: 'Invalid CMS setting key.' });
      return;
    }
    if (!['super_admin', 'admin', 'content_editor', 'course_coordinator'].includes(role)) {
      res.status(403).json({ error: 'Forbidden for your role.' });
      return;
    }
    const rawPayload = req.body?.payload && typeof req.body.payload === 'object' && !Array.isArray(req.body.payload)
      ? req.body.payload
      : {};
    setStoreCmsSetting(key, { ...rawPayload, _updatedAtMs: Date.now() });
    res.json({ saved: true, key });
  });

  // Automated SEO Sitemap, Robots & LLMs Discovery Files (powered by sitemap.ts)
  app.get('/sitemap.xml', (_req, res) => {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(generateSitemapXml());
  });

  app.get('/robots.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(generateRobotsTxt());
  });

  app.get('/llms.txt', (_req, res) => {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.send(generateLlmsTxt());
  });

  // JSON error handler for API routes
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (!res.headersSent) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Internal server error.',
      });
    }
  });

  return app;
}

export async function createApp() {
  const app = createApiApp();

  // Vite dev middleware or static production build (skipped on Vercel where CDN + vercel.json serve dist/)
  if (!process.env.VERCEL) {
    if (process.env.NODE_ENV !== 'production') {
      const vitePkg = 'vite';
      const { createServer: createViteServer } = await import(/* @vite-ignore */ vitePkg);
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distPath = path.resolve(serverDir, 'dist');
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        const indexFile = path.join(distPath, 'index.html');
        if (fs.existsSync(indexFile)) {
          res.sendFile(indexFile);
        } else {
          res.status(404).send('Production build not found.');
        }
      });
    }
  }

  return app;
}

if (!process.env.VERCEL) {
  const PORT = Number(process.env.PORT || 3000);
  createApp().then((app) => {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`NATTON SkillX Junior server listening on http://0.0.0.0:${PORT}`);
    });
  });
}
