import test from 'node:test'
import assert from 'node:assert/strict'
import { join, resolve } from 'node:path'
import { cheminInterface, estAdresseInterface, servirInterface } from './protocoleInterface.ts'

const racine = resolve('/tmp/out/renderer')

test("seule la page d'accueil de l'interface est l'interface (ARB-138)", () => {
  assert.equal(estAdresseInterface('arbalete://interface/index.html'), true)
  assert.equal(estAdresseInterface('arbalete://interface/index.html?vue=barre'), true)
  for (const autre of [
    'arbalete://interface/assets/a.js',
    'arbalete://autre/index.html',
    'arbalete://interface:81/index.html',
    'file:///C:/out/renderer/index.html',
    'https://interface/index.html',
    'arbalete:index.html',
    'pas une adresse'
  ])
    assert.equal(estAdresseInterface(autre), false, autre)
})

test('cheminInterface reste dans la racine (ARB-138)', () => {
  assert.equal(cheminInterface('arbalete://interface/', racine), join(racine, 'index.html'))
  assert.equal(cheminInterface('arbalete://interface/assets/a.js?x=1', racine), join(racine, 'assets', 'a.js'))
  for (const mauvais of [
    'arbalete://interface/a%2f..%2f..%2fsecret',
    'arbalete://interface/a%5c..%5c..%5cb',
    'arbalete://interface/%zz',
    'arbalete://interface/a%00',
    'arbalete://autre/index.html',
    'https://interface/index.html'
  ])
    assert.equal(cheminInterface(mauvais, racine), null, mauvais)
})

test('servirInterface lit le fichier ou répond 404 (ARB-138)', async () => {
  let gestionnaire: (r: { url: string }) => Promise<Response> | Response = () => new Response()
  const lus: string[] = []
  servirInterface({ handle: (_s, g) => (gestionnaire = g) }, racine, async (url) => (lus.push(url), new Response('ok')))
  assert.equal((await gestionnaire({ url: 'arbalete://interface/index.html' })).status, 200)
  assert.equal(lus.length, 1)
  assert.ok(lus[0].startsWith('file:///'))
  assert.equal((await gestionnaire({ url: 'arbalete://interface/a%2f..%2f..%2fx' })).status, 404)
  assert.equal(lus.length, 1)
})
