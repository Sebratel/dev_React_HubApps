import { describe, expect, it } from 'vitest'
import { addTab, removeTab } from '@/utils/appTabs'

describe('appTabs', () => {
  it('opens at the end, never twice, and respects the limit', () => {
    expect(addTab([], 'a')).toEqual(['a'])
    expect(addTab(['a'], 'b')).toEqual(['a', 'b'])
    const tabs = ['a', 'b']
    expect(addTab(tabs, 'a')).toBe(tabs)
    expect(addTab(tabs, 'c', 2)).toBe(tabs)
  })

  it('closing goes to the right neighbor, else the left one, else none', () => {
    expect(removeTab(['a', 'b', 'c'], 'b')).toEqual({ tabs: ['a', 'c'], neighbor: 'c' })
    expect(removeTab(['a', 'b', 'c'], 'c')).toEqual({ tabs: ['a', 'b'], neighbor: 'b' })
    expect(removeTab(['a'], 'a')).toEqual({ tabs: [], neighbor: null })
    const tabs = ['a']
    expect(removeTab(tabs, 'x')).toEqual({ tabs, neighbor: null })
  })
})
