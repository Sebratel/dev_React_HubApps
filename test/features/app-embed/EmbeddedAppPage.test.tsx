/// <reference types="vitest/globals" />
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom'
import { vi, describe, it, expect, beforeEach } from 'vitest'
import { EmbeddedAppPage } from '@/features/app-embed/EmbeddedAppPage'
import { AppTabsBar } from '@/features/app-embed/AppTabsBar'
import { AppTabsPanel } from '@/features/app-embed/AppTabsPanel'
import { useAppTabsStore } from '@/stores/app-tabs.store'
import { MAX_OPEN_APP_TABS } from '@/constants/config'
import type { UserModel, AppItemModel } from '@/types/models'

const mockUser: UserModel = {
  id: 'uid-1',
  email: 'test@sebratel.com.br',
  name: 'Test User',
  photoUrl: null,
  profile: 'employee',
  team: null,
  teamName: null,
  permissions: [],
  isActive: true,
  isAdmin: false,
  createdAt: new Date(),
  updatedAt: new Date(),
  online: false,
  lastLogin: null,
}

function makeApp(overrides: Partial<AppItemModel> = {}): AppItemModel {
  return {
    id: 'datahub',
    name: 'Data Hub',
    icon: '📊',
    lottie: null,
    description: '',
    type: 'internal',
    launchMode: 'url',
    deepLink: null,
    openInExternalBrowser: false,
    passUser: false,
    passToken: true,
    embed: true,
    url: 'https://data-hub.sebratel.net.br',
    route: null,
    allowedProfiles: [],
    allowedUsers: [],
    allowedTeams: [],
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  }
}

const state = vi.hoisted(() => ({
  apps: [] as AppItemModel[],
  isLoading: false,
}))

vi.mock('@/features/dashboard/hooks/useApps', () => ({
  useApps: () => ({ userApps: state.apps, isLoading: state.isLoading }),
}))

vi.mock('@/stores/auth.store', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) => selector({ user: mockUser }),
}))

const resolveLaunchUrl = vi.hoisted(() => vi.fn())
vi.mock('@/services/app.service', () => ({ resolveLaunchUrl }))

/** Igual ao DashboardLayout: barra de abas, rotas e o painel das abas fora das rotas. */
function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AppTabsBar />
      <Routes>
        <Route
          path="/"
          element={
            <div>
              <p>lista de apps</p>
              {state.apps.map((a) => (
                <Link key={a.id} to={`/app/${a.id}`}>abrir {a.name}</Link>
              ))}
            </div>
          }
        />
        <Route path="/app/:id" element={<EmbeddedAppPage />} />
      </Routes>
      <AppTabsPanel />
    </MemoryRouter>
  )
}

const tabsBar = () => screen.queryByRole('navigation', { name: 'Aplicativos abertos' })
const tabLinks = () => Array.from(tabsBar()?.querySelectorAll('a') ?? []).map((a) => a.textContent)
const isVisible = (el: HTMLElement) => !el.closest('.hidden')
/** O iframe do app (o link da aba tem o mesmo title, por isso não dá para usar *ByTitle). */
const frame = (name: string) => document.querySelector<HTMLIFrameElement>(`iframe[title="${name}"]`)
const findFrame = async (name: string) => {
  await waitFor(() => expect(frame(name)).not.toBeNull())
  return frame(name) as HTMLIFrameElement
}

