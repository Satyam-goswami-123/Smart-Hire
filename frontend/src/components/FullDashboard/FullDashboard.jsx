import React, { useState, useEffect } from 'react';
import { Check, Crown, X } from 'lucide-react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import NewAnalysis from './NewAnalysis';
import ResumeAnalysis from './ResumeAnalysis';
import History from './History';
import Settings from './Settings';
import { loadUserProfile, saveUserProfile } from '../../utils/profileStore';
import {
  PRICING_PLANS,
  activatePlanWithSync,
  pruneExpiredHistory,
  fetchPlanFromServer,
} from '../../utils/authAndPlanStore';
import './FullDashboard.css';

export default function FullDashboard({
  onNavigateHome,
  authUser,
  onRequestLogin,
  onLogout,
}) {
  const [currentView, setCurrentView] = useState('newAnalysis');
  const [analysisData, setAnalysisData] = useState(null);
  const [userProfile, setUserProfile] = useState(() => loadUserProfile());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [upgradeModal, setUpgradeModal] = useState(null); // { reason } | null
  const [planVersion, setPlanVersion] = useState(0);

  const handleUpdateProfile = (nextProfile) => {
    const safeProfile = authUser?.email ? { ...nextProfile, email: authUser.email } : nextProfile;
    const saved = saveUserProfile(safeProfile);
    setUserProfile(saved);
  };

  // Sync user profile and plan quota whenever authUser changes
  useEffect(() => {
    setUserProfile(loadUserProfile());
    if (authUser?.email) {
      fetchPlanFromServer(authUser.email).then(() => setPlanVersion((v) => v + 1));
    }
  }, [authUser?.email]);

  // Load most recent non-expired analysis from localStorage on initial render if available
  useEffect(() => {
    try {
      const stored = localStorage.getItem('smarthire_analysis_history');
      if (stored) {
        const parsed = JSON.parse(stored);
        const list = pruneExpiredHistory(parsed, authUser?.email);
        if (list.length !== parsed.length) {
          localStorage.setItem('smarthire_analysis_history', JSON.stringify(list));
        }
        if (list && list.length > 0 && list[0].fullData) {
          setAnalysisData(list[0].fullData);
        }
      }
    } catch (e) {
      console.error('Error reading stored analysis:', e);
    }
  }, [authUser?.email]);

  const handleAnalyze = (data) => {
    setAnalysisData(data);
    setCurrentView('resumeAnalysis');
    setPlanVersion((v) => v + 1);

    // Save into browser localStorage history and prune expired entries per plan retention
    try {
      const historyRecord = data.record || {
        id: 'analysis_' + Date.now(),
        userEmail: authUser?.email || null,
        resumeName: data.resume?.name || 'Uploaded_Resume.pdf',
        jobTitle: data.jd?.name ? data.jd.name.split('.')[0].replace(/[-_]/g, ' ') : (data.jd?.text ? 'Target Job Description' : 'Senior Cloud Engineer'),
        company: 'Target Role',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        timestamp: Date.now(),
        score: data.analysisResult?.matchScore !== undefined ? data.analysisResult.matchScore : 78,
        atsScore: data.analysisResult?.atsScore !== undefined ? data.analysisResult.atsScore : 82,
        status: (data.analysisResult?.matchScore >= 70) ? 'Completed' : 'Action Needed',
        type: (data.analysisResult?.matchScore >= 70) ? 'success' : 'warning',
        fullData: data
      };

      const existingRaw = localStorage.getItem('smarthire_analysis_history');
      let existing = existingRaw ? JSON.parse(existingRaw) : [];
      existing = pruneExpiredHistory(existing, authUser?.email);
      existing = existing.filter(i => i.id !== historyRecord.id);
      existing.unshift(historyRecord);
      localStorage.setItem('smarthire_analysis_history', JSON.stringify(existing.slice(0, 50)));
    } catch (err) {
      console.error('Failed to save to localStorage:', err);
    }
  };

  const handleSelectFromHistory = (itemData) => {
    setAnalysisData(itemData);
    setCurrentView('resumeAnalysis');
  };

  const handleActivateUpgradePlan = async (plan) => {
    if (!authUser) {
      setUpgradeModal(null);
      if (onRequestLogin) onRequestLogin(`Sign in to choose the ${plan.name} (${plan.price}) plan.`);
      return;
    }
    // Payment gateway hook (Razorpay/Stripe can be plugged here before activatePlanWithSync)
    await activatePlanWithSync(plan.id, authUser.email);
    setPlanVersion((v) => v + 1);
    setUpgradeModal(null);
  };

  const renderContent = () => {
    switch (currentView) {
      case 'newAnalysis':
        return (
          <NewAnalysis
            onAnalyze={handleAnalyze}
            authUser={authUser}
            onRequestLogin={onRequestLogin}
            onQuotaExceeded={(quota) => setUpgradeModal({ reason: quota?.reason })}
            planVersion={planVersion}
          />
        );
      case 'resumeAnalysis':
        return (
          <ResumeAnalysis
            analysisData={analysisData}
            onUpgrade={() => setUpgradeModal({ reason: 'Upgrade your plan for more resume analyses and extended history retention.' })}
          />
        );
      case 'history':
        return (
          <History
            authUser={authUser}
            onSelectAnalysis={handleSelectFromHistory}
            onNewAnalysis={() => setCurrentView('newAnalysis')}
          />
        );
      case 'settings':
        return (
          <Settings
            userProfile={userProfile}
            authUser={authUser}
            onUpdateProfile={handleUpdateProfile}
            onPlanChange={() => setPlanVersion((v) => v + 1)}
            onRequestLogin={onRequestLogin}
            onLogout={onLogout}
          />
        );
      default:
        return (
          <NewAnalysis
            onAnalyze={handleAnalyze}
            authUser={authUser}
            onRequestLogin={onRequestLogin}
            onQuotaExceeded={(quota) => setUpgradeModal({ reason: quota?.reason })}
            planVersion={planVersion}
          />
        );
    }
  };

  return (
    <div className="fulldashboard">
      {mobileMenuOpen && (
        <div
          className="sidebar-backdrop"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      <Sidebar
        currentView={currentView}
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onNavigateHome={() => {
          setMobileMenuOpen(false);
          onNavigateHome();
        }}
        onNavigate={(view) => {
          setCurrentView(view);
          setMobileMenuOpen(false);
        }}
        onNewAnalysis={() => {
          setCurrentView('newAnalysis');
          setMobileMenuOpen(false);
        }}
      />
      <div className="fulldashboard__main">
        <Topbar
          userProfile={userProfile}
          onUpdateProfile={handleUpdateProfile}
          onToggleMobileMenu={() => setMobileMenuOpen((prev) => !prev)}
          onNavigate={(view) => setCurrentView(view)}
          onNavigateHome={onNavigateHome}
          onSelectAnalysis={handleSelectFromHistory}
        />
        <div className="fulldashboard__content">
          {renderContent()}
        </div>
      </div>

      {/* Pricing / Upgrade Modal */}
      {upgradeModal && (
        <div className="fd-modal-backdrop" onClick={() => setUpgradeModal(null)}>
          <div className="fd-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fd-modal__header">
              <div className="fd-modal__title">
                <Crown size={20} color="#2563EB" />
                <h3>Upgrade Your SmartHire Plan</h3>
              </div>
              <button type="button" className="fd-modal__close" onClick={() => setUpgradeModal(null)}>
                <X size={18} />
              </button>
            </div>
            {upgradeModal.reason && (
              <p className="fd-modal__reason">{upgradeModal.reason}</p>
            )}
            <div className="fd-modal__plans">
              {PRICING_PLANS.map((plan) => (
                <div key={plan.id} className={`fd-modal__plan ${plan.highlighted ? 'fd-modal__plan--highlight' : ''}`}>
                  <div className="fd-modal__plan-name">{plan.name}</div>
                  <div className="fd-modal__plan-price">
                    <strong>{plan.price}</strong> <span>{plan.period}</span>
                  </div>
                  <ul>
                    {plan.features.map((f) => (
                      <li key={f}><Check size={13} color="#10B981" /> <span>{f}</span></li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className={`fd-modal__plan-btn ${plan.highlighted ? 'fd-modal__plan-btn--primary' : ''}`}
                    onClick={() => handleActivateUpgradePlan(plan)}
                  >
                    {plan.cta}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
