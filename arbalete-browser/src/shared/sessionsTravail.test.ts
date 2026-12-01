import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  LONGUEUR_MAX_NOM_SESSION,
  espaceCible,
  lireContenu,
  nomDeCopie,
  nomSessionValide,
  sansIdentifiants
} from './sessionsTravail.ts'

test('nomSessionValide : nettoie, refuse le vide et le trop long', () => {
  assert.equal(nomSessionValide('  Veille  '), 'Veille')
  assert.equal(nomSessionValide('   '), undefined)
  assert.equal(nomSessionValide(42), undefined)
  assert.equal(nomSessionValide('a'.repeat(LONGUEUR_MAX_NOM_SESSION)), 'a'.repeat(LONGUEUR_MAX_NOM_SESSION))
  assert.equal(nomSessionValide('a'.repeat(LONGUEUR_MAX_NOM_SESSION + 1)), undefined)
})

test('lireContenu : texte illisible ou vide, aucun onglet', () => {
  assert.deepEqual(lireContenu('pas du json'), { onglets: [] })
  assert.deepEqual(lireContenu('null'), { onglets: [] })
  assert.deepEqual(lireContenu('{"onglets":"x"}'), { onglets: [] })
})

test('lireContenu : seules les adresses web restent, la vue partagée suit les indices', () => {
  const texte = JSON.stringify({
    onglets: [
      { url: 'javascript:alert(1)', titre: 'x' },
      { url: 'https://a.test/', titre: 'A', espace: 'Travail', dossier: 'Docs' },
      { url: 'file:///C:/secret', titre: 'F' },
      { url: 'https://b.test/', titre: 'B', epingle: true, dossier: 'Docs' }
    ],
    partage: { g: 1, d: 3, r: 0.4 }
  })
  assert.deepEqual(lireContenu(texte), {
    onglets: [
      { url: 'https://a.test/', titre: 'A', espace: 'Travail', dossier: 'Docs' },
      { url: 'https://b.test/', titre: 'B', epingle: true }
    ],
    partage: { g: 0, d: 1, r: 0.4 }
  })
})

test('lireContenu : vue partagée écartée si un indice est écarté, doublé ou hors ratio', () => {
  const onglets = [
    { url: 'https://a.test/', titre: '' },
    { url: 'https://b.test/', titre: '' }
  ]
  for (const partage of [
    { g: 0, d: 0, r: 0.5 },
    { g: 0, d: 5, r: 0.5 },
    { g: 0, d: 1, r: 0.95 },
    { g: 0, d: 1 }
  ]) {
    assert.equal(lireContenu(JSON.stringify({ onglets, partage })).partage, undefined)
  }
})

test('lireContenu : adresse trop longue écartée sans être coupée, nom de dossier borné ; sansIdentifiants', () => {
  const longue = `https://exemple.test/${'a'.repeat(2100)}`
  const lu = lireContenu(
    JSON.stringify({
      onglets: [
        { url: longue, titre: 'x' },
        { url: 'https://exemple.test/ok', titre: 'ok', dossier: 'd'.repeat(200) }
      ]
    })
  )
  assert.deepEqual(
    lu.onglets.map((o) => o.url),
    ['https://exemple.test/ok']
  )
  assert.equal(lu.onglets[0].dossier?.length, 60)
  const avecIdentifiants = new URL('https://exemple.test/a?b=1')
  avecIdentifiants.username = 'moi'
  avecIdentifiants.password = 'mdp'
  assert.equal(sansIdentifiants(avecIdentifiants.href), 'https://exemple.test/a?b=1')
  assert.equal(sansIdentifiants('https://exemple.test/a?b=1'), 'https://exemple.test/a?b=1')
})

test('espaceCible : le même nom, sinon l’espace affiché', () => {
  const espaces = [
    { id: 1, nom: 'Perso' },
    { id: 2, nom: 'Travail' }
  ]
  assert.equal(espaceCible('Travail', espaces, 1), 2)
  assert.equal(espaceCible('Disparu', espaces, 1), 1)
  assert.equal(espaceCible(undefined, espaces, 2), 2)
  // Deux espaces du même nom : l'affiché passe avant.
  const doubles = [...espaces, { id: 3, nom: 'Travail' }]
  assert.equal(espaceCible('Travail', doubles, 3), 3)
  assert.equal(espaceCible('Travail', doubles, 1), 2)
})

test('nomDeCopie : premier nom libre, casse ignorée, longueur tenue', () => {
  assert.equal(nomDeCopie('Veille', ['Veille']), 'Veille (copie)')
  assert.equal(nomDeCopie('Veille', ['Veille', 'VEILLE (copie)']), 'Veille (copie 2)')
  const long = 'a'.repeat(LONGUEUR_MAX_NOM_SESSION)
  assert.ok(nomDeCopie(long, [long]).length <= LONGUEUR_MAX_NOM_SESSION)
})
