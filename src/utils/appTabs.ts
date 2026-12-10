// Regras das abas de apps embutidos (puras; testadas em test/utils/appTabs.test.ts).

import { MAX_OPEN_APP_TABS } from '@/constants/config'

/** Acrescenta no fim. Já aberta ou sem espaço: devolve a mesma lista. */
export function addTab(tabs: string[], appId: string, max = MAX_OPEN_APP_TABS): string[] {
  if (tabs.includes(appId) || tabs.length >= max) return tabs
  return [...tabs, appId]
}

/** Tira a aba e diz para onde ir se ela era a ativa: a vizinha da direita, senão a da esquerda, senão nenhuma. */
export function removeTab(tabs: string[], appId: string): { tabs: string[]; neighbor: string | null } {
  const index = tabs.indexOf(appId)
  if (index < 0) return { tabs, neighbor: null }
  const rest = tabs.filter((id) => id !== appId)
  return { tabs: rest, neighbor: rest[index] ?? rest[index - 1] ?? null }
}
