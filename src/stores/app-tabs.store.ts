// Apps embutidos abertos em abas dentro do Hub.
// Persiste só IDs de app (como o apps.store, ADR-0001-D3), na sessão do navegador:
// F5 mantém as abas; uma aba nova do navegador começa vazia. O dono (uid) separa pessoas
// que usem o mesmo navegador, e o logout limpa tudo.

import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { addTab, removeTab } from '@/utils/appTabs'

interface AppTabsState {
  ownerId: string | null
  tabs: string[]
  /**
   * Aba ativa que acabou de ser fechada. Até a rota sair de /app/:id, a página não pode
   * reabri-la (a navegação do router chega depois da mudança na lista). Não persiste.
   */
  closingId: string | null
  /**
   * Tela de dentro do app pedida por link direto (/app/:id?destino=/gmud/123), por app. Não persiste:
   * depois de um F5 a própria URL traz o destino de novo. Só o caminho já validado entra aqui.
   */
  destinos: Record<string, string>
}

interface AppTabsActions {
  /** Abre (ou mantém) a aba. Devolve true se a aba foi criada agora. */
  openTab: (ownerId: string, appId: string) => boolean
  /** Fecha a aba e devolve a vizinha (para onde ir, se era a ativa). */
  closeTab: (appId: string, wasActive: boolean) => string | null
  closeAll: (activeId: string | null) => void
  clearClosing: () => void
  setDestino: (appId: string, destino: string) => void
  clearUserData: () => void
}

const EMPTY: string[] = []

/** Abas da pessoa logada; de outro dono (mesmo navegador, outra conta) não vale nenhuma. */
export const selectTabsOf = (ownerId: string | undefined) => (s: AppTabsState) => (ownerId && s.ownerId === ownerId ? s.tabs : EMPTY)

export const useAppTabsStore = create<AppTabsState & AppTabsActions>()(
  persist(
    (set, get) => ({
      ownerId: null,
      tabs: [],
      closingId: null,
      destinos: {},

      openTab: (ownerId, appId) => {
        const { ownerId: current, tabs, closingId } = get()
        if (closingId === appId) return false
        const base = current === ownerId ? tabs : []
        const next = addTab(base, appId)
        set({ ownerId, tabs: next })
        return next !== base
      },

      closeTab: (appId, wasActive) => {
        const { tabs, neighbor } = removeTab(get().tabs, appId)
        const destinos = { ...get().destinos }
        delete destinos[appId]
        set({ tabs, destinos, closingId: wasActive ? appId : get().closingId })
        return neighbor
      },

      closeAll: (activeId) => set({ tabs: [], destinos: {}, closingId: activeId }),

      clearClosing: () => {
        if (get().closingId !== null) set({ closingId: null })
      },

      setDestino: (appId, destino) => {
        if (get().destinos[appId] !== destino) set({ destinos: { ...get().destinos, [appId]: destino } })
      },

      clearUserData: () => set({ ownerId: null, tabs: [], destinos: {}, closingId: null }),
    }),
    {
      name: 'hub:app-tabs',
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ ownerId: s.ownerId, tabs: s.tabs }),
    }
  )
)
