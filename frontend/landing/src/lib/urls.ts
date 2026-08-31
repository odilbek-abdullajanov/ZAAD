export function getAdminUrl(path = ''): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const protocol = window.location.protocol

    // 1. Production domain
    if (host === 'zaad.uz' || host === 'www.zaad.uz') {
      return `https://admin.zaad.uz${path}`
    }

    // 2. Wildcard DNS (16.171.198.130.sslip.io -> admin.16.171.198.130.sslip.io)
    if (host.includes('sslip.io') || host.includes('nip.io')) {
      const adminHost = host.startsWith('landing.') ? host.replace('landing.', 'admin.') : `admin.${host}`
      return `${protocol}//${adminHost}${path}`
    }

    // 3. Localhost / 127.0.0.1
    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://localhost:5173${path}`
    }

    // 4. Local network IP (e.g. 192.168.1.x)
    return `http://${host}:5173${path}`
  }

  const customEnv = import.meta.env.VITE_ADMIN_BASE_URL as string | undefined
  if (customEnv) {
    return `${customEnv.replace(/\/$/, '')}${path}`
  }

  return `http://localhost:5173${path}`
}

export function getSuperAdminUrl(path = ''): string {
  if (typeof window !== 'undefined') {
    const host = window.location.hostname
    const protocol = window.location.protocol

    if (host === 'zaad.uz' || host === 'www.zaad.uz') {
      return `https://super.zaad.uz${path}`
    }

    if (host.includes('sslip.io') || host.includes('nip.io')) {
      const superHost = host.startsWith('landing.') ? host.replace('landing.', 'super.') : `super.${host}`
      return `${protocol}//${superHost}${path}`
    }

    if (host === 'localhost' || host === '127.0.0.1') {
      return `http://localhost:5180${path}`
    }

    return `http://${host}:5180${path}`
  }

  const customEnv = import.meta.env.VITE_SUPER_ADMIN_BASE_URL as string | undefined
  if (customEnv) {
    return `${customEnv.replace(/\/$/, '')}${path}`
  }

  return `http://localhost:5180${path}`
}
