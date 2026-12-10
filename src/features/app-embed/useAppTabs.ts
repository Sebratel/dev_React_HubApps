import { useCallback, useMemo } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import { useAuthStore } from '@/stores/auth.store'
import { selectTabsOf, useAppTabsStore } from '@/stores/app-tabs.store'
import { useApps } from '@/features/dashboard/hooks/useApps'
import type { AppItemModel } from '@/types/models'

export const appTabPath = (appId: string) => `/app/${encodeURIComponent(appId)}`

/**
 * Abas de apps embutidos da pessoa logada: a lista (só apps que ela ainda vê e que abrem no Hub),
 * a aba ativa (rota /app/:id) e as ações de fechar, que já levam para a aba vizinha.
 */
export function useAppTabs() {
  const user = useAuthStore((s) => s.user)
  const tabIds = useAppTabsStore(selectTabsOf(user?.id))
  const closeTab = useAppTabsStore((s) => s.closeTab)
  const closeAllTabs = useAppTabsStore((s) => s.closeAll)
  const { userApps } = useApps()
  const navigate = useNavigate()
  const activeId = useMatch('/app/:id')?.params.id ?? null

  // Aba de app que saiu da lista ou deixou de ser embutido não aparece (e não monta iframe).
  const tabs = useMemo(() => {
    const byId = new Map(userApps.map((a) => [a.id, a]))
    return tabIds.map((id) => byId.get(id)).filter((a): a is AppItemModel => !!a && !!a.embed)
  }, [tabIds, userApps])

  const close = useCallback(
    (appId: string) => {
      const wasActive = appId === activeId
      const neighbor = closeTab(appId, wasActive)
      if (wasActive) navigate(neighbor ? appTabPath(neighbor) : '/', { replace: true })
    },
    [activeId, closeTab, navigate]
  )

  const closeAll = useCallback(() => {
    closeAllTabs(activeId)
    if (activeId) navigate('/', { replace: true })
  }, [activeId, closeAllTabs, navigate])

  return { tabs, activeId, close, closeAll }
}
