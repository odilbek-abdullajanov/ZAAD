import { motion } from 'framer-motion'
import { QrCode, Utensils, Bot, ChefHat, Sparkles } from 'lucide-react'

export default function AtmosphereBackground() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none overflow-hidden select-none">
      
      {/* 1. Global Ambient Base Gradients */}
      <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/50 via-slate-50 to-white dark:from-[#02100a] dark:via-black dark:to-black transition-colors duration-500" />

      {/* 2. Volumetric Emerald Light Cones (Top & Center Beams) */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1100px] h-[700px] bg-gradient-to-b from-emerald-500/15 via-emerald-500/5 to-transparent rounded-full blur-[160px]" />
      <div className="absolute top-1/3 right-[-100px] w-[800px] h-[800px] bg-emerald-600/8 dark:bg-emerald-600/12 rounded-full blur-[180px]" />
      <div className="absolute top-2/3 left-[-150px] w-[700px] h-[700px] bg-emerald-400/8 dark:bg-emerald-400/8 rounded-full blur-[160px]" />
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] bg-emerald-500/10 rounded-full blur-[170px]" />

      {/* 3. Subtle Perspective Grid Matrix Lines */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(16,185,129,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(16,185,129,0.04)_1px,transparent_1px)] dark:bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_40%,black_40%,transparent_100%)]" />

      {/* 4. Multi-tier Animated Parallax Starfield (Emerald in Light, White/Emerald in Dark) */}
      <div className="opacity-80 dark:opacity-100 transition-opacity duration-700">
        <div className="absolute top-0 left-0 stars-1 animate-[animStar_45s_linear_infinite]" />
        <div className="absolute top-0 left-0 stars-2 animate-[animStar_75s_linear_infinite]" />
        <div className="absolute top-0 left-0 w-full h-full animate-twinkle">
          <div className="stars-3 animate-[animStar_105s_linear_infinite]" />
        </div>
      </div>

      {/* 5. Floating Abstract Restaurant Wireframe Shapes & Geometric Nodes */}
      <div className="absolute top-[18%] left-[8%] opacity-30 dark:opacity-20 animate-pulse">
        <div className="w-48 h-48 rounded-full border border-emerald-500/40 border-dashed" />
      </div>
      <div className="absolute top-[45%] right-[6%] opacity-30 dark:opacity-20">
        <div className="w-64 h-64 rounded-full border border-emerald-400/30 rotate-45" />
      </div>
      <div className="absolute top-[75%] left-[5%] opacity-20 dark:opacity-15">
        <div className="w-56 h-56 rounded-3xl border border-emerald-500/30 rotate-12" />
      </div>

      {/* 6. Massive Luxury Typographic Section Watermarks */}
      {/* Watermark 1: Hero OS */}
      <div className="absolute top-[15%] left-1/2 -translate-x-1/2 opacity-[0.04] dark:opacity-[0.07] text-[18vw] font-black font-manrope tracking-tighter text-slate-950 dark:text-white whitespace-nowrap leading-none">
        RESTORAN OS
      </div>

      {/* Watermark 2: Features Ecosystem */}
      <div className="absolute top-[42%] left-1/2 -translate-x-1/2 opacity-[0.03] dark:opacity-[0.06] text-[16vw] font-black font-manrope tracking-tighter text-slate-950 dark:text-white whitespace-nowrap leading-none">
        ECOSYSTEM
      </div>

      {/* Watermark 3: Analytics & Profit */}
      <div className="absolute top-[65%] left-1/2 -translate-x-1/2 opacity-[0.03] dark:opacity-[0.05] text-[15vw] font-black font-manrope tracking-tighter text-slate-950 dark:text-white whitespace-nowrap leading-none">
        ANALYTICS
      </div>

      {/* Watermark 4: Telegram & QR */}
      <div className="absolute top-[85%] left-1/2 -translate-x-1/2 opacity-[0.03] dark:opacity-[0.05] text-[17vw] font-black font-manrope tracking-tighter text-slate-950 dark:text-white whitespace-nowrap leading-none">
        AUTOMATION
      </div>

      {/* 7. Subtle Glowing Connection Beams */}
      <div className="absolute top-[28%] left-1/2 -translate-x-1/2 w-[70%] h-[1px] bg-gradient-to-r from-transparent via-emerald-500/30 to-transparent" />
      <div className="absolute top-[52%] left-1/2 -translate-x-1/2 w-[80%] h-[1px] bg-gradient-to-r from-transparent via-emerald-500/25 to-transparent" />
      <div className="absolute top-[78%] left-1/2 -translate-x-1/2 w-[75%] h-[1px] bg-gradient-to-r from-transparent via-emerald-500/20 to-transparent" />

    </div>
  )
}
