import {
  Send,
  Instagram,
  Facebook,
  MessageCircle,
  Youtube,
  Mail,
  Phone,
  Globe,
  Link as LinkIcon,
  type LucideIcon,
} from 'lucide-react'
import type { SocialPlatform } from './types'

const ICON_MAP: Record<SocialPlatform, LucideIcon> = {
  telegram: Send,
  instagram: Instagram,
  facebook: Facebook,
  whatsapp: MessageCircle,
  youtube: Youtube,
  email: Mail,
  phone: Phone,
  website: Globe,
  custom: LinkIcon,
}

const LABEL_MAP: Record<SocialPlatform, { uz: string; ru: string; en: string }> = {
  telegram: { uz: 'Telegram', ru: 'Telegram', en: 'Telegram' },
  instagram: { uz: 'Instagram', ru: 'Instagram', en: 'Instagram' },
  facebook: { uz: 'Facebook', ru: 'Facebook', en: 'Facebook' },
  whatsapp: { uz: 'WhatsApp', ru: 'WhatsApp', en: 'WhatsApp' },
  youtube: { uz: 'YouTube', ru: 'YouTube', en: 'YouTube' },
  email: { uz: 'Email', ru: 'Email', en: 'Email' },
  phone: { uz: 'Telefon', ru: 'Телефон', en: 'Phone' },
  website: { uz: 'Veb-sayt', ru: 'Сайт', en: 'Website' },
  custom: { uz: 'Havola', ru: 'Ссылка', en: 'Link' },
}

const COLOR_MAP: Record<SocialPlatform, string> = {
  telegram: 'bg-[#0088cc] hover:bg-[#0077bb]',
  instagram: 'bg-gradient-to-tr from-yellow-500 via-pink-500 to-purple-600 hover:opacity-90',
  facebook: 'bg-[#1877F2] hover:bg-[#1466d8]',
  whatsapp: 'bg-[#25D366] hover:bg-[#1fb755]',
  youtube: 'bg-[#FF0000] hover:bg-[#d90000]',
  email: 'bg-gray-700 hover:bg-gray-800',
  phone: 'bg-emerald-600 hover:bg-emerald-700',
  website: 'bg-slate-700 hover:bg-slate-800',
  custom: 'bg-slate-600 hover:bg-slate-700',
}

export function getSocialIcon(platform: SocialPlatform): LucideIcon {
  return ICON_MAP[platform] ?? LinkIcon
}

export function getDefaultLabel(
  platform: SocialPlatform,
  lang: 'uz' | 'ru' | 'en'
): string {
  return LABEL_MAP[platform]?.[lang] ?? platform
}

export function getSocialColor(platform: SocialPlatform): string {
  return COLOR_MAP[platform] ?? COLOR_MAP.custom
}

export function buildSocialHref(platform: SocialPlatform, url: string): string {
  const trimmed = (url || '').trim()
  if (!trimmed) return '#'
  if (platform === 'email' && !trimmed.startsWith('mailto:')) {
    return `mailto:${trimmed}`
  }
  if (platform === 'phone' && !trimmed.startsWith('tel:')) {
    return `tel:${trimmed.replace(/\s+/g, '')}`
  }
  if (
    !trimmed.startsWith('http://') &&
    !trimmed.startsWith('https://') &&
    !trimmed.startsWith('mailto:') &&
    !trimmed.startsWith('tel:')
  ) {
    return `https://${trimmed}`
  }
  return trimmed
}
