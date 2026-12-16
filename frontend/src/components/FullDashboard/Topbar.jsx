import React, { useState, useEffect, useRef } from 'react'
import {
  Search,
  Bell,
  CircleHelp,
  Grip,
  Upload,
  Check,
  FileText,
  BarChart3,
  History,
  Settings,
  Home,
  Sparkles,
  Menu,
} from 'lucide-react'
import { PRESET_AVATARS, readAndResizeAvatarFile } from '../../utils/profileStore'
import './Topbar.css'

function readStoredAnalyses() {
  try {
    const raw = localStorage.getItem('smarthire_analysis_history')
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

export default function Topbar({
  userProfile,
  onUpdateProfile,
  onToggleMobileMenu,
  onNavigate,
  onNavigateHome,
  onSelectAnalysis,
}) {
  const [openMenu, setOpenMenu] = useState(null) // 'notifications' | 'help' | 'apps' | 'avatar' | null
  const [searchQuery, setSearchQuery] = useState('')
  const [searchFocused, setSearchFocused] = useState(false)
  const [unreadCount, setUnreadCount] = useState(0)
  const [uploadError, setUploadError] = useState('')

  const topbarRef = useRef(null)
  const fileInputRef = useRef(null)

  const analyses = readStoredAnalyses()

  useEffect(() => {
    const count = analyses.length > 0 ? Math.min(3, analyses.length) : 1
    setUnreadCount(count)
  }, [analyses.length])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (topbarRef.current && !topbarRef.current.contains(e.target)) {
        setOpenMenu(null)
        setSearchFocused(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleMenu = (name) => {
    setUploadError('')
    setOpenMenu((prev) => (prev === name ? null : name))
    if (name === 'notifications') {
      setUnreadCount(0)
    }
  }

  const filteredAnalyses = searchQuery.trim()
    ? analyses.filter((item) => {
        const q = searchQuery.toLowerCase()
        return (
          (item.resumeName || '').toLowerCase().includes(q) ||
          (item.jobTitle || '').toLowerCase().includes(q)
        )
      })
    : analyses.slice(0, 4)

  const handleSelectPresetAvatar = (src) => {
    setUploadError('')
    if (onUpdateProfile) {
      onUpdateProfile({ ...userProfile, avatar: src })
    }
  }

  const handleSystemAvatarUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError('')
    try {
      const dataUrl = await readAndResizeAvatarFile(file)
      if (onUpdateProfile) {
        onUpdateProfile({ ...userProfile, avatar: dataUrl })
      }
    } catch (err) {
      setUploadError(err.message || 'Could not load image')
    } finally {
      e.target.value = ''
    }
  }

  const notifications =
    analyses.length > 0
      ? analyses.slice(0, 3).map((item) => ({
          id: item.id,
          title: `Analysis ready: ${item.resumeName}`,
          desc: `Match ${item.score}% • ATS ${item.atsScore}% (${item.date})`,
          item,
        }))
      : [
          {
            id: 'welcome',
            title: 'Welcome to SmartHire AI',
            desc: 'Upload a PDF resume and job description to get your instant ATS & Match report.',
            item: null,
          },
        ]

  return (
    <header className="topbar" ref={topbarRef}>
      <div className="topbar__left">
        <button
          type="button"
          className="topbar__menu-btn"
          onClick={onToggleMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div className="topbar__search-wrap">
        <div className="topbar__search">
          <Search size={16} color="#9CA3AF" />
          <input
            type="text"
            placeholder="Search analyses, resumes..."
            className="topbar__search-input"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setSearchFocused(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && onNavigate) {
                setSearchFocused(false)
                onNavigate('history')
              }
            }}
          />
        </div>

        {searchFocused && (
          <div className="topbar__search-dropdown">
            <div className="topbar__dropdown-title">
              {searchQuery.trim() ? 'Matching Analyses' : 'Recent Analyses'}
            </div>
            {filteredAnalyses.length > 0 ? (
              filteredAnalyses.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="topbar__search-item"
                  onClick={() => {
                    setSearchFocused(false)
                    setSearchQuery('')
                    if (item.fullData && onSelectAnalysis) {
                      onSelectAnalysis(item.fullData)
                    } else if (onNavigate) {
                      onNavigate('history')
                    }
                  }}
                >
                  <FileText size={15} color="#2563EB" />
                  <div className="topbar__search-item-info">
                    <span className="topbar__search-item-name">{item.resumeName}</span>
                    <span className="topbar__search-item-meta">
                      {item.jobTitle} • Match {item.score}%
                    </span>
                  </div>
                </button>
              ))
            ) : (
              <div className="topbar__dropdown-empty">No matching analyses found.</div>
            )}
          </div>
        )}
        </div>
      </div>

      <div className="topbar__actions">
        {/* Notifications Bell */}
        <div className="topbar__menu-anchor">
          <button
            type="button"
            className={`topbar__action-btn ${openMenu === 'notifications' ? 'topbar__action-btn--active' : ''}`}
            onClick={() => toggleMenu('notifications')}
            aria-label="Notifications"
            title="Notifications"
          >
            <Bell size={18} strokeWidth={2} />
            {unreadCount > 0 && <span className="topbar__badge-dot" />}
          </button>

          {openMenu === 'notifications' && (
            <div className="topbar__popover topbar__popover--wide">
              <div className="topbar__popover-header">
                <span>Notifications</span>
                <button
                  type="button"
                  className="topbar__popover-link"
                  onClick={() => {
                    setUnreadCount(0)
                    setOpenMenu(null)
                    if (onNavigate) onNavigate('history')
                  }}
                >
                  View History
                </button>
              </div>
              <div className="topbar__notif-list">
                {notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    className="topbar__notif-item"
                    onClick={() => {
                      setOpenMenu(null)
                      if (n.item?.fullData && onSelectAnalysis) {
                        onSelectAnalysis(n.item.fullData)
                      } else if (onNavigate) {
                        onNavigate('newAnalysis')
                      }
                    }}
                  >
                    <div className="topbar__notif-dot" />
                    <div>
                      <div className="topbar__notif-title">{n.title}</div>
                      <div className="topbar__notif-desc">{n.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Help (?) */}
        <div className="topbar__menu-anchor">
          <button
            type="button"
            className={`topbar__action-btn ${openMenu === 'help' ? 'topbar__action-btn--active' : ''}`}
            onClick={() => toggleMenu('help')}
            aria-label="Help & Tips"
            title="Help & Tips"
          >
            <CircleHelp size={18} strokeWidth={2} />
          </button>

          {openMenu === 'help' && (
            <div className="topbar__popover topbar__popover--wide">
              <div className="topbar__popover-header">
                <span>Quick Help & ATS Guide</span>
              </div>
              <div className="topbar__help-body">
                <p>
                  <strong>1. Upload a text-based PDF:</strong> Scanned/image-only PDFs cannot be parsed.
                </p>
                <p>
                  <strong>2. Improve Match Score:</strong> Add exact missing JD skills into your Projects and Experience bullets with measurable metrics.
                </p>
                <p>
                  <strong>3. Privacy:</strong> Analysis and history stay stored locally in your browser.
                </p>
                <div className="topbar__help-actions">
                  <button
                    type="button"
                    className="topbar__mini-btn"
                    onClick={() => {
                      setOpenMenu(null)
                      if (onNavigate) onNavigate('newAnalysis')
                    }}
                  >
                    New Analysis
                  </button>
                  <button
                    type="button"
                    className="topbar__mini-btn topbar__mini-btn--outline"
                    onClick={() => {
                      setOpenMenu(null)
                      if (onNavigate) onNavigate('settings')
                    }}
                  >
                    Open Settings
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 9-Dots App Switcher */}
        <div className="topbar__menu-anchor">
          <button
            type="button"
            className={`topbar__action-btn ${openMenu === 'apps' ? 'topbar__action-btn--active' : ''}`}
            onClick={() => toggleMenu('apps')}
            aria-label="Quick Navigation"
            title="Quick Navigation"
          >
            <Grip size={18} strokeWidth={2} />
          </button>

          {openMenu === 'apps' && (
            <div className="topbar__popover topbar__popover--apps">
              <div className="topbar__popover-header">
                <span>Workspace Shortcuts</span>
              </div>
              <div className="topbar__apps-grid">
                <button
                  type="button"
                  className="topbar__app-tile"
                  onClick={() => {
                    setOpenMenu(null)
                    if (onNavigate) onNavigate('newAnalysis')
                  }}
                >
                  <FileText size={18} color="#2563EB" />
                  <span>Upload</span>
                </button>
                <button
                  type="button"
                  className="topbar__app-tile"
                  onClick={() => {
                    setOpenMenu(null)
                    if (onNavigate) onNavigate('resumeAnalysis')
                  }}
                >
                  <BarChart3 size={18} color="#7C3AED" />
                  <span>Analysis</span>
                </button>
                <button
                  type="button"
                  className="topbar__app-tile"
                  onClick={() => {
                    setOpenMenu(null)
                    if (onNavigate) onNavigate('history')
                  }}
                >
                  <History size={18} color="#059669" />
                  <span>History</span>
                </button>
                <button
                  type="button"
                  className="topbar__app-tile"
                  onClick={() => {
                    setOpenMenu(null)
                    if (onNavigate) onNavigate('settings')
                  }}
                >
                  <Settings size={18} color="#D97706" />
                  <span>Settings</span>
                </button>
                <button
                  type="button"
                  className="topbar__app-tile"
                  onClick={() => {
                    setOpenMenu(null)
                    if (onNavigateHome) onNavigateHome()
                  }}
                >
                  <Home size={18} color="#4B5563" />
                  <span>Home</span>
                </button>
                <button
                  type="button"
                  className="topbar__app-tile"
                  onClick={() => {
                    setOpenMenu(null)
                    setOpenMenu('avatar')
                  }}
                >
                  <Sparkles size={18} color="#2563EB" />
                  <span>Avatar</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Profile Avatar & Switcher */}
        <div className="topbar__menu-anchor">
          <button
            type="button"
            className="topbar__avatar"
            onClick={() => toggleMenu('avatar')}
            aria-label="Profile & Avatar"
            title="Change profile avatar"
          >
            <img src={userProfile?.avatar || PRESET_AVATARS[0].src} alt={userProfile?.name || 'User Avatar'} />
          </button>

          {openMenu === 'avatar' && (
            <div className="topbar__popover topbar__popover--avatar">
              <div className="topbar__profile-head">
                <img
                  src={userProfile?.avatar || PRESET_AVATARS[0].src}
                  alt={userProfile?.name || 'User Avatar'}
                  className="topbar__profile-preview"
                />
                <div>
                  <div className="topbar__profile-name">{userProfile?.name || 'Alex Johnson'}</div>
                  <div className="topbar__profile-role">{userProfile?.jobTitle || 'Software Engineer'}</div>
                  <div className="topbar__profile-email">{userProfile?.email || ''}</div>
                </div>
              </div>

              <div className="topbar__avatar-section-title">Choose an Avatar</div>
              <div className="topbar__avatar-grid">
                {PRESET_AVATARS.map((av) => {
                  const isSelected = userProfile?.avatar === av.src
                  return (
                    <button
                      key={av.id}
                      type="button"
                      className={`topbar__avatar-choice ${isSelected ? 'topbar__avatar-choice--selected' : ''}`}
                      onClick={() => handleSelectPresetAvatar(av.src)}
                      title={av.label}
                    >
                      <img src={av.src} alt={av.label} />
                      {isSelected && (
                        <span className="topbar__avatar-check">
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
                onChange={handleSystemAvatarUpload}
              />

              {uploadError && <div className="topbar__upload-error">{uploadError}</div>}

              <div className="topbar__avatar-actions">
                <button
                  type="button"
                  className="topbar__mini-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload size={13} /> Upload from System
                </button>
                <button
                  type="button"
                  className="topbar__mini-btn topbar__mini-btn--outline"
                  onClick={() => {
                    setOpenMenu(null)
                    if (onNavigate) onNavigate('settings')
                  }}
                >
                  Edit Profile
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
