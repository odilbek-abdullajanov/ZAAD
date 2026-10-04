import { useState } from 'react'
import GrainOverlay from '../components/GrainOverlay'
import Navbar from '../components/Navbar'
import Hero from '../components/Hero'
import ScenarioScroll from '../components/ScenarioScroll'
import FinancialReports from '../components/FinancialReports'
import Features from '../components/Features'
import HowItWorks from '../components/HowItWorks'
import Testimonials from '../components/Testimonials'
import Pricing from '../components/Pricing'
import FAQ from '../components/FAQ'
import Contact from '../components/Contact'
import FounderSpotlight from '../components/FounderSpotlight'
import Footer from '../components/Footer'
import RegisterModal from '../components/RegisterModal'
import { useLang } from '../lib/i18n'

export default function LandingHome() {
  const { lang, setLang } = useLang()
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string>('starter')

  const handleOpenRegister = (planId?: string) => {
    setSelectedPlan(planId || 'starter')
    setIsRegisterOpen(true)
  }

  return (
    <div className="min-h-screen bg-[#FDFCF8] text-[#292524] font-outfit relative overflow-x-hidden selection:bg-[#FFB7B2] selection:text-[#292524]">
      {/* 1. Global Persistent Analog Grain Overlay */}
      <GrainOverlay />

      {/* 2. Ambient Floating Background Blobs */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
        {/* Top-Right Peach Blob */}
        <div className="absolute -top-20 -right-20 w-[600px] h-[600px] rounded-full bg-[#FFE4E1] opacity-50 blur-[130px] animate-float-slow" />

        {/* Top-Left Lavender Blob */}
        <div className="absolute top-1/4 -left-32 w-[550px] h-[550px] rounded-full bg-[#EFEDF4] opacity-45 blur-[140px] animate-float-delayed" />

        {/* Middle Sage Blob */}
        <div className="absolute top-2/3 right-1/4 w-[500px] h-[500px] rounded-full bg-[#E8EFE8] opacity-40 blur-[130px] animate-float-slow" />
      </div>

      {/* 3. Floating Pill-Shaped Navigation Bar */}
      <Navbar
        lang={lang}
        setLang={setLang}
        onOpenRegister={() => handleOpenRegister('starter')}
      />

      {/* 4. Main Content Flow */}
      <main className="relative z-10">
        {/* Hero Section */}
        <Hero onOpenRegister={() => handleOpenRegister('starter')} />

        {/* Horizontal Scenario Scroll */}
        <ScenarioScroll />

        {/* Financial Reports & Analytics Dashboard */}
        <FinancialReports />

        {/* Features / Ecosystem */}
        <Features />

        {/* How It Works (3 Steps) */}
        <HowItWorks />

        {/* Physical Diary Entry Testimonials */}
        <Testimonials />

        {/* Pricing Tariffs */}
        <Pricing onOpenRegister={handleOpenRegister} />

        {/* Interactive FAQ Accordion */}
        <FAQ />

        {/* Waitlist & Lead Conversion Section */}
        <Contact onOpenRegister={() => handleOpenRegister('starter')} />

        {/* CEO & Founder Spotlight Section (Dedicated section at bottom of zaad.uz) */}
        <FounderSpotlight />
      </main>

      {/* 5. Minimal Softly Footer */}
      <Footer onOpenRegister={() => handleOpenRegister('starter')} />

      {/* 6. Onboarding Register Modal */}
      <RegisterModal
        isOpen={isRegisterOpen}
        initialPlan={selectedPlan}
        onClose={() => setIsRegisterOpen(false)}
      />
    </div>
  )
}
