import React, { useState } from 'react';
import { signInWithPopup, updateProfile } from 'firebase/auth';
import {
  LayoutGrid,
  ArrowLeft,
  Mail,
  User,
  KeyRound,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Lock,
} from 'lucide-react';
import { auth, isFirebaseConfigured, googleProvider } from '../../utils/firebase';
import {
  getApiBase,
  loginUser,
  syncPlanFromServer,
} from '../../utils/authAndPlanStore';
import { loadUserProfile, saveUserProfile } from '../../utils/profileStore';
import './LoginPage.css';

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z" />
      <path fill="#34A853" d="M3.7 7.4l3.2 2.3C7.8 7.6 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.3 4.9z" />
      <path fill="#FBBC05" d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.5c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3.3 4.9 5.5 8.8 5.5z" />
      <path fill="#4285F4" d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.3-1.1 2.4-2.1 3.1l3 2.5c1.8-1.6 2.7-4.1 2.7-7.9z" />
    </svg>
  );
}

function formatGoogleError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in window was closed before completing.';
    case 'auth/operation-not-allowed':
    case 'auth/configuration-not-found':
      return 'Google sign-in is not enabled yet in Firebase Console → Authentication → Sign-in method.';
    case 'auth/unauthorized-domain':
      return `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`;
    default:
      return err?.message || 'Google sign-in failed. Please try again.';
  }
}

