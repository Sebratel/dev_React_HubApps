import { useEffect } from 'react'
import { useAppTabsStore } from '@/stores/app-tabs.store'
import { EmbeddedAppFrame } from './EmbeddedAppFrame'
import { useAppTabs } from './useAppTabs'

/**
 * Todas as abas abertas ficam montadas fora das rotas; só a da rota /app/:id atual aparece.
 * Fora de /app/:id nenhuma aparece, mas continuam vivas para a volta.
 */
export function AppTabsPanel() {
  const { tabs, activeId } = useAppTabs()
  const clearClosing = useAppTabsStore((s) => s.clearClosing)

  // A rota saiu da aba recém-fechada: ela já pode ser reaberta.
  useEffect(() => { clearClosing() }, [activeId, clearClosing])

  return (
    <>
      {tabs.map((app) => (
        <EmbeddedAppFrame key={app.id} app={app} active={app.id === activeId} />
      ))}
    </>
  )
}
