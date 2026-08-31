import React from 'react'

export function ZaadZIcon({ className = 'w-4 h-4', color }: { className?: string; color?: string }) {
  return (
    <svg viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      <path
        d="M160,406.224l160.559,-212.448l119.441,0l-161.049,212.448l-118.951,0Zm0,68.042l0,-68.042l53.357,-12.727l222.238,0l0,80.769l-275.594,0Zm7.832,-267.762l0,-80.769l272.168,0l0,68.042l-54.336,12.727l-217.832,0Z"
        fill={color || 'currentColor'}
      />
    </svg>
  )
}

interface ZaadBadgeProps {
  size?: 'sm' | 'md' | 'lg' | 'xl'
  variant?: 'coral-dark' | 'coral-cream' | 'dark-coral' | 'white-black'
  className?: string
}

export function ZaadBadge({ size = 'md', variant = 'coral-dark', className = '' }: ZaadBadgeProps) {
  const sizeMap = {
    sm: 'w-7 h-7 rounded-xl p-1',
    md: 'w-8 h-8 rounded-xl p-1.5',
    lg: 'w-10 h-10 rounded-2xl p-2',
    xl: 'w-14 h-14 rounded-2xl p-2.5',
  }

  const variantMap = {
    'coral-dark': 'bg-[#FFB7B2] text-[#292524]',
    'coral-cream': 'bg-[#FFB7B2] text-[#FDFCF8]',
    'dark-coral': 'bg-[#292524] text-[#FFB7B2]',
    'white-black': 'bg-white text-[#292524] border border-stone-200/80',
  }

  return (
    <div className={`flex items-center justify-center shadow-soft-sm shrink-0 ${sizeMap[size]} ${variantMap[variant]} ${className}`}>
      <ZaadZIcon className="w-full h-full" />
    </div>
  )
}
