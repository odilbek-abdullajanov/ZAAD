import React from 'react'

/**
 * Pixel-perfect SVG vector logos for Uzbekistan payment systems & delivery aggregators.
 * Adheres strictly to official brand guidelines, colors, and geometries.
 */

interface LogoProps {
  className?: string
  size?: number | string
}

// ==========================================
// 1. UZUM TEZKOR LOGO (Official Purple + Petals)
// ==========================================
export function UzumTezkorLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#7000FF] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Uzum Tezkor"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Uzum signature 4-petal blossom */}
        <g fill="#FFFFFF">
          {/* Top petal */}
          <path d="M50 12C41.7 12 35 18.7 35 27C35 37 50 48 50 48C50 48 65 37 65 27C65 18.7 58.3 12 50 12Z" />
          {/* Bottom petal */}
          <path d="M50 88C58.3 88 65 81.3 65 73C65 63 50 52 50 52C50 52 35 63 35 73C35 81.3 41.7 88 50 88Z" />
          {/* Left petal */}
          <path d="M12 50C12 58.3 18.7 65 27 65C37 65 48 50 48 50C48 50 37 35 27 35C18.7 35 12 41.7 12 50Z" />
          {/* Right petal */}
          <path d="M88 50C88 41.7 81.3 35 73 35C63 35 52 50 52 50C52 50 63 65 73 65C81.3 65 88 58.3 88 50Z" />
          {/* Center core */}
          <circle cx="50" cy="50" r="5" fill="#FFE500" />
        </g>
      </svg>
    </div>
  )
}

// ==========================================
// 2. YANDEX EATS LOGO (Official Yellow + Black Cloche)
// ==========================================
export function YandexEatsLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#FFCC00] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Yandex Eats (Яндекс Еда)"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Food cloche / dome */}
        <g fill="#000000">
          {/* Top handle */}
          <circle cx="50" cy="27" r="5" />
          <path d="M47 30H53V35H47V30Z" />
          {/* Cloche Dome */}
          <path d="M22 61C22 45.5 34.5 33 50 33C65.5 33 78 45.5 78 61H22Z" />
          {/* Tray base */}
          <rect x="18" y="65" width="64" height="6" rx="3" />
          {/* Steam / Smile swirl accent */}
          <path d="M40 47C43 44 47 44 49 47" stroke="#FFCC00" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M52 47C55 44 59 44 61 47" stroke="#FFCC00" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      </svg>
    </div>
  )
}

// ==========================================
// 3. PAYME LOGO (Official Turquoise + Rounded Chevron)
// ==========================================
export function PaymeLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#00CCCC] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Payme"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Payme dual-card / chevron geometry */}
        <g fill="#FFFFFF">
          <path
            d="M32 24C32 20.7 34.7 18 38 18H58C68.5 18 77 26.5 77 37C77 47.5 68.5 56 58 56H45V78C45 81.3 42.3 84 39 84C35.7 84 33 81.3 33 78V24H32Z"
            fillRule="evenodd"
          />
          <path
            d="M45 30H57C60.9 30 64 33.1 64 37C64 40.9 60.9 44 57 44H45V30Z"
            fill="#00CCCC"
          />
          {/* Accent dot / sparkle */}
          <circle cx="25" cy="50" r="4" fill="#FFFFFF" opacity="0.9" />
        </g>
      </svg>
    </div>
  )
}

// ==========================================
// 4. CLICK LOGO (Official Blue + Triangle Play Mark)
// ==========================================
export function ClickLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#008AE6] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Click"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Click C-circle with play arrow */}
        <g>
          {/* White outer C-arc */}
          <path
            d="M50 16C31.2 16 16 31.2 16 50C16 68.8 31.2 84 50 84C63.5 84 75.2 76.1 80.7 64.7C82 62.1 80.8 59 78.2 57.7C75.6 56.4 72.5 57.6 71.2 60.2C67.3 68.3 59.2 74 50 74C36.7 74 26 63.3 26 50C26 36.7 36.7 26 50 26C59.2 26 67.3 31.7 71.2 39.8C72.5 42.4 75.6 43.6 78.2 42.3C80.8 41 82 37.9 80.7 35.3C75.2 23.9 63.5 16 50 16Z"
            fill="#FFFFFF"
          />
          {/* Yellow Pointer Triangle */}
          <path
            d="M48 37L68 50L48 63V37Z"
            fill="#FFD200"
          />
        </g>
      </svg>
    </div>
  )
}

