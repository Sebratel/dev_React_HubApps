import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Maximize2, RotateCw } from 'lucide-react'
import { useAuthStore } from '@/stores/auth.store'
import { useAppTabsStore } from '@/stores/app-tabs.store'
import { resolveLaunchUrl } from '@/services/app.service'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import type { AppItemModel } from '@/types/models'

/**
 * Uma aba de app embutido: barra + iframe. Fica montada (escondida) enquanto a aba existir, então
 * trocar de aba não recarrega o app nem pede token de novo. O token SSO (5 min, uso único) é pedido
 * só quando a aba aparece pela primeira vez — abas restauradas depois de um F5 esperam o clique —
 * e de novo a cada "Recarregar".
 * O app embutido precisa aceitar o Hub em `Content-Security-Policy: frame-ancestors`.
 */
export function EmbeddedAppFrame({ app, active }: { app: AppItemModel; active: boolean }) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const destino = useAppTabsStore((s) => s.destinos[app.id] ?? null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [visited, setVisited] = useState(active)
  const [src, setSrc] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [frameLoaded, setFrameLoaded] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  // Primeira vez que a aba aparece: a partir daqui ela monta e fica montada.
  if (active && !visited) setVisited(true)

  const appId = app.id
  useEffect(() => {
    if (!visited || !user) return
    if (!app.url) {
      setError('Este aplicativo não tem endereço cadastrado.')
      return
    }
    let cancelled = false
    setSrc(null)
    setError(null)
    setFrameLoaded(false)
    resolveLaunchUrl(app, user, destino)
      .then((url) => { if (!cancelled) setSrc(url) })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Erro ao obter acesso ao aplicativo')
      })
    return () => { cancelled = true }
    // Só renova o token quando muda o app, o destino (link novo para outra tela) ou a pessoa pede
    // recarga — refetch da lista não recarrega o iframe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId, visited, reloadKey, destino])

  function goFullscreen() {
    containerRef.current?.requestFullscreen?.().catch(() => { /* navegador recusou */ })
  }

  if (!visited) return null

  return (
    <div className={cn('min-h-0 flex-1 flex-col', active ? 'flex' : 'hidden')}>
      <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border bg-card px-2 sm:px-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          aria-label="Voltar para os aplicativos"
          title="Volta à lista; esta aba continua aberta"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Voltar</span>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-sm font-semibold">{app.name}</h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setReloadKey((k) => k + 1)}
          aria-label="Recarregar aplicativo"
          title="Recarregar"
        >
          <RotateCw className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="sm" onClick={goFullscreen} aria-label="Tela cheia" title="Tela cheia">
          <Maximize2 className="h-4 w-4" />
        </Button>
      </div>

      <div ref={containerRef} className="relative flex flex-1 min-h-0 bg-background">
        {error ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <p className="text-sm font-medium" role="alert">Não foi possível abrir “{app.name}”: {error}</p>
            <Button size="sm" variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
              <RotateCw className="h-4 w-4" />
              Tentar de novo
            </Button>
          </div>
        ) : (
          <>
            {(!src || !frameLoaded) && (
              <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin" aria-label="Abrindo aplicativo" />
              </div>
            )}
            {src && (
              <iframe
                key={src}
                src={src}
                title={app.name}
                className="h-full w-full flex-1 border-0"
                allow="clipboard-read; clipboard-write; fullscreen"
                referrerPolicy="strict-origin-when-cross-origin"
                onLoad={() => setFrameLoaded(true)}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}