describe('EmbeddedAppPage + abas', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    sessionStorage.clear()
    useAppTabsStore.setState({ ownerId: null, tabs: [], destinos: {}, closingId: null })
    state.apps = [makeApp()]
    state.isLoading = false
    resolveLaunchUrl.mockImplementation(async (app: AppItemModel) => `${app.url}?sso_token=tok-${app.id}`)
  })

  it('renders the app in an iframe with the SSO token, inside a tab', async () => {
    renderAt('/app/datahub')

    const frame = await findFrame('Data Hub')
    expect(frame.tagName).toBe('IFRAME')
    expect(frame.getAttribute('src')).toBe('https://data-hub.sebratel.net.br?sso_token=tok-datahub')
    expect(resolveLaunchUrl).toHaveBeenCalledTimes(1)
    expect(tabLinks()).toEqual(['Data Hub'])
  })

  it('opens the app already on the screen asked by ?destino (e-mail link)', async () => {
    renderAt('/app/datahub?destino=/gmud/1935099')

    await findFrame('Data Hub')
    expect(resolveLaunchUrl).toHaveBeenCalledTimes(1)
    expect(resolveLaunchUrl).toHaveBeenCalledWith(expect.objectContaining({ id: 'datahub' }), mockUser, '/gmud/1935099')
  })

  it('ignores a destino that is not a path of the app itself', async () => {
    renderAt('/app/datahub?destino=//evil.example.com/x')

    await findFrame('Data Hub')
    expect(resolveLaunchUrl).toHaveBeenCalledWith(expect.objectContaining({ id: 'datahub' }), mockUser, null)
  })

  it('opens without destino when the link has none', async () => {
    renderAt('/app/datahub')

    await findFrame('Data Hub')
    expect(resolveLaunchUrl).toHaveBeenCalledWith(expect.objectContaining({ id: 'datahub' }), mockUser, null)
  })

  it('forgets the destino when the tab is closed', async () => {
    renderAt('/app/datahub?destino=/gmud/7')
    await findFrame('Data Hub')
    expect(useAppTabsStore.getState().destinos).toEqual({ datahub: '/gmud/7' })

    fireEvent.click(screen.getByRole('button', { name: 'Fechar Data Hub' }))

    await waitFor(() => expect(useAppTabsStore.getState().destinos).toEqual({}))
  })

  it('asks for a new token when the user reloads', async () => {
    renderAt('/app/datahub')
    await findFrame('Data Hub')
    resolveLaunchUrl.mockResolvedValueOnce('https://data-hub.sebratel.net.br?sso_token=tok-2')

    fireEvent.click(screen.getByRole('button', { name: 'Recarregar aplicativo' }))

    await waitFor(() =>
      expect(frame('Data Hub')!.getAttribute('src')).toBe('https://data-hub.sebratel.net.br?sso_token=tok-2')
    )
    expect(resolveLaunchUrl).toHaveBeenCalledTimes(2)
  })

  it('shows the error when the token cannot be issued', async () => {
    resolveLaunchUrl.mockRejectedValue(new Error('Você não tem permissão para acessar este aplicativo'))
    renderAt('/app/datahub')

    expect(await screen.findByRole('alert')).toHaveTextContent('Você não tem permissão')
    expect(frame('Data Hub')).toBeNull()
  })

  it('says the app was not found when the user has no access to it', () => {
    state.apps = []
    renderAt('/app/datahub')

    expect(screen.getByText('Aplicativo não encontrado ou sem acesso.')).toBeTruthy()
    expect(resolveLaunchUrl).not.toHaveBeenCalled()
    expect(tabsBar()).toBeNull()
  })

  it('does not frame (nor tab) apps that are not marked to embed', () => {
    state.apps = [makeApp({ embed: false })]
    renderAt('/app/datahub')

    expect(screen.getByText('Este aplicativo abre em uma aba separada.')).toBeTruthy()
    expect(frame('Data Hub')).toBeNull()
    expect(resolveLaunchUrl).not.toHaveBeenCalled()
    expect(tabsBar()).toBeNull()
  })

  it('going back keeps the tab alive (hidden) and opening another adds a 2nd tab', async () => {
    state.apps = [makeApp(), makeApp({ id: 'splitters', name: 'Splitters', url: 'https://splitters.sebratel.net.br' })]
    renderAt('/app/datahub')
    const first = await findFrame('Data Hub')

    fireEvent.click(screen.getByRole('button', { name: 'Voltar para os aplicativos' }))
    expect(screen.getByText('lista de apps')).toBeTruthy()
    expect(frame('Data Hub')!).toBe(first)
    expect(isVisible(first)).toBe(false)

    fireEvent.click(screen.getByText('abrir Splitters'))
    const second = await findFrame('Splitters')
    expect(tabLinks()).toEqual(['Data Hub', 'Splitters'])
    expect(isVisible(second)).toBe(true)
    expect(isVisible(first)).toBe(false)

    // Voltar para a 1ª aba: mesmo iframe, sem token novo.
    fireEvent.click(screen.getByRole('link', { name: 'Data Hub' }))
    expect(isVisible(frame('Data Hub')!)).toBe(true)
    expect(frame('Data Hub')!).toBe(first)
    expect(resolveLaunchUrl).toHaveBeenCalledTimes(2)
  })

  it('closing the active tab goes to the neighbor and does not reopen it', async () => {
    state.apps = [makeApp(), makeApp({ id: 'splitters', name: 'Splitters', url: 'https://splitters.sebratel.net.br' })]
    renderAt('/app/datahub')
    await findFrame('Data Hub')
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para os aplicativos' }))
    fireEvent.click(screen.getByText('abrir Splitters'))
    await findFrame('Splitters')

    fireEvent.click(screen.getByRole('button', { name: 'Fechar Splitters' }))

    await waitFor(() => expect(tabLinks()).toEqual(['Data Hub']))
    expect(frame('Splitters')).toBeNull()
    expect(isVisible(frame('Data Hub')!)).toBe(true)

    fireEvent.click(screen.getByRole('button', { name: 'Fechar Data Hub' }))
    await waitFor(() => expect(screen.getByText('lista de apps')).toBeTruthy())
    expect(tabsBar()).toBeNull()
    expect(frame('Data Hub')).toBeNull()
  })

  it('restored tabs only ask for a token when shown', async () => {
    state.apps = [makeApp(), makeApp({ id: 'splitters', name: 'Splitters', url: 'https://splitters.sebratel.net.br' })]
    act(() => useAppTabsStore.setState({ ownerId: 'uid-1', tabs: ['datahub', 'splitters'] }))
    renderAt('/app/datahub')

    await findFrame('Data Hub')
    expect(tabLinks()).toEqual(['Data Hub', 'Splitters'])
    expect(frame('Splitters')).toBeNull()
    expect(resolveLaunchUrl).toHaveBeenCalledTimes(1)
  })

  it('ignores tabs saved by another account in the same browser', () => {
    act(() => useAppTabsStore.setState({ ownerId: 'outra-conta', tabs: ['datahub'] }))
    renderAt('/')

    expect(tabsBar()).toBeNull()
  })

  it('refuses a new tab over the limit', () => {
    const many = Array.from({ length: MAX_OPEN_APP_TABS }, (_, i) => `app-${i}`)
    state.apps = [...many.map((id) => makeApp({ id, name: id })), makeApp({ id: 'extra', name: 'Extra' })]
    act(() => useAppTabsStore.setState({ ownerId: 'uid-1', tabs: many }))
    renderAt('/app/extra')

    expect(screen.getByText(`Você já tem ${MAX_OPEN_APP_TABS} aplicativos abertos.`)).toBeTruthy()
    expect(useAppTabsStore.getState().tabs).toEqual(many)
  })
})
