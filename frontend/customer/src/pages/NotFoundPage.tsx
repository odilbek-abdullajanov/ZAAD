import { useLang } from '../lib/i18n'

export default function NotFoundPage() {
  const { t } = useLang()
  return (
    <div className="min-h-screen flex items-center justify-center p-6 text-center">
      <div className="max-w-sm">
        <p className="text-6xl mb-4">🤔</p>
        <h2 className="text-xl font-semibold mb-2">{t('not_found_title')}</h2>
        <p className="text-sm text-gray-500">{t('not_found_text')}</p>
      </div>
    </div>
  )
}