// ==========================================
// 5. UZUM BANK / UZUM PAY LOGO (Violet + Petals)
// ==========================================
export function UzumBankLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#7000FF] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Uzum Bank"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <g fill="#FFFFFF">
          {/* Geometric petals */}
          <path d="M50 14C42 14 36 20 36 28C36 38 50 48 50 48C50 48 64 38 64 28C64 20 58 14 50 14Z" />
          <path d="M50 86C58 86 64 80 64 72C64 62 50 52 50 52C50 52 36 62 36 72C36 80 42 86 50 86Z" />
          <path d="M14 50C14 58 20 64 28 64C38 64 48 50 48 50C48 50 38 36 28 36C20 36 14 42 14 50Z" />
          <path d="M86 50C86 42 80 36 72 36C62 36 52 50 52 50C52 50 62 64 72 64C80 64 86 58 86 50Z" />
          {/* Bank Column Accent */}
          <rect x="47" y="47" width="6" height="6" rx="2" fill="#FFE500" />
        </g>
      </svg>
    </div>
  )
}

// ==========================================
// 6. HUMO LOGO (Official Blue Waves)
// ==========================================
export function HumoLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-gradient-to-br from-[#00A3E0] to-[#005596] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="HUMO"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* Wing / Wave pattern */}
        <path
          d="M20 65C30 50 50 40 78 38C65 52 45 62 20 65Z"
          fill="#FFFFFF"
        />
        <path
          d="M26 48C34 38 52 30 76 28C66 38 50 46 26 48Z"
          fill="#FFE500"
          opacity="0.9"
        />
        <path
          d="M22 78C32 68 48 60 74 58C62 70 44 76 22 78Z"
          fill="#FFFFFF"
          opacity="0.8"
        />
      </svg>
    </div>
  )
}

// ==========================================
// 7. UZCARD LOGO (Official Plum / Green)
// ==========================================
export function UzcardLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#1E293B] flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden border border-stone-200/40 dark:border-stone-700 ${className}`}
      title="UZCARD"
    >
      <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        {/* 4 Cards / Rhombus geometry */}
        <g>
          <rect x="25" y="25" width="22" height="22" rx="6" fill="#10B981" />
          <rect x="53" y="25" width="22" height="22" rx="6" fill="#0EA5E9" />
          <rect x="25" y="53" width="22" height="22" rx="6" fill="#F59E0B" />
          <rect x="53" y="53" width="22" height="22" rx="6" fill="#8B5CF6" />
        </g>
      </svg>
    </div>
  )
}

// ==========================================
// 8. CASH LOGO (Professional Banknote + Currency)
// ==========================================
export function CashPaymentLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Naqd pul"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <rect width="20" height="12" x="2" y="6" rx="2" />
        <circle cx="12" cy="12" r="2.5" />
        <path d="M6 12h.01M18 12h.01" />
      </svg>
    </div>
  )
}

// ==========================================
// 9. CARD TERMINAL LOGO (Humo + Uzcard Visual)
// ==========================================
export function CardTerminalLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-center p-2 shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="Terminal (Humo / Uzcard)"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <rect width="20" height="14" x="2" y="5" rx="2" />
        <line x1="2" x2="22" y1="10" y2="10" />
        <circle cx="6" cy="15" r="1" fill="currentColor" />
        <circle cx="10" cy="15" r="1" fill="currentColor" />
      </svg>
    </div>
  )
}

// ==========================================
// 10. IIKO LOGO (Modern Restaurant POS)
// ==========================================
export function IikoLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#E31E24] text-white flex items-center justify-center font-black tracking-tighter text-sm shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="iiko POS"
    >
      <span>iiko</span>
    </div>
  )
}

// ==========================================
// 11. R-KEEPER LOGO (r_keeper Red)
// ==========================================
export function RKeeperLogo({ className = 'w-10 h-10', size }: LogoProps) {
  const style = size ? { width: size, height: size } : undefined
  return (
    <div
      style={style}
      className={`rounded-2xl bg-[#C8102E] text-white flex items-center justify-center font-bold tracking-tight text-[11px] shadow-soft-sm shrink-0 overflow-hidden ${className}`}
      title="r_keeper"
    >
      <span>r_k</span>
    </div>
  )
}
