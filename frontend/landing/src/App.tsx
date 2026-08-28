import { useState } from 'react'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Features from './components/Features'
import FinancialReports from './components/FinancialReports'
import HowItWorks from './components/HowItWorks'
import Restaurants from './components/Restaurants'
import Pricing from './components/Pricing'
import Testimonials from './components/Testimonials'
import FAQ from './components/FAQ'
import Contact from './components/Contact'
import Footer from './components/Footer'
import RegisterModal from './components/RegisterModal'
import ThemeSwitcher from './components/ThemeSwitcher'
import { useLang } from './lib/i18n'
import { useTheme } from './lib/theme'

export default function App() {
  const { lang, setLang } = useLang()
  const { mode, resolvedTheme, setMode } = useTheme()
  const [isRegisterOpen, setIsRegisterOpen] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string>('starter')

  const handleOpenRegister = (planId?: string) => {
    setSelectedPlan(planId || 'starter')
    setIsRegisterOpen(true)
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-black text-slate-900 dark:text-white font-inter relative overflow-x-hidden selection-emerald selection:bg-emerald-500 selection:text-black transition-colors duration-300">
      {/* Global Background Layer */}
      <div className="fixed inset-0 z-0 pointer-events-none transition-opacity duration-500">
        {/* Subtle deep gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/40 via-slate-50 to-white dark:from-[#03150d] dark:via-black dark:to-black transition-colors duration-500" />
        
        {/* Animated Parallax Stars (Emerald in Light mode, White/Emerald in Dark mode) */}
        <div className="opacity-90 dark:opacity-100 transition-opacity duration-700">
          <div className="absolute top-0 left-0 stars-1 animate-[animStar_45s_linear_infinite]" />
          <div className="absolute top-0 left-0 stars-2 animate-[animStar_75s_linear_infinite]" />
          <div className="absolute top-0 left-0 w-full h-full animate-twinkle">
            <div className="stars-3 animate-[animStar_105s_linear_infinite]" />
          </div>
        </div>
        
        {/* Central Emerald Radial Glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[900px] bg-emerald-500/10 dark:bg-emerald-500/10 rounded-full blur-[160px]" />
        <div className="absolute top-3/4 right-10 w-[700px] h-[700px] bg-emerald-600/5 dark:bg-emerald-600/8 rounded-full blur-[170px]" />
        <div className="absolute top-1/2 left-10 w-[500px] h-[500px] bg-emerald-400/5 dark:bg-emerald-400/5 rounded-full blur-[140px]" />
        
        {/* Grid pattern with radial mask */}
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,0,0,0.03)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(circle_at_center,black_45%,transparent_85%)]" />
      </div>

      {/* Top Gradient Blur */}
      <div className="gradient-blur opacity-40 dark:opacity-100 transition-opacity" />

      {/* Clean Main Navigation Bar */}
      <Navbar
        lang={lang}
        setLang={setLang}
      />
      
      <main className="relative z-10">
        <Hero onOpenRegister={() => handleOpenRegister('starter')} />
        <Features />
        <FinancialReports />
        <HowItWorks />
        <Restaurants onOpenRegister={() => handleOpenRegister('starter')} />
        <Testimonials />
        <Pricing onOpenRegister={handleOpenRegister} />
        <FAQ />
        <Contact onOpenRegister={() => handleOpenRegister('starter')} />
      </main>

      <Footer onOpenRegister={() => handleOpenRegister('starter')} />

      {/* Quick Restaurant Onboarding Modal */}
      <RegisterModal
        isOpen={isRegisterOpen}
        initialPlan={selectedPlan}
        onClose={() => setIsRegisterOpen(false)}
      />

      {/* Standalone Floating Theme Selector Widget */}
      <ThemeSwitcher
        mode={mode}
        resolvedTheme={resolvedTheme}
        setMode={setMode}
      />
    </div>
  )
}
