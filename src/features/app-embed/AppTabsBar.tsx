import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { MAX_OPEN_APP_TABS } from '@/constants/config'
import { appTabPath, useAppTabs } from './useAppTabs'

/**
 * Abas dos apps embutidos abertos, no topo da área de conteúdo. Some quando não há nenhuma.
 * Clique troca de aba sem recarregar; o X (ou o botão do meio do mouse) fecha.
 */
export function AppTabsBar() {
  const { tabs, activeId, close, closeAll } = useAppTabs()
  if (!tabs.length) return null

  return (
    <nav
      aria-label="Aplicativos abertos"
      className="flex h-9 shrink-0 items-end gap-0.5 overflow-x-auto border-b border-border bg-card px-2 [scrollbar-width:none]"
    >
      {tabs.map((app) => {
        const selected = app.id === activeId
        return (
          <div
            key={app.id}
            onAuxClick={(e) => {
              if (e.button !== 1) return
              e.preventDefault() // botão do meio fecha a aba em vez de abrir o link no navegador
              close(app.id)
            }}
            className={cn(
              'group flex h-8 max-w-[220px] shrink-0 items-center rounded-t-md border border-b-0',
              selected ? 'border-border border-t-2 border-t-primary bg-background' : 'border-transparent hover:bg-accent'
            )}
          >
            <Link
              to={appTabPath(app.id)}
              title={app.name}
              aria-current={selected ? 'page' : undefined}
              className={cn(
                'flex h-full min-w-0 items-center pl-3 pr-1 text-[13px]',
                selected ? 'font-semibold text-foreground' : 'text-muted-foreground'
              )}
            >
              <span className="truncate">{app.name}</span>
            </Link>
            <button
              type="button"
              onClick={() => close(app.id)}
              aria-label={`Fechar ${app.name}`}
              title="Fechar aba"
              className="mr-1 inline-flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
        )
      })}
      <div className="ml-auto flex h-8 shrink-0 items-center gap-3 pl-3">
        <span className="text-xs text-muted-foreground" title={`Até ${MAX_OPEN_APP_TABS} aplicativos abertos ao mesmo tempo`}>
          {tabs.length}/{MAX_OPEN_APP_TABS}
        </span>
        {tabs.length > 1 && (
          <button type="button" onClick={closeAll} className="text-xs font-semibold text-muted-foreground hover:text-primary">
            Fechar todas
          </button>
        )}
      </div>
    </nav>
  )
}
