import { type ReactNode, useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { ExternalLink, Loader2 } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { selectTabsOf, useAppTabsStore } from '@/stores/app-tabs.store'
import { useApps } from '@/features/dashboard/hooks/useApps'
import { resolveLaunchUrl } from '@/services/app.service'
import { Button } from '@/components/ui/button'
import { MAX_OPEN_APP_TABS } from '@/constants/config'
import { destinoSeguro } from '@/utils/appDestino'

function Message({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">{children}</div>
}

/**
 * Rota /app/:id: abre o app numa aba do Hub (ou só troca para ela, se já estiver aberta).
 * Quem desenha a aba é o AppTabsPanel, no layout; aqui ficam a validação e os avisos.
 * `?destino=/gmud/123` abre o app já nessa tela (links de e-mail e de aviso); só vale caminho do próprio app.
 */
export function EmbeddedAppPage() {
  const { id = '' } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const { userApps, isLoading } = useApps()
  const app = userApps.find((a) => a.id === id)
  const tabs = useAppTabsStore(selectTabsOf(user?.id))
  const closingId = useAppTabsStore((s) => s.closingId)
  const openTab = useAppTabsStore((s) => s.openTab)
  const [error, setError] = useState<string | null>(null)
  const [searchParams] = useSearchParams()
  const destino = destinoSeguro(searchParams.get('destino'))
  const setDestino = useAppTabsStore((s) => s.setDestino)

  const isOpen = tabs.includes(id)
  const full = !isOpen && tabs.length >= MAX_OPEN_APP_TABS
  const canEmbed = !!app?.embed

  // Antes de abrir a aba: o quadro lê o destino quando monta e pede o token já para essa tela.
  useEffect(() => {
    if (user && app && canEmbed && destino) setDestino(app.id, destino)
  }, [user, app, canEmbed, destino, setDestino])

  useEffect(() => {
    if (user && app && canEmbed && !isOpen && !full && closingId !== app.id) openTab(user.id, app.id)
  }, [user, app, canEmbed, isOpen, full, closingId, openTab])

  async function openInNewTab() {
    if (!app || !user) return
    try {
      const url = await resolveLaunchUrl(app, user, destino)
      if (url !== '#') window.open(url, '_blank', 'noopener,noreferrer')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao abrir o aplicativo')
    }
  }

  if (!user || (isOpen && canEmbed) || closingId === id) return null

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-label="Carregando" />
      </div>
    )
  }

  if (!app) {
    return (
      <Message>
        <p className="text-sm font-medium">Aplicativo não encontrado ou sem acesso.</p>
        <Link to="/" className="text-sm text-primary underline underline-offset-2">
          Voltar para os aplicativos
        </Link>
      </Message>
    )
  }

  // App que não aceita abrir dentro do Hub (marcado sem "embutido" no admin): segue em aba do navegador.
  if (!canEmbed) {
    return (
      <Message>
        <p className="text-sm">Este aplicativo abre em uma aba separada.</p>
        <Button size="sm" onClick={openInNewTab}>
          <ExternalLink className="h-4 w-4" />
          Abrir {app.name}
        </Button>
        {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      </Message>
    )
  }

  if (full) {
    return (
      <Message>
        <p className="text-sm font-medium">Você já tem {MAX_OPEN_APP_TABS} aplicativos abertos.</p>
        <p className="text-sm text-muted-foreground">Feche uma das abas acima para abrir “{app.name}”.</p>
      </Message>
    )
  }

  return (
    <div className="flex flex-1 items-center justify-center text-muted-foreground">
      <Loader2 className="h-5 w-5 animate-spin" aria-label="Abrindo aplicativo" />
    </div>
  )
}
