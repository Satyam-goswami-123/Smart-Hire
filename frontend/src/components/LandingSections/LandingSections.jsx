import React from 'react'
import {
  CheckCircle2,
  Target,
  Sparkles,
  MessageSquare,
  BarChart3,
  History,
  Upload,
  FileText,
  Zap,
  Check,
  ArrowRight,
  ArrowLeft,
} from 'lucide-react'
import './LandingSections.css'

const FEATURES = [
  {
    icon: CheckCircle2,
    title: 'ATS Compatibility Check',
    desc: 'Audits contact info, section headers, links, action verbs, and quantifiable metrics against ATS rules.',
    color: '#2563EB',
    bg: '#EFF6FF',
  },
  {
    icon: Target,
    title: 'Skill Gap & Keyword Match',
    desc: 'Detects matched and missing skills across frontend, backend, databases, cloud, and AI/ML roles.',
    color: '#7C3AED',
    bg: '#F5F3FF',
  },
  {
    icon: Sparkles,
    title: 'AI Bullet Rewrites',
    desc: 'Generates ready-to-copy resume rewrites and skill upgrades tailored to your target job description.',
    color: '#059669',
    bg: '#ECFDF5',
  },
  {
    icon: MessageSquare,
    title: 'JD-Specific Interview Prep',
    desc: 'Creates Technical, Behavioral, and System Design questions matched to the exact stack in the JD.',
    color: '#D97706',
    bg: '#FFFBEB',
  },
  {
    icon: BarChart3,
    title: 'Resume Impact Score',
    desc: 'Breaks down Technical Skills, Projects, Experience, Leadership, Metrics, and ATS Formatting.',
    color: '#0891B2',
    bg: '#ECFEFF',
  },
  {
    icon: History,
    title: 'History & PDF Export',
    desc: 'Revisit previous resume comparisons anytime and print or save your full optimization report.',
    color: '#DC2626',
    bg: '#FEF2F2',
  },
]

const STEPS = [
  {
    num: '01',
    icon: Upload,
    title: 'Upload Your Resume',
    desc: 'Select your PDF or DOCX resume. Text is extracted instantly with zero external API keys required.',
  },
  {
    num: '02',
    icon: FileText,
    title: 'Add Job Description',
    desc: 'Paste the target job description or upload a JD file so SmartHire knows the exact skills required.',
  },
  {
    num: '03',
    icon: Zap,
    title: 'Get Instant AI Report',
    desc: 'Review your match score, missing keywords, rewrite suggestions, roadmap, and interview questions.',
  },
]

const PLANS = [
  {
    name: 'Free',
    price: '$0',
    period: 'forever',
    desc: 'Everything you need to analyze and optimize your resume.',
    features: [
      'Instant Resume vs. JD Match Score',
      'ATS Formatting & Checklist Audit',
      'AI Bullet Rewrites & Career Assistant',
      'JD-Tailored Interview Questions',
      'Saved Analysis History',
    ],
    cta: 'Start Free Analysis',
    highlighted: false,
  },
  {
    name: 'Pro',
    price: '$19.99',
    period: '/month',
    desc: 'Built for active job seekers targeting multiple roles.',
    features: [
      'Everything in Free',
      'Unlimited Resume Version Comparisons',
      'Cloud History Sync (MongoDB)',
      'Priority AI Optimization Workflows',
      'Downloadable Printable Reports',
    ],
    cta: 'Get Started with Pro',
    highlighted: true,
  },
]

export default function LandingSections({ activeSection, onGetStarted, onNavigateHome }) {
  return (
    <div className="landing-sections">
      <div className="ls-subpage-top">
        <button type="button" className="ls-back-btn" onClick={onNavigateHome}>
          <ArrowLeft size={15} />
          Back to Home
        </button>
      </div>

      {/* FEATURES */}
      {activeSection === 'features' && (
        <section className="ls-section" id="features" aria-label="Features">
          <div className="ls-inner">
            <div className="ls-head">
              <span className="ls-eyebrow">FEATURES</span>
              <h2 className="ls-title">Everything you need to pass ATS screening</h2>
              <p className="ls-sub">
                Built-in resume intelligence that compares your experience directly against real job descriptions.
              </p>
            </div>
            <div className="ls-features-grid">
              {FEATURES.map(({ icon: Icon, title, desc, color, bg }) => (
                <div key={title} className="ls-card">
                  <div className="ls-card__icon" style={{ background: bg, color }}>
                    <Icon size={20} strokeWidth={2} />
                  </div>
                  <h3 className="ls-card__title">{title}</h3>
                  <p className="ls-card__desc">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* HOW IT WORKS */}
      {activeSection === 'how-it-works' && (
        <section className="ls-section" id="how-it-works" aria-label="How it Works">
          <div className="ls-inner">
            <div className="ls-head">
              <span className="ls-eyebrow">HOW IT WORKS</span>
              <h2 className="ls-title">From raw resume to interview-ready in 3 steps</h2>
              <p className="ls-sub">
                No setup, no API key needed—upload your resume and see what recruiters and ATS scanners see.
              </p>
            </div>
            <div className="ls-steps-grid">
              {STEPS.map(({ num, icon: Icon, title, desc }) => (
                <div key={num} className="ls-step">
                  <div className="ls-step__top">
                    <span className="ls-step__num">{num}</span>
                    <div className="ls-step__icon">
                      <Icon size={18} strokeWidth={2} />
                    </div>
                  </div>
                  <h3 className="ls-step__title">{title}</h3>
                  <p className="ls-step__desc">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PRICING */}
      {activeSection === 'pricing' && (
        <section className="ls-section" id="pricing" aria-label="Pricing">
          <div className="ls-inner">
            <div className="ls-head">
              <span className="ls-eyebrow">PRICING</span>
              <h2 className="ls-title">Simple, transparent pricing</h2>
              <p className="ls-sub">
                Analyze resumes for free with our built-in engine, or upgrade when you want more.
              </p>
            </div>
            <div className="ls-pricing-grid">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={`ls-price-card ${plan.highlighted ? 'ls-price-card--pro' : ''}`}
                >
                  {plan.highlighted && <span className="ls-price-badge">Most Popular</span>}
                  <h3 className="ls-price-name">{plan.name}</h3>
                  <div className="ls-price-row">
                    <span className="ls-price-amount">{plan.price}</span>
                    <span className="ls-price-period">{plan.period}</span>
                  </div>
                  <p className="ls-price-desc">{plan.desc}</p>
                  <ul className="ls-price-list">
                    {plan.features.map((f) => (
                      <li key={f}>
                        <Check size={15} className="ls-price-check" />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={`ls-price-btn ${plan.highlighted ? 'ls-price-btn--pro' : ''}`}
                    onClick={onGetStarted}
                  >
                    {plan.cta}
                    <ArrowRight size={15} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
