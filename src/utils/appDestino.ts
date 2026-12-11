// Destino dentro de um app embutido (link direto, ex.: o e-mail de aprovação de GMUD).
// Puro e testado em test/utils/appDestino.test.ts.

const MAX_DESTINO = 500

/**
 * Aceita só um caminho do próprio app: começa com uma única "/", sem endereço completo, sem "\" e
 * sem caracteres de controle. Qualquer outra coisa vira null (a abertura segue sem destino), para o
 * parâmetro não servir de redirecionamento para outro site.
 */
export function destinoSeguro(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') return null
  const destino = raw.trim()
  if (destino === '' || destino.length > MAX_DESTINO) return null
  if (!destino.startsWith('/') || destino.startsWith('//')) return null
  if (destino.includes('\\')) return null
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(destino)) return null
  // Barras seguidas depois do início também enganam alguns navegadores ("/.//host").
  if (destino.includes('/../') || destino.endsWith('/..')) return null
  return destino
}

/**
 * Junta o destino ao endereço cadastrado do app, mantendo o caminho e a consulta que o app já tenha.
 * `appUrl` sem destino volta igual.
 */
export function withDestino(appUrl: string, destino: string | null | undefined): string {
  const seguro = destinoSeguro(destino)
  if (!seguro || !appUrl) return appUrl
  let base: URL
  try {
    base = new URL(appUrl)
  } catch {
    return appUrl
  }
  const alvo = new URL(seguro, 'http://destino.invalido')
  const prefixo = base.pathname.replace(/\/+$/, '')
  base.pathname = `${prefixo}${alvo.pathname}`
  alvo.searchParams.forEach((value, key) => base.searchParams.append(key, value))
  base.hash = alvo.hash
  return base.toString()
}
