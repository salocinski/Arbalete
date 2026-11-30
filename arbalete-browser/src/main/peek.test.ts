import { test } from 'node:test'
import assert from 'node:assert/strict'
import { actionPeekValide, HAUTEUR_BARRE_PEEK, placerPeek } from './peek.ts'

const zone = { x: 8, y: 48, width: 1000, height: 600 }

test('le panneau est centré, la barre au-dessus de la page sans trou', () => {
  const { barre, page } = placerPeek(zone)
  assert.deepEqual(barre, { x: 108, y: 78, width: 800, height: HAUTEUR_BARRE_PEEK })
  assert.equal(page.x, barre.x)
  assert.equal(page.width, barre.width)
  assert.equal(page.y, barre.y + barre.height)
  assert.equal(page.y + page.height, 78 + 540)
})

test('une zone trop petite est prise en entier, sans hauteur négative', () => {
  const minuscule = { x: 0, y: 0, width: 100, height: 20 }
  const { barre, page } = placerPeek(minuscule)
  assert.equal(barre.width, 100)
  assert.equal(barre.height, 20)
  assert.equal(page.height, 0)
  const etroite = placerPeek({ x: 0, y: 0, width: 200, height: 600 })
  assert.equal(etroite.barre.width, 200)
  assert.equal(etroite.page.height, 600 - HAUTEUR_BARRE_PEEK)
})

test('les actions sont une liste fermée', () => {
  for (const action of ['fermer', 'onglet', 'partage']) assert.equal(actionPeekValide(action), true)
  for (const action of ['', 'Fermer', 'inspecter', 'toString', 1, null, undefined, {}])
    assert.equal(actionPeekValide(action), false)
})