export default function LoginPage({ onSuccess, onCancel, reasonText }) {
  // Steps: 'entry' | 'otp' | 'name'
  const [step, setStep] = useState('entry');
  const [provider, setProvider] = useState('Email'); // 'Email' | 'Google'
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [name, setName] = useState('');
  const [pendingUserMeta, setPendingUserMeta] = useState(null);
  const [infoMsg, setInfoMsg] = useState('');
  const [error, setError] = useState('');
  const [isBusy, setIsBusy] = useState(false);

  const apiBase = getApiBase();

  const finishAndSaveSession = (userPayload) => {
    const user = loginUser({
      uid: userPayload.uid,
      email: userPayload.email,
      name: userPayload.name,
      provider: userPayload.provider || provider,
      photoURL: userPayload.photoURL || null,
    });

    syncPlanFromServer(user.email, userPayload);

    const existingProfile = loadUserProfile();
    saveUserProfile({
      ...existingProfile,
      name: user.name,
      email: user.email,
      provider: user.provider,
      avatar:
        existingProfile.avatar && !existingProfile.avatar.startsWith('data:image/svg')
          ? existingProfile.avatar
          : userPayload.photoURL || existingProfile.avatar,
    });

    if (onSuccess) onSuccess(user);
  };

  // 1. Send Email OTP via Backend SMTP
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setInfoMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!apiBase) {
      setError('Backend API URL is required to send SMTP verification emails.');
      return;
    }

    setIsBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to send verification OTP.');

      setProvider('Email');
      setEmail(cleanEmail);
      setStep('otp');
      setInfoMsg(`We sent a 6-digit verification code to ${cleanEmail}.`);
    } catch (err) {
      setError(err.message || 'Could not send verification email.');
    } finally {
      setIsBusy(false);
    }
  };

  // 2. Verify 6-digit Email OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setInfoMsg('');

    const cleanOtp = otpCode.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter the 6-digit OTP code from your email.');
      return;
    }

    setIsBusy(true);
    try {
      const res = await fetch(`${apiBase}/api/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, code: cleanOtp }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'OTP verification failed.');

      if (json.needsName) {
        setPendingUserMeta(json.user);
        setName(json.user?.name || '');
        setStep('name');
      } else {
        finishAndSaveSession(json.user);
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP.');
    } finally {
      setIsBusy(false);
    }
  };

  // 3. Google Login -> sync email -> ask/confirm Name before granting access
  const handleGoogleLogin = async () => {
    setError('');
    setInfoMsg('');
    if (!isFirebaseConfigured || !auth) {
      setError('Firebase environment configuration is missing.');
      return;
    }

    setIsBusy(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const fbUser = result.user;
      const cleanEmail = (
        fbUser.email ||
        fbUser.providerData?.find((p) => p.email)?.email ||
        ''
      )
        .trim()
        .toLowerCase();

      if (!cleanEmail) {
        throw new Error('Could not retrieve email from your Google account.');
      }

      setProvider('Google');
      setEmail(cleanEmail);

      // Check backend onboarding status for this Google email
      if (apiBase) {
        try {
          const syncRes = await fetch(`${apiBase}/api/auth/google-sync`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: cleanEmail,
              name: fbUser.displayName || '',
              photoURL: fbUser.photoURL || null,
            }),
          });
          if (syncRes.ok) {
            const syncJson = await syncRes.json();
            if (!syncJson.needsName && syncJson.user?.name) {
              finishAndSaveSession(syncJson.user);
              return;
            }
            setPendingUserMeta({
              ...syncJson.user,
              uid: fbUser.uid,
              photoURL: fbUser.photoURL || null,
            });
            setName(syncJson.user?.suggestedName || fbUser.displayName || '');
            setStep('name');
            return;
          }
        } catch {
          // fallback to local onboarding step below
        }
      }

      setPendingUserMeta({
        uid: fbUser.uid,
        email: cleanEmail,
        provider: 'Google',
        photoURL: fbUser.photoURL || null,
      });
      setName(fbUser.displayName || '');
      setStep('name');
    } catch (err) {
      setError(formatGoogleError(err));
    } finally {
      setIsBusy(false);
    }
  };

  // 4. Final Step: Save Name -> store in Settings & MongoDB -> grant access
  const handleCompleteProfile = async (e) => {
    e.preventDefault();
    setError('');

    const cleanName = name.trim();
    if (cleanName.length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }

    setIsBusy(true);
    try {
      if (provider === 'Google' && auth?.currentUser) {
        await updateProfile(auth.currentUser, { displayName: cleanName }).catch(() => {});
      }

      if (apiBase) {
        try {
          const res = await fetch(`${apiBase}/api/auth/complete-profile`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, name: cleanName, provider }),
          });
          if (res.ok) {
            const json = await res.json();
            finishAndSaveSession({
              ...pendingUserMeta,
              ...json.user,
              name: cleanName,
              email,
              provider,
            });
            return;
          }
        } catch {
          // fallback to local persistence if backend unreachable
        }
      }

      finishAndSaveSession({
        ...pendingUserMeta,
        email,
        name: cleanName,
        provider,
      });
    } catch (err) {
      setError(err.message || 'Could not save your profile.');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-topbar">
        <button type="button" className="login-back-btn" onClick={onCancel}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="login-brand">
          <span className="login-brand-icon">
            <LayoutGrid size={18} strokeWidth={2.5} color="#fff" />
          </span>
          <span className="login-brand-text">SmartHire AI</span>
        </div>
      </div>

      <div className="login-shell">
        {/* Left Theme Panel */}
        <div className="login-promo">
          <span className="login-pill">SmartHire AI Account</span>
          <h1>Land interviews faster with AI-ready resumes</h1>
          <p className="login-promo-sub">
            {reasonText || 'Verify your email or sign in with Google to upload resumes and access AI career tools.'}
          </p>

          <ul className="login-highlights">
            <li>
              <CheckCircle2 size={18} color="#10B981" />
              <span><strong>10 Free Resume Analyses</strong> included right away</span>
            </li>
            <li>
              <CheckCircle2 size={18} color="#10B981" />
              <span>ATS Score, Skill Match & JD-Specific Interview Prep</span>
            </li>
            <li>
              <CheckCircle2 size={18} color="#10B981" />
              <span>Verified Email Locked Safely in Settings</span>
            </li>
          </ul>

          <div className="login-security-note">
            <ShieldCheck size={16} color="#2563EB" />
            <span>Your email is synced securely to your profile and locked for account safety.</span>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="login-card">
          {step === 'entry' && (
            <>
              <h2 style={{ marginBottom: '20px' }}>Sign in to continue</h2>

              <div className="login-social-list">
                <button
                  type="button"
                  className="login-social-btn"
                  disabled={isBusy}
                  onClick={handleGoogleLogin}
                >
                  {isBusy ? <Loader2 size={17} className="spin-icon" /> : <GoogleIcon />}
                  <span>Continue with Google</span>
                </button>
              </div>

              <div className="login-divider">
                <span>or verify with email otp</span>
              </div>

              <form onSubmit={handleSendOtp} className="login-form">
                <div className="login-field">
                  <label htmlFor="login-email">Email Address</label>
                  <div className="login-input-wrap">
                    <Mail size={16} color="#9CA3AF" />
                    <input
                      id="login-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={isBusy}
                      required
                    />
                  </div>
                </div>

                {error && <div className="login-error">{error}</div>}

                <button type="submit" className="login-submit-btn" disabled={isBusy}>
                  {isBusy ? (
                    <Loader2 size={16} className="spin-icon" />
                  ) : (
                    <>
                      Send Verification OTP <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}

          {step === 'otp' && (
            <>
              <h2>Verify your email</h2>
              <p className="login-card-sub">
                {infoMsg || `Enter the 6-digit code sent to ${email}.`}
              </p>

              <form onSubmit={handleVerifyOtp} className="login-form">
                <div className="login-field">
                  <label htmlFor="login-otp">6-Digit OTP Code</label>
                  <div className="login-input-wrap">
                    <KeyRound size={16} color="#9CA3AF" />
                    <input
                      id="login-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter 6-digit OTP"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                      disabled={isBusy}
                      autoFocus
                      required
                    />
                  </div>
                </div>

                {error && <div className="login-error">{error}</div>}

                <button type="submit" className="login-submit-btn" disabled={isBusy}>
                  {isBusy ? (
                    <Loader2 size={16} className="spin-icon" />
                  ) : (
                    <>
                      Verify OTP <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>

              <div className="login-footer-toggle">
                <button
                  type="button"
                  className="login-inline-btn"
                  disabled={isBusy}
                  onClick={() => handleSendOtp()}
                >
                  Resend OTP
                </button>
                {' • '}
                <button
                  type="button"
                  className="login-inline-btn"
                  disabled={isBusy}
                  onClick={() => {
                    setStep('entry');
                    setOtpCode('');
                    setError('');
                  }}
                >
                  Change Email
                </button>
              </div>
            </>
          )}

          {step === 'name' && (
            <>
              <h2>Finish your profile</h2>
              <p className="login-card-sub">
                Confirm your name to save your account in Settings and start analyzing resumes.
              </p>

              <form onSubmit={handleCompleteProfile} className="login-form">
                <div className="login-field">
                  <label htmlFor="onboard-email">Verified Email ({provider})</label>
                  <div className="login-input-wrap" style={{ background: '#F3F4F6' }}>
                    <Lock size={15} color="#9CA3AF" />
                    <input
                      id="onboard-email"
                      type="email"
                      value={email}
                      readOnly
                      disabled
                    />
                  </div>
                </div>

                <div className="login-field">
                  <label htmlFor="onboard-name">Your Full Name</label>
                  <div className="login-input-wrap">
                    <User size={16} color="#9CA3AF" />
                    <input
                      id="onboard-name"
                      type="text"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      disabled={isBusy}
                      autoFocus
                      required
                    />
                  </div>
                </div>

                {error && <div className="login-error">{error}</div>}

                <button type="submit" className="login-submit-btn" disabled={isBusy}>
                  {isBusy ? (
                    <Loader2 size={16} className="spin-icon" />
                  ) : (
                    <>
                      Save & Continue <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
