import { ok } from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

// Contrastes des deux thèmes (ARB-128, DESIGN.md « Contrastes ») : ratios WCAG 2.1 calculés sur les quatre fonds de chaque
// thème. 4,5:1 pour le texte (AA), 3:1 pour un repère non textuel (anneau de focus).

const tokens = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8')

function palette(selecteur: string): Map<string, string> {
  const debut = tokens.indexOf(selecteur + ' {')
  ok(debut >= 0, `bloc ${selecteur} introuvable`)
  const corps = tokens.slice(debut, tokens.indexOf('}', debut))
  return new Map([...corps.matchAll(/(--[\w-]+):\s*(#[0-9A-Fa-f]{6});/g)].map((m) => [m[1], m[2]]))
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
const contraste = (a: string, b: string) => {
  const [clair, sombre] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (clair + 0.05) / (sombre + 0.05)
}

const FONDS = ['--color-background', '--color-sidebar', '--color-surface', '--color-surface-hover']
const TEXTES = [
  '--color-text-primary',
  '--color-text-secondary',
  '--color-accent',
  '--color-success',
  '--color-warning',
  '--color-error'
]

for (const [theme, selecteur] of [
  ['sombre', ":root[data-theme='dark']"],
  ['clair', ":root[data-theme='light']"]
] as const) {
  const c = palette(selecteur)
  const valeur = (nom: string) => {
    const v = c.get(nom)
    ok(v, `${nom} manque (${theme})`)
    return v
  }
  test(`thème ${theme} : le texte atteint 4,5:1 sur les quatre fonds`, () => {
    for (const fond of FONDS)
      for (const texte of TEXTES) {
        const ratio = contraste(valeur(texte), valeur(fond))
        ok(ratio >= 4.5, `${texte} sur ${fond} : ${ratio.toFixed(2)}:1 (${theme})`)
      }
  })
  test(`thème ${theme} : l'anneau de focus atteint 3:1 et le texte sur Amber 4,5:1`, () => {
    ok(
      /--color-focus:\s*var\(--color-accent\);/.test(tokens.slice(tokens.indexOf(selecteur + ' {'))),
      "--color-focus n'est plus l'alias de --color-accent (" + theme + ')'
    )
    const focus = valeur('--color-accent')
    for (const fond of FONDS) ok(contraste(focus, valeur(fond)) >= 3, `focus sur ${fond} (${theme})`)
    for (const accent of ['--color-accent', '--color-accent-hover', '--color-accent-active'])
      ok(contraste(valeur('--color-on-accent'), valeur(accent)) >= 4.5, `texte sur ${accent} (${theme})`)
  })
}
