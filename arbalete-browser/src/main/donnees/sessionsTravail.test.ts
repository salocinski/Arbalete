import { deepStrictEqual, strictEqual, throws } from 'node:assert/strict'
import { test } from 'node:test'
import { SESSIONS_MAX, type ContenuSession } from '../../shared/sessionsTravail.ts'
import { ouvrirBase } from './base.ts'
import {
  creerSession,
  dupliquerSession,
  listerSessions,
  lireSessionTravail,
  renommerSession,
  supprimerSession
} from './sessionsTravail.ts'

// Tests unitaires des sessions de travail nommées (ARB-154).
const contenu: ContenuSession = {
  onglets: [
    { url: 'https://a.test/', titre: 'A', espace: 'Travail', dossier: 'Docs' },
    { url: 'https://b.test/', titre: 'B', epingle: true }
  ],
  partage: { g: 0, d: 1, r: 0.6 }
}

test('une session enregistrée se relit à l’identique, avec son nombre d’onglets', () => {
  const db = ouvrirBase(':memory:')
  const id = creerSession(db, '  Veille ', contenu, 1000)
  deepStrictEqual(listerSessions(db), [{ id, nom: 'Veille', creee: 1000, onglets: 2 }])
  deepStrictEqual(lireSessionTravail(db, id), contenu)
  strictEqual(lireSessionTravail(db, 99), null)
})

test('un nom pris (casse ignorée) ou invalide est refusé, rien n’est écrasé', () => {
  const db = ouvrirBase(':memory:')
  const id = creerSession(db, 'Veille', contenu)
  throws(() => creerSession(db, 'veille', { onglets: [] }), /déjà ce nom/)
  throws(() => creerSession(db, '   ', contenu), /invalide/)
  const autre = creerSession(db, 'Autre', { onglets: [] })
  throws(() => renommerSession(db, autre, 'VEILLE'), /déjà ce nom/)
  deepStrictEqual(lireSessionTravail(db, id), contenu)
  strictEqual(renommerSession(db, id, 'Veille'), true)
  strictEqual(renommerSession(db, 99, 'X'), false)
})

test('dupliquer garde le contenu sous un nom libre ; supprimer n’en touche qu’une', () => {
  const db = ouvrirBase(':memory:')
  const id = creerSession(db, 'Veille', contenu)
  const copie = dupliquerSession(db, id)!
  const copie2 = dupliquerSession(db, id)!
  deepStrictEqual(
    listerSessions(db)
      .map((s) => s.nom)
      .sort(),
    ['Veille', 'Veille (copie 2)', 'Veille (copie)']
  )
  deepStrictEqual(lireSessionTravail(db, copie), contenu)
  strictEqual(dupliquerSession(db, 99), null)
  strictEqual(supprimerSession(db, copie2), true)
  strictEqual(supprimerSession(db, copie2), false)
  strictEqual(listerSessions(db).length, 2)
})

test('le nombre de sessions est plafonné', () => {
  const db = ouvrirBase(':memory:')
  for (let i = 0; i < SESSIONS_MAX; i++) creerSession(db, `S${i}`, { onglets: [] })
  throws(() => creerSession(db, 'Une de trop', { onglets: [] }), /au plus/)
  throws(() => dupliquerSession(db, listerSessions(db)[0].id), /au plus/)
})
