import React, { useState, useEffect, useRef } from 'react'
import { User, Bell, CreditCard, Shield, Upload, Check } from 'lucide-react'
import {
  PRESET_AVATARS,
  loadUserProfile,
  saveUserProfile,
  readAndResizeAvatarFile,
} from '../../utils/profileStore'
import './Settings.css'

export default function Settings({ userProfile, onUpdateProfile }) {
  const [activeTab, setActiveTab] = useState('profile')
  const [profileForm, setProfileForm] = useState(() => userProfile || loadUserProfile())
  const [saveMessage, setSaveMessage] = useState('')
  const [avatarError, setAvatarError] = useState('')
  const [emailAlerts, setEmailAlerts] = useState(() => localStorage.getItem('smarthire_pref_email') !== 'false')
  const [weeklyDigest, setWeeklyDigest] = useState(() => localStorage.getItem('smarthire_pref_digest') === 'true')
  const [securityMsg, setSecurityMsg] = useState('')
  const [billingMsg, setBillingMsg] = useState('')
  const [passwords, setPasswords] = useState({ current: '', next: '' })

  const fileInputRef = useRef(null)

  useEffect(() => {
    if (userProfile) {
      setProfileForm(userProfile)
    }
  }, [userProfile])

  const commitProfile = (nextData, msg = 'Profile saved!') => {
    const saved = saveUserProfile(nextData)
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

  return (
    <div className="settings">
      <div className="settings__header">
        <h1 className="settings__title">Settings</h1>
        <p className="settings__subtitle">Manage your account settings, avatar, and preferences.</p>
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
            Billing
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
              <h3>Profile Information</h3>
              <p>Choose an avatar or upload your own photo from your device, and update your details.</p>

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
                  <label htmlFor="settings-email">Email Address</label>
                  <input
                    id="settings-email"
                    type="email"
                    value={profileForm.email}
                    onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  />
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
              <h3>Billing & Plan</h3>
              <p>Manage your subscription and payment methods.</p>

              <div className="settings__plan-card">
                <div className="settings__plan-info">
                  <h4>SmartHire Free & Built-in Engine</h4>
                  <span>Unlimited instant ATS & resume analyses</span>
                </div>
                <button
                  type="button"
                  className="settings__btn-outline"
                  onClick={() => {
                    setBillingMsg('You are on the built-in SmartHire plan with unlimited analyses.')
                    setTimeout(() => setBillingMsg(''), 3000)
                  }}
                >
                  Manage Subscription
                </button>
              </div>
              {billingMsg && <div className="settings__save-badge" style={{ marginTop: 12 }}>{billingMsg}</div>}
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
