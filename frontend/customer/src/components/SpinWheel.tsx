import { useEffect, useState } from 'react'
import { useLang } from '../lib/i18n'
import { Gift, RefreshCw, Check, Copy } from 'lucide-react'

interface Sector {
  labelUz: string
  labelRu: string
  color: string
  textColor: string
  gradientId: string
  prize: string
  code: string
}

interface Props {
  orderId: string
  restaurantName: string
  theme?: any
}

export default function SpinWheel({ orderId, restaurantName, theme }: Props) {
  const { t, lang } = useLang()
  
  const [rotation, setRotation] = useState(0)
  const [isSpinning, setIsSpinning] = useState(false)
  const [hasPlayed, setHasPlayed] = useState(false)
  const [wonSector, setWonSector] = useState<Sector | null>(null)
  const [showConfetti, setShowConfetti] = useState(false)
  const [copied, setCopied] = useState(false)

  // LocalStorage keys
  const playedKey = `dasturxon_spin_played_${orderId}`
  const prizeKey = `dasturxon_spin_prize_${orderId}`

  const spinTheme = theme?.spin_wheel_theme || 'brand'
  const isLuxury = spinTheme === 'luxury'

  const primary = theme?.primary_color || '#e94840'
  const accent = theme?.accent_color || '#f59e0b'

  // Dynamic sectors based on theme selection
  const sectors: Sector[] = [
    { labelUz: 'BEPUL CHOY', labelRu: 'БЕСПЛАТНЫЙ ЧАЙ', color: isLuxury ? '#121214' : primary, textColor: isLuxury ? '#e4e4e7' : '#ffffff', gradientId: isLuxury ? 'grad-luxury-dark' : 'grad-primary', prize: 'TEA', code: 'SPIN-TEA-992' },
    { labelUz: '5% CHEGIRMA', labelRu: 'СКИДКА 5%', color: isLuxury ? '#b89765' : '#f8fafc', textColor: isLuxury ? '#121214' : '#475569', gradientId: isLuxury ? 'grad-luxury-gold' : 'grad-white', prize: 'DISCOUNT5', code: 'SPIN5' },
    { labelUz: 'LIMONAD', labelRu: 'ЛИМОНАД', color: isLuxury ? '#1c1c1f' : accent, textColor: isLuxury ? '#e4e4e7' : '#ffffff', gradientId: isLuxury ? 'grad-luxury-slate' : 'grad-accent', prize: 'DRINK', code: 'SPIN-LIM-481' },
    { labelUz: 'YENGIL SALAT', labelRu: 'САЛАТ', color: isLuxury ? '#b89765' : '#f8fafc', textColor: isLuxury ? '#121214' : '#475569', gradientId: isLuxury ? 'grad-luxury-gold' : 'grad-white', prize: 'SALAD', code: 'SPIN-SAL-104' },
    { labelUz: 'SHIRINLIK', labelRu: 'ДЕСЕРТ', color: isLuxury ? '#121214' : primary, textColor: isLuxury ? '#e4e4e7' : '#ffffff', gradientId: isLuxury ? 'grad-luxury-dark' : 'grad-primary', prize: 'DESSERT', code: 'SPIN-DES-329' },
    { labelUz: '10% CHEGIRMA', labelRu: 'СКИДКА 10%', color: isLuxury ? '#1c1c1f' : '#f8fafc', textColor: isLuxury ? '#e4e4e7' : '#475569', gradientId: isLuxury ? 'grad-luxury-slate' : 'grad-white', prize: 'DISCOUNT10', code: 'SPIN10' },
  ]

  useEffect(() => {
    const savedPlayed = localStorage.getItem(playedKey)
    const savedPrizeIdx = localStorage.getItem(prizeKey)

    if (savedPlayed === 'true' && savedPrizeIdx !== null) {
      setHasPlayed(true)
      const idx = parseInt(savedPrizeIdx, 10)
      if (sectors[idx]) {
        setWonSector(sectors[idx])
      }
    }
  }, [orderId, spinTheme]) // Refresh if theme changes

  const spin = () => {
    if (isSpinning || hasPlayed) return

    setIsSpinning(true)
    
    const targetIdx = Math.floor(Math.random() * sectors.length)
    const numSectors = sectors.length
    const sectorAngle = 360 / numSectors
    
    const targetAngle = 270 - (targetIdx * sectorAngle + sectorAngle / 2)
    const extraSpins = 7 
    const finalRotation = extraSpins * 360 + targetAngle

    setRotation(finalRotation)

    setTimeout(() => {
      setIsSpinning(false)
      setHasPlayed(true)
      setWonSector(sectors[targetIdx])
      setShowConfetti(true)
      
      localStorage.setItem(playedKey, 'true')
      localStorage.setItem(prizeKey, String(targetIdx))
    }, 4100)
  }

  const resetGame = () => {
    localStorage.removeItem(playedKey)
    localStorage.removeItem(prizeKey)
    setRotation(0)
    setHasPlayed(false)
    setWonSector(null)
    setShowConfetti(false)
    setCopied(false)
  }

  const copyToClipboard = () => {
    if (!wonSector) return
    void navigator.clipboard.writeText(wonSector.code)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const currentLabel = wonSector ? (lang === 'ru' ? wonSector.labelRu : wonSector.labelUz) : ''

  return (
    <div 
      className={`border rounded-3xl p-6 transition-all duration-300 text-center relative overflow-hidden animate-in fade-in-up ${
        isLuxury 
          ? 'bg-[#18181b] border-white/5 shadow-[0_24px_50px_rgba(0,0,0,0.4)] text-[#e4e4e7]' 
          : 'bg-white border-gray-100 shadow-[0_12px_30px_rgba(0,0,0,0.04)] text-gray-900'
      }`}
    >
      {/* Confetti styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @keyframes gold-sparkle {
          0% { transform: translate(0, 0) scale(1) rotate(0deg); opacity: 1; }
          100% { transform: translate(var(--x), var(--y)) scale(0) rotate(360deg); opacity: 0; }
        }
        .sparkle-particle {
          animation: gold-sparkle 2.2s cubic-bezier(0.1, 0.8, 0.25, 1) forwards;
        }
      `}} />

      {/* Confetti (Golden & Brand Sparks) */}
      {showConfetti && (
        <div className="absolute inset-0 pointer-events-none z-10">
          {[...Array(50)].map((_, i) => {
            const angle = Math.random() * 2 * Math.PI
            const dist = 50 + Math.random() * 130
            const tx = `${Math.cos(angle) * dist}px`
            const ty = `${Math.sin(angle) * dist}px`
            const size = 3 + Math.random() * 4
            const color = isLuxury
              ? (i % 2 === 0 ? '#b89765' : '#fef08a')
              : (i % 2 === 0 ? primary : '#f59e0b')
            const delay = Math.random() * 0.3
            
            return (
              <div
                key={i}
                className="absolute sparkle-particle rounded-full"
                style={{
                  left: '50%',
                  top: '50%',
                  marginLeft: `-${size / 2}px`,
                  marginTop: `-${size / 2}px`,
                  width: `${size}px`,
                  height: `${size}px`,
                  backgroundColor: color,
                  boxShadow: `0 0 6px ${color}`,
                  animationDelay: `${delay}s`,
                  ['--x' as any]: tx,
                  ['--y' as any]: ty,
                }}
              />
            )
          })}
        </div>
      )}

      {/* Title */}
      <div className="space-y-1">
        <h3 className={`font-bold text-lg tracking-[0.08em] ${isLuxury ? 'text-white' : 'text-gray-900'}`}>
          {lang === 'ru' ? 'КОЛЕСО УДАЧИ' : 'OMAD CHARXI'}
        </h3>
        <p className={`text-xs max-w-sm mx-auto ${isLuxury ? 'text-zinc-400' : 'text-gray-500'}`}>
          {lang === 'ru' 
            ? `Активируйте колесо и получите приятный бонус от ${restaurantName}` 
            : `Charxni aylantiring va ${restaurantName}dan maxsus yutuqni qo'lga kiriting`}
        </p>
      </div>

      {/* Premium Minimal Wheel */}
      {!hasPlayed || isSpinning ? (
        <div className="relative w-[300px] h-[300px] mx-auto flex items-center justify-center select-none">
          {/* SVG Wheel */}
          <svg
            viewBox="0 0 200 200"
            className="w-[280px] h-[280px] cursor-pointer overflow-visible"
            onClick={spin}
          >
            <defs>
              <linearGradient id="grad-primary" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={primary} />
                <stop offset="100%" stopColor={primary} stopOpacity={0.9} />
              </linearGradient>
              <linearGradient id="grad-accent" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={accent} />
                <stop offset="100%" stopColor={accent} stopOpacity={0.9} />
              </linearGradient>
              <linearGradient id="grad-white" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="100%" stopColor="#f1f5f9" />
              </linearGradient>
              
              <linearGradient id="grad-luxury-dark" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#121214" />
                <stop offset="100%" stopColor="#1c1c1f" />
              </linearGradient>
              <linearGradient id="grad-luxury-gold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#d4b27c" />
                <stop offset="100%" stopColor="#b89765" />
              </linearGradient>
              <linearGradient id="grad-luxury-slate" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1c1c1f" />
                <stop offset="100%" stopColor="#2d2d30" />
              </linearGradient>
            </defs>

            <g
              style={{
                transform: `rotate(${rotation}deg)`,
                transformOrigin: '100px 100px',
                transition: isSpinning ? 'transform 4.5s cubic-bezier(0.1, 0.85, 0.15, 1)' : 'none',
              }}
            >
              {/* Outer Minimal Ring */}
              <circle 
                cx="100" 
                cy="100" 
                r="96" 
                fill={isLuxury ? '#18181b' : '#ffffff'} 
                stroke={isLuxury ? '#b89765' : 'rgba(0,0,0,0.06)'} 
                strokeWidth="2.5" 
              />
              
              {/* Sectors */}
              {sectors.map((sec, idx) => {
                const angle = idx * 60
                return (
                  <g key={idx} transform={`rotate(${angle}, 100, 100)`}>
                    <path
                      d="M 100 100 L 183.1 52 A 96 96 0 0 1 183.1 148 Z"
                      fill={`url(#${sec.gradientId})`}
                      stroke={isLuxury ? '#18181b' : 'rgba(0,0,0,0.04)'}
                      strokeWidth="1.5"
                    />
                    
                    {/* Elegant Text */}
                    <text
                      x="172"
                      y="100"
                      fill={sec.textColor}
                      fontWeight="700"
                      fontSize="5"
                      letterSpacing="0.08em"
                      textAnchor="end"
                      dominantBaseline="middle"
                      style={{
                        fontFamily: 'Inter, system-ui, sans-serif',
                      }}
                    >
                      {lang === 'ru' ? sec.labelRu : sec.labelUz}
                    </text>
                  </g>
                )
              })}
            </g>

            {/* Center Hub */}
            <circle 
              cx="100" 
              cy="100" 
              r="16" 
              fill={isLuxury ? '#18181b' : '#ffffff'} 
              stroke={isLuxury ? '#b89765' : 'rgba(0,0,0,0.05)'} 
              strokeWidth="2" 
            />
            <circle cx="100" cy="100" r="8" fill={isLuxury ? '#b89765' : primary} />
          </svg>

          {/* Needle Pointer */}
          <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-4 h-6 z-20">
            <svg viewBox="0 0 20 30" className="w-full h-full">
              <path d="M 10 0 L 20 12 L 13 22 L 10 30 L 7 22 L 0 12 Z" fill={isLuxury ? '#b89765' : primary} />
            </svg>
          </div>

          {/* SPIN text button */}
          {!isSpinning && !hasPlayed && (
            <button
              onClick={spin}
              className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-11 h-11 rounded-full flex items-center justify-center font-bold text-[10px] active:scale-95 transition-all duration-200 z-30 tracking-wider shadow-md ${
                isLuxury 
                  ? 'bg-[#18181b] border-2 border-[#b89765] text-[#b89765] hover:bg-[#b89765] hover:text-[#18181b]' 
                  : 'bg-white border border-gray-100 text-gray-800 hover:bg-gray-50'
              }`}
            >
              SPIN
            </button>
          )}
        </div>
      ) : (
        /* Winner Ticket Card */
        <div className="py-4 px-2 max-w-sm mx-auto animate-in zoom-in-95 duration-500">
          <div 
            className={`border rounded-3xl p-6 text-center relative overflow-hidden shadow-xl ${
              isLuxury 
                ? 'bg-[#202024] border-white/5' 
                : 'bg-slate-50/50 border-gray-100'
            }`}
          >
            {/* Ambient glow */}
            <div 
              className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 rounded-full blur-3xl pointer-events-none" 
              style={{ backgroundColor: isLuxury ? 'rgba(184, 151, 101, 0.05)' : `rgba(var(--brand-rgb, 233, 72, 64), 0.05)` }}
            />

            <div className="relative z-10 space-y-5">
              <div 
                className={`w-12 h-12 rounded-2xl flex items-center justify-center mx-auto border animate-pulse ${
                  isLuxury 
                    ? 'bg-[#b89765]/10 border-[#b89765]/20 text-[#b89765]' 
                    : 'bg-brand-500/10 border-brand-500/20 text-brand-600'
                }`}
                style={!isLuxury ? { color: primary, backgroundColor: `${primary}10`, borderColor: `${primary}20` } : {}}
              >
                <Gift className="w-6 h-6" />
              </div>
              
              <div className="space-y-1">
                <p className={`text-[9px] font-semibold tracking-[0.15em] uppercase ${isLuxury ? 'text-[#b89765]' : 'text-gray-500'}`}>
                  {lang === 'ru' ? 'ВАШ ВЫИГРЫШ' : 'YUTUG\'INGIZ'}
                </p>
                <h4 className={`text-xl font-bold tracking-tight ${isLuxury ? 'text-white' : 'text-gray-900'}`}>
                  {currentLabel}
                </h4>
              </div>

              <div className={`pt-4 border-t space-y-4 ${isLuxury ? 'border-white/5' : 'border-gray-100'}`}>
                <p className={`text-[10px] leading-relaxed max-w-[240px] mx-auto ${isLuxury ? 'text-zinc-400' : 'text-gray-500'}`}>
                  {lang === 'ru' 
                    ? 'Покажите код официанту, чтобы получить подарок:' 
                    : 'Sovg\'angizni olish uchun ushbu kodni ofitsiantga ko\'rsating:'}
                </p>
                
                <div 
                  className={`flex items-center justify-between border rounded-2xl p-3 max-w-[260px] mx-auto ${
                    isLuxury 
                      ? 'bg-[#121214] border-white/5' 
                      : 'bg-white border-gray-200/60 shadow-sm'
                  }`}
                >
                  <span 
                    className="font-mono font-bold text-sm tracking-widest pl-2"
                    style={{ color: isLuxury ? '#b89765' : primary }}
                  >
                    {wonSector?.code}
                  </span>
                  
                  <button
                    type="button"
                    onClick={copyToClipboard}
                    className={`p-2 rounded-xl active:scale-95 transition-all duration-200 ${
                      isLuxury 
                        ? 'bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white' 
                        : 'bg-gray-50 hover:bg-gray-100 text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-500" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>
                </div>

                {/* Reset button */}
                <div className={`pt-3 border-t border-dashed ${isLuxury ? 'border-white/5' : 'border-gray-200/60'}`}>
                  <button
                    type="button"
                    onClick={resetGame}
                    className={`text-[9px] font-semibold tracking-wider uppercase flex items-center justify-center gap-1 mx-auto transition-colors ${
                      isLuxury 
                        ? 'text-zinc-500 hover:text-[#b89765]' 
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                    style={!isLuxury ? { color: `${primary}bb` } : {}}
                  >
                    <RefreshCw className="w-3 h-3" />
                    {lang === 'ru' ? 'Сбросить для теста' : 'Test uchun qayta o\'ynash'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Action Footer */}
      {!hasPlayed && !isSpinning && (
        <button
          type="button"
          onClick={spin}
          className={`w-full font-bold text-xs uppercase tracking-widest rounded-2xl py-3 flex items-center justify-center gap-1.5 transition-all duration-200 shadow-md hover:shadow-lg active:scale-[0.98] ${
            isLuxury 
              ? 'text-[#121214] bg-[#b89765] hover:bg-[#d4b27c]' 
              : 'text-white hover:opacity-90'
          }`}
          style={!isLuxury ? { background: `linear-gradient(135deg, ${primary}, ${accent})` } : {}}
        >
          <RefreshCw className="w-3.5 h-3.5" />
          {lang === 'ru' ? 'Запустить Колесо' : 'Aylantirish'}
        </button>
      )}
    </div>
  )
}
