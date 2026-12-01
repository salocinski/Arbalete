import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  correspond,
  espaceDeDestination,
  espaceRoute,
  LONGUEUR_MAX_MOTIF,
  motifValide,
  type RegleRoutage
} from './routage.ts'

test('motifValide : normalise et refuse ce qui n’est pas un domaine, un joker de tête ou un chemin', () => {
  assert.equal(motifValide('  Exemple.COM '), 'exemple.com')
  assert.equal(motifValide('https://exemple.com/Docs'), 'exemple.com/docs')
  assert.equal(motifValide('*.exemple.com'), '*.exemple.com')
  assert.equal(motifValide('localhost'), 'localhost')
  assert.equal(motifValide('exemple.com/'), 'exemple.com')
  assert.equal(motifValide('exemple.com/docs//'), 'exemple.com/docs')
  for (const mauvais of [
    '',
    '   ',
    42,
    'ftp://exemple.com',
    'exemple .com',
    'exem*ple.com',
    '**.exemple.com',
    'exemple.com/a b',
    'exemple.com/a?b=1',
    'exemple.com:8080',
    'com',
    '*.com',
    '-.com',
    'exemple-.com',
    'é.fr',
    `${'a'.repeat(LONGUEUR_MAX_MOTIF)}.com`
  ])
    assert.equal(motifValide(mauvais), undefined, String(mauvais))
})

test('correspond : domaine et sous-domaines, joker, chemin, web seulement', () => {
  assert.ok(correspond('exemple.com', 'https://exemple.com/'))
  assert.ok(correspond('exemple.com', 'https://www.exemple.com/a'))
  assert.ok(!correspond('exemple.com', 'https://monexemple.com/'))
  assert.ok(!correspond('exemple.com', 'https://exemple.com.evil.test/'))
  assert.ok(correspond('*.exemple.com', 'https://www.exemple.com/'))
  assert.ok(!correspond('*.exemple.com', 'https://exemple.com/'))
  assert.ok(correspond('exemple.com/docs', 'https://exemple.com/docs'))
  assert.ok(correspond('exemple.com/docs', 'https://exemple.com/docs/a?x=1'))
  assert.ok(!correspond('exemple.com/docs', 'https://exemple.com/docsplus'))
  assert.ok(correspond('exemple.com/docs/', 'https://exemple.com/docs'))
  assert.ok(correspond('exemple.com/docs', 'https://exemple.com/Docs/A'))
  assert.ok(correspond('exemple.com', 'https://exemple.com./x'))
  assert.ok(!correspond('exemple.com', 'file:///C:/exemple.com'))
  assert.ok(!correspond('exemple.com', 'javascript:exemple.com'))
  assert.ok(!correspond('exemple.com', 'pas une adresse'))
  assert.ok(!correspond('motif invalide', 'https://exemple.com/'))
})

test('espaceRoute : la première règle active qui correspond l’emporte', () => {
  const regles: RegleRoutage[] = [
    { id: 1, motif: 'exemple.com/perso', espace: 3, actif: false },
    { id: 2, motif: 'exemple.com/docs', espace: 2, actif: true },
    { id: 3, motif: 'exemple.com', espace: 1, actif: true }
  ]
  assert.equal(espaceRoute(regles, 'https://exemple.com/docs/a'), 2)
  assert.equal(espaceRoute(regles, 'https://exemple.com/perso'), 1) // la règle 1 est désactivée
  assert.equal(espaceRoute(regles, 'https://autre.test/'), null)
  assert.equal(espaceRoute([], 'https://exemple.com/'), null)
})

test('espaceDeDestination : repli sur l’espace affiché, jamais hors d’un espace privé', () => {
  const regles: RegleRoutage[] = [{ id: 1, motif: 'exemple.com', espace: 2, actif: true }]
  const lien = 'https://exemple.com/'
  assert.equal(espaceDeDestination(regles, lien, 1, [1, 2], false), 2)
  assert.equal(espaceDeDestination(regles, lien, 2, [1, 2], false), null) // déjà affiché
  assert.equal(espaceDeDestination(regles, lien, 1, [1], false), null) // espace supprimé
  assert.equal(espaceDeDestination(regles, lien, -1, [1, 2], true), null) // espace privé affiché
  assert.equal(espaceDeDestination(regles, 'https://autre.test/', 1, [1, 2], false), null)
  assert.equal(espaceDeDestination([], lien, 1, [1, 2], false), null)
})
