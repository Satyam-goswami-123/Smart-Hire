// Authentication, 3-tier INR Pricing Quota, and History Auto-Retention Store

const AUTH_STORAGE_KEY = 'smarthire_auth_user';
const PLAN_STORAGE_PREFIX = 'smarthire_plan_state_';
const DAY_MS = 24 * 60 * 60 * 1000;

export const PRICING_PLANS = [
  {
    id: 'free',
    name: 'Free Starter',
    price: '₹0',
    numericPrice: 0,
    period: 'forever',
    badge: null,
    desc: 'Try SmartHire AI with core ATS checks and instant analysis.',
    maxAnalyses: 10,
    unlimitedDays: null,
    retentionDays: 15,
    features: [
      'Up to 10 Resume & JD Analyses',
      'Instant ATS Score, Skill Match & AI Rewrites',
      'History Auto-Saved for 15 Days (Auto-Removed After)',
    ],
    cta: 'Start Free (10 Analyses)',
    highlighted: false,
  },
  {
    id: 'pack_9',
    name: 'Smart Value Pack',
    price: '₹9',
    numericPrice: 9,
    period: '30 analyses',
    badge: 'Best Value',
    desc: 'Ideal for active job applications with long-term history protection.',
    maxAnalyses: 30,
    unlimitedDays: null,
    retentionDays: 365,
    features: [
      '30 Full Resume & JD Analyses',
      'History Protected for 1 Full Year (365 Days)',
      'JD-Specific Interview Prep & Impact Breakdown',
    ],
    cta: 'Choose ₹9 Plan',
    highlighted: true,
  },
  {
    id: 'unlimited_50',
    name: 'Unlimited Pro',
    price: '₹50',
    numericPrice: 50,
    period: '/ 2 months',
    badge: 'Unlimited',
    desc: 'Unrestricted resume optimization for intensive job hunts.',
    maxAnalyses: null, // unlimited while active
    unlimitedDays: 60, // 2 months
    retentionDays: 150,
    features: [
      'Unlimited Analyses for 2 Months (60 Days)',
      'History Protected for 150 Days',
      'Full AI Career Assistant & Exportable Reports',
    ],
    cta: 'Choose ₹50 Plan',
    highlighted: false,
  },
];

export function getPlanConfig(planId) {
  return PRICING_PLANS.find((p) => p.id === planId) || PRICING_PLANS[0];
}

export function getAuthUser() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.email ? parsed : null;
  } catch {
    return null;
  }
}

export function loginUser({ uid, email, name, provider = 'Email', photoURL = null }) {
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) {
    throw new Error('A valid email address is required.');
  }

  const derivedName =
    (name && name.trim()) ||
    cleanEmail
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());

  const user = {
    uid: uid || `usr_${btoa(cleanEmail).replace(/[^a-zA-Z0-9]/g, '').slice(0, 14)}`,
    email: cleanEmail,
    name: derivedName,
    provider,
    photoURL,
    loggedInAt: Date.now(),
  };

  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));

  // Ensure a plan state exists for this user
  getPlanState(cleanEmail);

  return user;
}

export function logoutUser() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
}

function getPlanStorageKey(email) {
  const safe = (email || 'guest').trim().toLowerCase();
  return `${PLAN_STORAGE_PREFIX}${safe}`;
}

export function getPlanState(email) {
  const key = getPlanStorageKey(email);
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const state = JSON.parse(raw);
      // Auto-downgrade if Unlimited 2-month plan expired
      if (state.planId === 'unlimited_50' && state.planExpiresAt && Date.now() > state.planExpiresAt) {
        const downgraded = {
          planId: 'free',
          usedCount: 0,
          maxAnalyses: 10,
          retentionDays: 15,
          activatedAt: Date.now(),
          planExpiresAt: null,
        };
        localStorage.setItem(key, JSON.stringify(downgraded));
        return downgraded;
      }
      return state;
    }
  } catch {
    // ignore parse error
  }

  const initial = {
    planId: 'free',
    usedCount: 0,
    maxAnalyses: 10,
    retentionDays: 15,
    activatedAt: Date.now(),
    planExpiresAt: null,
  };
  localStorage.setItem(key, JSON.stringify(initial));
  return initial;
}

const DEFAULT_PROD_API_BASE = 'https://smart-backend-50047193599.development.catalystappsail.in';

