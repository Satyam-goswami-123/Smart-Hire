import React, { useState, useEffect } from 'react'
import { LayoutGrid, Sparkles } from 'lucide-react'
import './Navbar.css'

const NAV_LINKS = ['Features', 'How it Works', 'Pricing']

export default function Navbar({ onGetStarted, onWebLLMTest, onSelectSection, onNavigateHome, activePage }) {
  const [scrolled, setScrolled] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`} role="navigation" aria-label="Main navigation">
      <div className="navbar__inner">
        {/* Logo */}
        <a
          href="/"
          className="navbar__logo"
          aria-label="SmartHire AI Home"
          onClick={(e) => {
            if (onNavigateHome) {
              e.preventDefault()
              onNavigateHome()
              setMenuOpen(false)
            }
          }}
        >
          <span className="navbar__logo-icon" aria-hidden="true">
            <LayoutGrid size={18} strokeWidth={2.5} color="#fff" />
          </span>
          <span className="navbar__logo-text">SmartHire AI</span>
        </a>

        {/* Center nav links */}
        <ul className={`navbar__links ${menuOpen ? 'navbar__links--open' : ''}`}>
          {NAV_LINKS.map((link) => {
            const slug = link.toLowerCase().replace(/\s+/g, '-')
            return (
              <li key={link}>
                <a
                  href={`#${slug}`}
                  className={`navbar__link ${activePage === slug ? 'navbar__link--active' : ''}`}
                  onClick={(e) => {
                    e.preventDefault()
                    if (onSelectSection) onSelectSection(slug)
                    setMenuOpen(false)
                  }}
                >
                  {link}
                </a>
              </li>
            )
          })}
        </ul>

        {/* Right actions */}
        <div className="navbar__actions">
          <button
            type="button"
            className="navbar__ai-btn"
            onClick={onWebLLMTest}
            title="SmartHire AI Career & Resume Assistant"
            aria-label="SmartHire AI Career & Resume Assistant"
          >
            <Sparkles size={19} color="#2563EB" />
          </button>
          <button 
            className="navbar__cta" 
            id="nav-get-started"
            onClick={onGetStarted}
          >
            Get Started
          </button>
        </div>

        {/* Mobile hamburger */}
        <button
          className="navbar__hamburger"
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <span /><span /><span />
        </button>
      </div>
    </nav>
  )
}
