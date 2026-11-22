import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

describe('approved font configuration', () => {
  it('loads Source Sans Pro from Google Fonts and uses it first in the root stack', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8')
    const css = readFileSync(resolve(process.cwd(), 'src/assets/main.css'), 'utf8')

    expect(html).toContain('family=Source+Sans+Pro:')
    expect(css).toMatch(/:root\s*{[^}]*font-family:\s*'Source Sans Pro',\s*sans-serif;/s)
  })
})