export function getApiBase() {
  const viteEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  const raw = viteEnv.VITE_API_BASE_URL || (viteEnv.DEV ? 'http://localhost:5001' : DEFAULT_PROD_API_BASE);
  return String(raw).replace(/\/+$/, '');
}

export function syncPlanFromServer(email, serverUser) {
  if (!email || !serverUser) return null;
  const key = getPlanStorageKey(email);
  const nextState = {
    planId: serverUser.planId || 'free',
    usedCount: serverUser.usedCount || 0,
    maxAnalyses: serverUser.maxAnalyses !== undefined ? serverUser.maxAnalyses : 10,
    retentionDays: serverUser.retentionDays || 15,
    activatedAt: serverUser.activatedAt || Date.now(),
    planExpiresAt: serverUser.planExpiresAt || null,
  };
  localStorage.setItem(key, JSON.stringify(nextState));
  return nextState;
}

export async function activatePlanWithSync(planId, email) {
  const local = activatePlan(planId, email);
  const apiBase = getApiBase();
  if (apiBase && email) {
    try {
      const res = await fetch(`${apiBase}/api/plan/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, planId }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.user) return syncPlanFromServer(email, json.user);
      }
    } catch {
      // keep local plan activation when offline
    }
  }
  return local;
}

export async function fetchPlanFromServer(email) {
  const apiBase = getApiBase();
  if (!apiBase || !email) return getPlanState(email);
  try {
    const res = await fetch(`${apiBase}/api/plan?email=${encodeURIComponent(email)}`);
    if (res.ok) {
      const json = await res.json();
      if (json.user) return syncPlanFromServer(email, json.user);
    }
  } catch {
    // fallback to local
  }
  return getPlanState(email);
}

export function activatePlan(planId, email) {
  const cfg = getPlanConfig(planId);
  const key = getPlanStorageKey(email);
  const now = Date.now();

  const nextState = {
    planId: cfg.id,
    usedCount: 0,
    maxAnalyses: cfg.maxAnalyses,
    retentionDays: cfg.retentionDays,
    activatedAt: now,
    planExpiresAt: cfg.unlimitedDays ? now + cfg.unlimitedDays * DAY_MS : null,
  };

  localStorage.setItem(key, JSON.stringify(nextState));
  return nextState;
}

export function canRunAnalysis(email) {
  const state = getPlanState(email);
  const cfg = getPlanConfig(state.planId);

  if (state.planId === 'unlimited_50') {
    if (!state.planExpiresAt || Date.now() <= state.planExpiresAt) {
      return { allowed: true, state, config: cfg, remaining: 'Unlimited' };
    }
    return {
      allowed: false,
      state,
      config: cfg,
      remaining: 0,
      reason: 'Your 2-month Unlimited Pro plan has expired. Renew or choose a plan to continue.',
    };
  }

  const limit = state.maxAnalyses ?? cfg.maxAnalyses ?? 10;
  const used = state.usedCount || 0;
  const remaining = Math.max(0, limit - used);

  if (used >= limit) {
    return {
      allowed: false,
      state,
      config: cfg,
      remaining: 0,
      reason:
        state.planId === 'free'
          ? 'You have used all 10 free resume analyses. Upgrade to ₹9 (30 analyses) or ₹50 (2 months unlimited) to continue!'
          : `You have used all ${limit} analyses in your ₹9 pack. Upgrade again or switch to ₹50 Unlimited!`,
    };
  }

  return { allowed: true, state, config: cfg, remaining };
}

export function recordAnalysisUsage(email) {
  const state = getPlanState(email);
  const next = {
    ...state,
    usedCount: (state.usedCount || 0) + 1,
  };
  localStorage.setItem(getPlanStorageKey(email), JSON.stringify(next));
  return next;
}

export function getRetentionDays(email) {
  const state = getPlanState(email);
  return state.retentionDays || getPlanConfig(state.planId).retentionDays || 15;
}

// Auto-remove history entries older than the user's plan retention window
// Free: 15 days | ₹9 Plan: 365 days (1 year) | ₹50 Plan: 150 days
export function pruneExpiredHistory(historyList, email) {
  if (!Array.isArray(historyList)) return [];
  const retentionDays = getRetentionDays(email);
  const cutoff = Date.now() - retentionDays * DAY_MS;

  return historyList.filter((item) => {
    if (!item || typeof item.timestamp !== 'number') return true;
    return item.timestamp >= cutoff;
  });
}
