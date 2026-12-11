import { describe, expect, it } from 'vitest'
import { destinoSeguro, withDestino } from '@/utils/appDestino'

describe('destinoSeguro', () => {
  it('aceita só caminho do próprio app', () => {
    expect(destinoSeguro('/gmud/1935099')).toBe('/gmud/1935099')
    expect(destinoSeguro('  /gmud/12?aba=aprovacao  ')).toBe('/gmud/12?aba=aprovacao')
    expect(destinoSeguro('/')).toBe('/')
  })

  it('recusa endereço completo, "//", barra invertida, controle e subida de pasta', () => {
    for (const ruim of [
      'https://evil.example.com', 'http://x', '//evil.example.com', '/\\evil.example.com', 'gmud/1',
      '', '   ', '/gmud/\n1', '/a/../b', '/a/..', 'javascript:alert(1)',
    ]) {
      expect(destinoSeguro(ruim), ruim).toBeNull()
    }
    expect(destinoSeguro(null)).toBeNull()
    expect(destinoSeguro(undefined)).toBeNull()
    expect(destinoSeguro(`/${'a'.repeat(600)}`)).toBeNull()
  })
})

describe('withDestino', () => {
  it('junta o destino ao endereço do app', () => {
    expect(withDestino('https://splitters.exemplo.com', '/gmud/10')).toBe('https://splitters.exemplo.com/gmud/10')
    expect(withDestino('https://splitters.exemplo.com/', '/gmud/10')).toBe('https://splitters.exemplo.com/gmud/10')
  })

  it('mantém o caminho e a consulta que o app já tem e traz a consulta do destino', () => {
    expect(withDestino('https://h.exemplo.com/app/?x=1', '/gmud/10?aba=a')).toBe('https://h.exemplo.com/app/gmud/10?x=1&aba=a')
  })

  it('sem destino válido devolve o endereço como está', () => {
    expect(withDestino('https://h.exemplo.com', null)).toBe('https://h.exemplo.com')
    expect(withDestino('https://h.exemplo.com', '//evil.example.com')).toBe('https://h.exemplo.com')
    expect(withDestino('não é url', '/gmud/1')).toBe('não é url')
    expect(withDestino('', '/gmud/1')).toBe('')
  })
})
