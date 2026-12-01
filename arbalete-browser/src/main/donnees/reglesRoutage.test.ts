import { deepStrictEqual, strictEqual, throws } from 'node:assert/strict'
import { test } from 'node:test'
import { REGLES_MAX } from '../../shared/routage.ts'
import { ouvrirBase } from './base.ts'
import { creerEspace, supprimerEspace } from './espaces.ts'
import { activerRegle, ajouterRegle, deplacerRegle, lireRegles, supprimerRegle } from './reglesRoutage.ts'

// Tests unitaires des règles de routage des liens (ARB-149).
function base() {
  const db = ouvrirBase(':memory:')
  const a = creerEspace(db, { nom: 'Travail', couleur: 'personal', icone: 'T' })
  const b = creerEspace(db, { nom: 'Loisirs', couleur: 'personal', icone: 'L' })
  return { db, a, b }
}

test('une règle ajoutée se relit, en dernière position, active et normalisée', () => {
  const { db, a, b } = base()
  const un = ajouterRegle(db, '  Exemple.com ', a)
  const deux = ajouterRegle(db, '*.autre.test', b)
  deepStrictEqual(lireRegles(db), [
    { id: un, motif: 'exemple.com', espace: a, actif: true },
    { id: deux, motif: '*.autre.test', espace: b, actif: true }
  ])
})

test('motif invalide, déjà pris (casse ignorée), espace inconnu ou trop de règles : refusé', () => {
  const { db, a } = base()
  ajouterRegle(db, 'exemple.com', a)
  throws(() => ajouterRegle(db, 'exem ple', a), /Motif invalide/)
  throws(() => ajouterRegle(db, 'EXEMPLE.com', a), /déjà ce motif/)
  throws(() => ajouterRegle(db, 'autre.test', 999), /Espace inconnu/)
  throws(() => ajouterRegle(db, 'autre.test', 1.5), /invalide/)
  for (let i = 1; i < REGLES_MAX; i++) ajouterRegle(db, `site${i}.test`, a)
  throws(() => ajouterRegle(db, 'de-trop.test', a), /règles au plus/)
})

test('désactiver, déplacer et supprimer ; un identifiant inconnu ne fait rien', () => {
  const { db, a } = base()
  const un = ajouterRegle(db, 'un.test', a)
  const deux = ajouterRegle(db, 'deux.test', a)
  const trois = ajouterRegle(db, 'trois.test', a)
  strictEqual(activerRegle(db, deux, false), true)
  strictEqual(lireRegles(db)[1].actif, false)
  strictEqual(activerRegle(db, 999, true), false)
  strictEqual(deplacerRegle(db, trois, -1), true)
  deepStrictEqual(
    lireRegles(db).map((r) => r.id),
    [un, trois, deux]
  )
  strictEqual(deplacerRegle(db, un, -1), false) // déjà en tête
  strictEqual(deplacerRegle(db, deux, 1), false) // déjà en queue
  strictEqual(deplacerRegle(db, 999, 1), false)
  strictEqual(supprimerRegle(db, trois), true)
  strictEqual(supprimerRegle(db, trois), false)
  strictEqual(deplacerRegle(db, deux, -1), true) // positions avec un trou après suppression
  deepStrictEqual(
    lireRegles(db).map((r) => r.id),
    [deux, un]
  )
})

test('supprimer un espace supprime ses règles', () => {
  const { db, a, b } = base()
  ajouterRegle(db, 'un.test', a)
  const gardee = ajouterRegle(db, 'deux.test', b)
  supprimerEspace(db, a)
  deepStrictEqual(
    lireRegles(db).map((r) => r.id),
    [gardee]
  )
})
