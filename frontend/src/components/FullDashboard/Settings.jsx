import React, { useState, useEffect, useRef } from 'react'
import { User, Bell, CreditCard, Shield, Upload, Check, Lock, LogOut } from 'lucide-react'
import {
  PRESET_AVATARS,
  loadUserProfile,
  saveUserProfile,
  readAndResizeAvatarFile,
} from '../../utils/profileStore'
import {
  PRICING_PLANS,
  getPlanState,
  getPlanConfig,
  activatePlanWithSync,
  fetchPlanFromServer,
} from '../../utils/authAndPlanStore'
import './Settings.css'

export default function Settings({
  userProfile,
  authUser,
  onUpdateProfile,
  onPlanChange,
  onRequestLogin,
  onLogout,
}) {
  const [activeTab, setActiveTab] = useState('profile')
  const [profileForm, setProfileForm] = useState(() => userProfile || loadUserProfile())
  const [saveMessage, setSaveMessage] = useState('')
  const [avatarError, setAvatarError] = useState('')
  const [emailAlerts, setEmailAlerts] = useState(() => localStorage.getItem('smarthire_pref_email') !== 'false')
  const [weeklyDigest, setWeeklyDigest] = useState(() => localStorage.getItem('smarthire_pref_digest') === 'true')
  const [securityMsg, setSecurityMsg] = useState('')
  const [billingMsg, setBillingMsg] = useState('')
  const [passwords, setPasswords] = useState({ current: '', next: '' })
  const [planState, setPlanState] = useState(() => getPlanState(authUser?.email))

  const fileInputRef = useRef(null)

  useEffect(() => {
    if (userProfile) {
      setProfileForm(userProfile)
    }
  }, [userProfile])

  useEffect(() => {
    setPlanState(getPlanState(authUser?.email))
    if (authUser?.email) {
      fetchPlanFromServer(authUser.email).then((s) => setPlanState(s))
    }
  }, [authUser?.email])

  const commitProfile = (nextData, msg = 'Profile saved!') => {
    // Email from login is immutable once authenticated
    const safeData = authUser?.email ? { ...nextData, email: authUser.email } : nextData
    const saved = saveUserProfile(safeData)
    setProfileForm(saved)
    if (onUpdateProfile) onUpdateProfile(saved)
    if (msg) {
      setSaveMessage(msg)
      setTimeout(() => setSaveMessage(''), 2500)
    }
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    commitProfile(profileForm, 'Profile updated successfully!')
  }

  const handleSelectAvatar = (src) => {
    setAvatarError('')
    const updated = { ...profileForm, avatar: src }
    commitProfile(updated, 'Avatar updated!')
  }

  const handleUploadAvatar = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setAvatarError('')
    try {
      const dataUrl = await readAndResizeAvatarFile(file)
      const updated = { ...profileForm, avatar: dataUrl }
      commitProfile(updated, 'Custom avatar uploaded!')
    } catch (err) {
      setAvatarError(err.message || 'Could not process selected image.')
    } finally {
      e.target.value = ''
    }
  }

  const handleSelectBillingPlan = async (plan) => {
    if (!authUser) {
      if (onRequestLogin) onRequestLogin('Sign in to activate or manage your SmartHire plan.')
      return
    }
    // Payment gateway hook (Razorpay/Stripe can be plugged here before activatePlanWithSync)
    const updated = await activatePlanWithSync(plan.id, authUser.email)
    setPlanState(updated)
    if (onPlanChange) onPlanChange(updated)
    setBillingMsg(`Plan updated to ${plan.name} (${plan.price}).`)
    setTimeout(() => setBillingMsg(''), 3500)
  }

  const handlePasswordSubmit = (e) => {
    e.preventDefault()
    if (!passwords.current || !passwords.next) {
      setSecurityMsg('Please enter both your current and new password.')
      return
    }
    setPasswords({ current: '', next: '' })
    setSecurityMsg('Password updated for your local session.')
    setTimeout(() => setSecurityMsg(''), 3000)
  }

  const activeConfig = getPlanConfig(planState.planId)
  const displayEmail = authUser?.email || profileForm.email

  return (
    <div className="settings">
      <div className="settings__header">
        <h1 className="settings__title">Settings</h1>
        <p className="settings__subtitle">Manage your account settings, avatar, and subscription plan.</p>
      </div>

      <div className="settings__layout">
        {/* Settings Sidebar */}
        <div className="settings__sidebar">
          <button
            className={`settings__tab ${activeTab === 'profile' ? 'settings__tab--active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            <User size={16} />
            Profile
          </button>
          <button
            className={`settings__tab ${activeTab === 'preferences' ? 'settings__tab--active' : ''}`}
            onClick={() => setActiveTab('preferences')}
          >
            <Bell size={16} />
            Preferences
          </button>
          <button
            className={`settings__tab ${activeTab === 'billing' ? 'settings__tab--active' : ''}`}
            onClick={() => setActiveTab('billing')}
          >
            <CreditCard size={16} />
            Billing & Plans
          </button>
          <button
            className={`settings__tab ${activeTab === 'security' ? 'settings__tab--active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            <Shield size={16} />
            Security
          </button>
        </div>

        {/* Settings Content */}
        <div className="settings__content">
          {activeTab === 'profile' && (
            <div className="settings__panel">
              <div className="settings__panel-top">
                <div>
                  <h3>Profile Information</h3>
                  <p>Choose an avatar or upload your own photo from your device, and update your details.</p>
                </div>
                {authUser ? (
                  <button type="button" className="settings__btn-outline" onClick={onLogout}>
                    <LogOut size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    Sign Out
                  </button>
                ) : (
                  <button
                    type="button"
                    className="settings__btn-primary"
                    onClick={() => onRequestLogin && onRequestLogin('Sign in to sync your account profile.')}
                  >
                    Sign In
                  </button>
                )}
              </div>

              <div className="settings__avatar-box">
                <img
                  src={profileForm.avatar || PRESET_AVATARS[0].src}
                  alt={profileForm.name}
                  className="settings__avatar-current"
                />
                <div className="settings__avatar-controls">
                  <div className="settings__avatar-label">Choose Built-in Avatar or Upload Photo</div>
                  <div className="settings__avatar-presets">
                    {PRESET_AVATARS.map((av) => {
                      const active = profileForm.avatar === av.src
                      return (
                        <button
                          key={av.id}
                          type="button"
                          className={`settings__avatar-preset ${active ? 'settings__avatar-preset--active' : ''}`}
                          onClick={() => handleSelectAvatar(av.src)}
                          title={av.label}
                        >
                          <img src={av.src} alt={av.label} />
                          {active && (
                            <span className="settings__avatar-check">
                              <Check size={10} strokeWidth={3} />
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleUploadAvatar}
                  />
                  <div className="settings__avatar-upload-row">
                    <button
                      type="button"
                      className="settings__btn-outline"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Upload size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                      Upload from System
                    </button>
                    {avatarError && <span className="settings__error-text">{avatarError}</span>}
                  </div>
                </div>
              </div>

              <form className="settings__form" onSubmit={handleSaveProfile}>
                <div className="settings__form-group">
                  <label htmlFor="settings-name">Full Name</label>
                  <input
                    id="settings-name"
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                  />
                </div>

                <div className="settings__form-group">
                  <label htmlFor="settings-email">
                    Email Address {authUser ? `(Linked via ${authUser.provider})` : ''}
                  </label>
                  <div className="settings__locked-input-wrap">
                    <input
                      id="settings-email"
                      type="email"
                      value={displayEmail}
                      readOnly
                      disabled={Boolean(authUser)}
                      className="settings__input--locked"
                      title="Email comes from your login account and cannot be changed"
                    />
                    <Lock size={15} className="settings__lock-icon" />
                  </div>
                  <span className="settings__field-hint">
                    Email is verified from your login and cannot be changed.
                  </span>
                </div>

                <div className="settings__form-group">
                  <label htmlFor="settings-title">Job Title</label>
                  <input
                    id="settings-title"
                    type="text"
                    value={profileForm.jobTitle}
                    onChange={(e) => setProfileForm({ ...profileForm, jobTitle: e.target.value })}
                  />
                </div>

                <div className="settings__form-actions">
                  {saveMessage && <span className="settings__save-badge">{saveMessage}</span>}
                  <button type="submit" className="settings__btn-primary">Save Changes</button>
                </div>
              </form>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="settings__panel">
              <h3>Notification Preferences</h3>
              <p>Choose what notifications you want to receive.</p>

              <div className="settings__form">
                <div className="settings__toggle-group">
                  <div>
                    <h4>Email Notifications</h4>
                    <span>Receive emails about your analysis results.</span>
                  </div>
                  <label className="settings__toggle">
                    <input
                      type="checkbox"
                      checked={emailAlerts}
                      onChange={(e) => {
                        setEmailAlerts(e.target.checked)
                        localStorage.setItem('smarthire_pref_email', String(e.target.checked))
                      }}
                    />
                    <span className="settings__slider"></span>
                  </label>
                </div>

                <div className="settings__toggle-group">
                  <div>
                    <h4>Weekly Digest</h4>
                    <span>Get a weekly summary of your job matches.</span>
                  </div>
                  <label className="settings__toggle">
                    <input
                      type="checkbox"
                      checked={weeklyDigest}
                      onChange={(e) => {
                        setWeeklyDigest(e.target.checked)
                        localStorage.setItem('smarthire_pref_digest', String(e.target.checked))
                      }}
                    />
                    <span className="settings__slider"></span>
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'billing' && (
            <div className="settings__panel">
              <h3>Billing & Plans</h3>
              <p>Your current usage, history retention, and upgrade options (billing integration ready).</p>

              <div className="settings__plan-card">
                <div className="settings__plan-info">
                  <h4>
                    Current Plan: {activeConfig.name} ({activeConfig.price})
                  </h4>
                  <span>
                    {planState.planId === 'unlimited_50'
                      ? `Unlimited analyses for 2 months • History retained for ${activeConfig.retentionDays} days`
                      : `Used ${planState.usedCount || 0} of ${planState.maxAnalyses ?? activeConfig.maxAnalyses} analyses • History retained for ${activeConfig.retentionDays} days`}
                  </span>
                </div>
              </div>

              {billingMsg && <div className="settings__save-badge" style={{ marginTop: 12 }}>{billingMsg}</div>}

              <div className="settings__plans-grid">
                {PRICING_PLANS.map((plan) => {
                  const isCurrent = planState.planId === plan.id
                  return (
                    <div
                      key={plan.id}
                      className={`settings__mini-plan ${isCurrent ? 'settings__mini-plan--active' : ''}`}
                    >
                      <div className="settings__mini-plan-head">
                        <strong>{plan.name}</strong>
                        <span>{plan.price} <small>{plan.period}</small></span>
                      </div>
                      <ul className="settings__mini-plan-list">
                        {plan.features.map((f) => (
                          <li key={f}><Check size={13} color="#10B981" /> {f}</li>
                        ))}
                      </ul>
                      <button
                        type="button"
                        className={isCurrent ? 'settings__btn-outline' : 'settings__btn-primary'}
                        onClick={() => handleSelectBillingPlan(plan)}
                        disabled={isCurrent}
                      >
                        {isCurrent ? 'Active Plan' : plan.cta}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {activeTab === 'security' && (
            <div className="settings__panel">
              <h3>Security Settings</h3>
              <p>Ensure your account is secure.</p>

              <form className="settings__form" onSubmit={handlePasswordSubmit}>
                <div className="settings__form-group">
                  <label htmlFor="settings-curr-pw">Current Password</label>
                  <input
                    id="settings-curr-pw"
                    type="password"
                    value={passwords.current}
                    onChange={(e) => setPasswords({ ...passwords, current: e.target.value })}
                  />
                </div>

                <div className="settings__form-group">
                  <label htmlFor="settings-new-pw">New Password</label>
                  <input
                    id="settings-new-pw"
                    type="password"
                    value={passwords.next}
                    onChange={(e) => setPasswords({ ...passwords, next: e.target.value })}
                  />
                </div>

                <div className="settings__form-actions">
                  {securityMsg && <span className="settings__save-badge">{securityMsg}</span>}
                  <button type="submit" className="settings__btn-primary">Update Password</button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
