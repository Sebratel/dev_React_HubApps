import { api } from '@/lib/api'
import type { AppItemModel } from '@/types/models'
import { withDestino } from '@/utils/appDestino'

interface AppRow {
  id: string
  name: string
  description: string | null
  url: string
  icon_url: string | null
  card_color: string | null
  pass_token: number
  pass_user: number
  embed?: number
  is_active: number
  status: string
  allowed_profiles: string | string[]
  allowed_users: string | string[]
  allowed_teams: string | string[]
  created_at: string
  updated_at: string
}

function parseJson(value: string | string[]): string[] {
  if (Array.isArray(value)) return value
  try {
    return JSON.parse(value)
  } catch {
    return []
  }
}

function rowToApp(row: AppRow): AppItemModel {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon_url ?? '📦',
    lottie: null,
    description: row.description ?? '',
    type: 'internal',
    launchMode: 'url',
    deepLink: null,
    openInExternalBrowser: false,
    passUser: !!row.pass_user,
    passToken: !!row.pass_token,
    embed: !!row.embed,
    url: row.url,
    route: null,
    allowedProfiles: parseJson(row.allowed_profiles),
    allowedUsers: parseJson(row.allowed_users),
    allowedTeams: parseJson(row.allowed_teams),
    status: (row.status as import('@/types/enums').AppStatus) ?? (row.is_active ? 'active' : 'maintenance'),
    cardColor: row.card_color ?? null,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export async function getApps(): Promise<AppItemModel[]> {
  const rows = await api.get<AppRow[]>('/apps')
  return rows.map(rowToApp)
}

export function searchApps(apps: AppItemModel[], searchQuery: string): AppItemModel[] {
  const term = searchQuery.trim().toLowerCase()
  if (!term) return apps
  return apps.filter(
    (app) => app.name.toLowerCase().includes(term) || app.description.toLowerCase().includes(term)
  )
}

export async function requestAppLaunchToken(
  appId: string
): Promise<{ token: string; expiresAt: string }> {
  return api.post<{ token: string; expiresAt: string }>(`/apps/${appId}/launch-token`)
}

/**
 * URL final do app: com SSO, pede um token de lançamento (5 min) e anexa `sso_token`;
 * sem SSO, usa buildAppUrl (que anexa uid/nome/email quando passUser).
 */
export async function resolveLaunchUrl(
  app: AppItemModel,
  user: { id: string; name: string; email: string },
  destino?: string | null
): Promise<string> {
  // Link direto para uma tela do app (ex.: /gmud/123); sem destino (ou inseguro), abre a raiz.
  const alvo = destino && app.url ? { ...app, url: withDestino(app.url, destino) } : app
  if (alvo.passToken) {
    const { token } = await requestAppLaunchToken(alvo.id)
    const sep = alvo.url && alvo.url.includes('?') ? '&' : '?'
    return `${alvo.url}${sep}sso_token=${encodeURIComponent(token)}`
  }
  return buildAppUrl(alvo, user.id, user.name, user.email)
}

export function buildAppUrl(
  app: AppItemModel,
  userId: string,
  userName: string,
  userEmail: string
): string {
  if (!app.url) return '#'
  if (!app.passUser) return app.url
  const params = new URLSearchParams({ uid: userId, name: userName, email: userEmail })
  const sep = app.url.includes('?') ? '&' : '?'
  return `${app.url}${sep}${params.toString()}`
}
