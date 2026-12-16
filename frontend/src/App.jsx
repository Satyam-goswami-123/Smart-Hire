import React, { useEffect, useState } from 'react'
import Navbar from './components/Navbar/Navbar'
import Hero from './components/Hero/Hero'
import TrustedBy from './components/TrustedBy/TrustedBy'
import LandingSections from './components/LandingSections/LandingSections'
import Footer from './components/Footer/Footer'
import FullDashboard from './components/FullDashboard/FullDashboard'
import WebLLMTest from './components/WebLLMTest/WebLLMTest'
import LoginPage from './components/Auth/LoginPage'
import { onAuthStateChanged, signOut } from 'firebase/auth'
import { auth, isFirebaseConfigured } from './utils/firebase'
import {
  getAuthUser,
  loginUser,
  logoutUser,
  activatePlanWithSync,
  fetchPlanFromServer,
} from './utils/authAndPlanStore'
import { loadUserProfile, saveUserProfile } from './utils/profileStore'
import './App.css'

function App() {
  const [currentPage, setCurrentPage] = useState('landing')
  const [authUser, setAuthUser] = useState(() => getAuthUser())
  const [loginRequest, setLoginRequest] = useState(null) // { returnPage, reasonText, pendingPlanId }

  useEffect(() => {
    if (authUser?.email) {
      fetchPlanFromServer(authUser.email)
    }
  }, [authUser?.email])

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) return
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      // Only auto-restore existing completed sessions; do not skip LoginPage name step
      const stored = getAuthUser()
      if (fbUser && stored && stored.email && stored.name) {
        const providerRaw = fbUser.providerData?.[0]?.providerId || 'password'
        const providerLabel = providerRaw.includes('google') ? 'Google' : 'Email'
        const resolvedEmail =
          fbUser.email ||
          fbUser.providerData?.find((p) => p.email)?.email ||
          stored.email

        const synced = loginUser({
          uid: fbUser.uid,
          email: resolvedEmail,
          name: stored.name || fbUser.displayName || '',
          provider: providerLabel,
          photoURL: fbUser.photoURL || null,
        })
        const existingProfile = loadUserProfile()
        saveUserProfile({
          ...existingProfile,
          name: synced.name,
          email: synced.email,
          provider: synced.provider,
        })
        setAuthUser(synced)
      }
    })
    return () => unsub()
  }, [])

  useEffect(() => {
    if (currentPage !== 'landing') return

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible')
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    )

    const elements = document.querySelectorAll('.reveal')
    elements.forEach((el) => observer.observe(el))

    return () => observer.disconnect()
  }, [currentPage])

  const requestLogin = (reasonText, returnPage = currentPage, pendingPlanId = null) => {
    setLoginRequest({ reasonText, returnPage, pendingPlanId })
    setCurrentPage('login')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLoginSuccess = async (user) => {
    setAuthUser(user)
    if (loginRequest?.pendingPlanId) {
      await activatePlanWithSync(loginRequest.pendingPlanId, user.email)
    }
    const target = loginRequest?.returnPage || 'dashboard'
    setLoginRequest(null)
    setCurrentPage(target === 'login' ? 'dashboard' : target)
  }

  const handleLogout = async () => {
    if (isFirebaseConfigured && auth) {
      try {
        await signOut(auth)
      } catch {
        // continue local sign-out
      }
    }
    logoutUser()
    setAuthUser(null)
    setCurrentPage('landing')
  }

  const handleOpenAssistant = () => {
    if (!authUser) {
      requestLogin(
        'Sign in with Google or Email to access SmartHire AI Career & Resume Assistant.',
        'webllm'
      )
      return
    }
    setCurrentPage('webllm')
  }

  const handleSelectPlanFromPricing = async (plan) => {
    if (!authUser) {
      requestLogin(
        `Sign in to activate the ${plan.name} (${plan.price}) plan and start analyzing resumes.`,
        'dashboard',
        plan.id
      )
      return
    }
    await activatePlanWithSync(plan.id, authUser.email)
    setCurrentPage('dashboard')
  }

  if (currentPage === 'login') {
    return (
      <div className="app">
        <LoginPage
          reasonText={loginRequest?.reasonText}
          onSuccess={handleLoginSuccess}
          onCancel={() => {
            const backPage = loginRequest?.returnPage && loginRequest.returnPage !== 'login'
              ? loginRequest.returnPage
              : 'landing'
            setLoginRequest(null)
            setCurrentPage(backPage)
          }}
        />
      </div>
    )
  }

  if (currentPage === 'webllm') {
    return (
      <div className="app">
        <WebLLMTest onNavigateHome={() => setCurrentPage('landing')} />
      </div>
    )
  }

  if (currentPage === 'dashboard') {
    return (
      <div className="app">
        <FullDashboard
          authUser={authUser}
          onRequestLogin={(reasonText) => requestLogin(reasonText, 'dashboard')}
          onLogout={handleLogout}
          onNavigateHome={() => setCurrentPage('landing')}
        />
      </div>
    )
  }

  if (['features', 'how-it-works', 'pricing'].includes(currentPage)) {
    return (
      <div className="app">
        <Navbar
          activePage={currentPage}
          onGetStarted={() => setCurrentPage('dashboard')}
          onWebLLMTest={handleOpenAssistant}
          onSelectSection={(slug) => {
            setCurrentPage(slug)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          onNavigateHome={() => setCurrentPage('landing')}
        />
        <main>
          <LandingSections
            activeSection={currentPage}
            onGetStarted={() => setCurrentPage('dashboard')}
            onSelectPlan={handleSelectPlanFromPricing}
            onNavigateHome={() => setCurrentPage('landing')}
          />
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <div className="app">
      <Navbar
        activePage={currentPage}
        onGetStarted={() => setCurrentPage('dashboard')}
        onWebLLMTest={handleOpenAssistant}
        onSelectSection={(slug) => {
          setCurrentPage(slug)
          window.scrollTo({ top: 0, behavior: 'smooth' })
        }}
        onNavigateHome={() => setCurrentPage('landing')}
      />
      <main>
        <Hero onGetStarted={() => setCurrentPage('dashboard')} />
        <TrustedBy />
      </main>
      <Footer />
    </div>
  )
}

export default App
