import { deepStrictEqual, ok, strictEqual, throws } from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import {
  CAPTURES_CIBLE_MAX,
  CIBLES_MAX,
  ELEMENTS_CIBLE_MAX,
  LONGUEUR_MAX_NOTE,
  OCTETS_CAPTURE_MAX
} from '../../shared/cibles.ts'
import {
  adresseElement,
  ajouterElement,
  creerCible,
  ecrireExportCible,
  exporterCible,
  listerCibles,
  listerElements,
  modifierNote,
  renommerCible,
  retirerElement,
  supprimerCible
} from './cibles.ts'
import { ouvrirBase } from './base.ts'

// Tests unitaires des cibles (ARB-158).
const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9])

test('une cible créée se liste avec son nombre d’éléments, la plus récente d’abord', () => {
  const db = ouvrirBase(':memory:')
  const a = creerCible(db, '  Voyage ', 1000)
  const b = creerCible(db, 'Veille', 2000)
  ajouterElement(db, a, { type: 'note', titre: '', texte: 'réserver' }, 1)
  deepStrictEqual(listerCibles(db), [
    { id: b, nom: 'Veille', creee: 2000, elements: 0 },
    { id: a, nom: 'Voyage', creee: 1000, elements: 1 }
  ])
})

test('un nom pris (casse ignorée), vide ou trop long est refusé, renommer ne touche que la cible visée', () => {
  const db = ouvrirBase(':memory:')
  const a = creerCible(db, 'Voyage')
  const b = creerCible(db, 'Veille')
  throws(() => creerCible(db, 'voyage'), /déjà/)
  throws(() => creerCible(db, '  '), /invalide/)
  throws(() => creerCible(db, 'x'.repeat(61)), /invalide/)
  throws(() => renommerCible(db, b, 'VOYAGE'), /déjà/)
  strictEqual(renommerCible(db, a, 'Voyage'), true) // son propre nom reste permis
  strictEqual(renommerCible(db, 99, 'Autre'), false)
  strictEqual(renommerCible(db, b, 'Lectures'), true)
  deepStrictEqual(
    listerCibles(db)
      .map((c) => c.nom)
      .sort(),
    ['Lectures', 'Voyage']
  )
  throws(() => renommerCible(db, 1.5, 'x'), /Identifiant/)
})

test('un nom ne diffère pas par la casse des lettres accentuées', () => {
  const db = ouvrirBase(':memory:')
  const a = creerCible(db, 'Été')
  throws(() => creerCible(db, 'été'), /déjà/)
  const b = creerCible(db, 'Hiver')
  throws(() => renommerCible(db, b, 'ÉTÉ'), /déjà/)
  strictEqual(renommerCible(db, a, 'été'), true)
})

test(`${CIBLES_MAX} cibles au plus`, () => {
  const db = ouvrirBase(':memory:')
  for (let i = 0; i < CIBLES_MAX; i++) creerCible(db, `c${i}`)
  throws(() => creerCible(db, 'de trop'), /au plus/)
})

test('lien, note et capture se relisent dans l’ordre d’ajout, la capture en data: JPEG', () => {
  const db = ouvrirBase(':memory:')
  const c = creerCible(db, 'Veille')
  ajouterElement(db, c, { type: 'lien', titre: 'Page A', url: 'https://a.test/x' }, 1)
  ajouterElement(db, c, { type: 'note', titre: '', texte: ' à relire ' }, 2)
  const id = ajouterElement(db, c, { type: 'capture', titre: 'Page B', url: 'https://b.test/', image: jpeg }, 3)
  const elements = listerElements(db, c)
  deepStrictEqual(
    elements.map((e) => [e.type, e.titre, e.url, e.texte]),
    [
      ['lien', 'Page A', 'https://a.test/x', undefined],
      ['note', '', undefined, 'à relire'],
      ['capture', 'Page B', 'https://b.test/', undefined]
    ]
  )
  strictEqual(elements[2].image, `data:image/jpeg;base64,${Buffer.from(jpeg).toString('base64')}`)
  strictEqual(adresseElement(db, id), 'https://b.test/')
  strictEqual(adresseElement(db, elements[1].id), null)
})

test('un élément invalide est refusé : adresse non web, note vide, capture absente ou trop lourde, cible inconnue', () => {
  const db = ouvrirBase(':memory:')
  const c = creerCible(db, 'Veille')
  throws(() => ajouterElement(db, c, { type: 'lien', titre: 'x', url: 'file:///C:/a' }), /page web/)
  throws(() => ajouterElement(db, c, { type: 'lien', titre: 'x', url: 'javascript:alert(1)' }), /page web/)
  throws(() => ajouterElement(db, c, { type: 'note', titre: '', texte: '  ' }), /Note/)
  throws(() => ajouterElement(db, c, { type: 'capture', titre: 'x', url: 'https://a.test/' }), /Capture/)
  throws(
    () =>
      ajouterElement(db, c, {
        type: 'capture',
        titre: 'x',
        url: 'https://a.test/',
        image: new Uint8Array(OCTETS_CAPTURE_MAX + 1)
      }),
    /Capture/
  )
  throws(() => ajouterElement(db, 99, { type: 'lien', titre: 'x', url: 'https://a.test/' }), /introuvable/)
  throws(() => ajouterElement(db, c, { type: 'image' as never, titre: 'x' }), /Type/)
  strictEqual(listerElements(db, c).length, 0)
})

test('l’adresse d’un élément perd ses identifiants, le titre est borné', () => {
  const db = ouvrirBase(':memory:')
  const c = creerCible(db, 'Veille')
  ajouterElement(db, c, { type: 'lien', titre: 't'.repeat(400), url: 'https://u:p@a.test/' })
  const [e] = listerElements(db, c)
  strictEqual(e.url, 'https://a.test/')
  strictEqual(e.titre.length, 300)
})

test(`${ELEMENTS_CIBLE_MAX} éléments et ${CAPTURES_CIBLE_MAX} captures au plus par cible`, () => {
  const db = ouvrirBase(':memory:')
  const c = creerCible(db, 'Veille')
  for (let i = 0; i < CAPTURES_CIBLE_MAX; i++)
    ajouterElement(db, c, { type: 'capture', titre: 'c', url: 'https://a.test/', image: jpeg })
  throws(() => ajouterElement(db, c, { type: 'capture', titre: 'c', url: 'https://a.test/', image: jpeg }), /captures/)
  for (let i = CAPTURES_CIBLE_MAX; i < ELEMENTS_CIBLE_MAX; i++)
    ajouterElement(db, c, { type: 'lien', titre: 'l', url: 'https://a.test/' })
  throws(() => ajouterElement(db, c, { type: 'lien', titre: 'l', url: 'https://a.test/' }), /éléments/)
})

test('retirer un élément ne touche pas les autres, supprimer une cible supprime ses éléments', () => {
  const db = ouvrirBase(':memory:')
  const a = creerCible(db, 'A')
  const b = creerCible(db, 'B')
  const x = ajouterElement(db, a, { type: 'note', titre: '', texte: 'x' })
  ajouterElement(db, a, { type: 'note', titre: '', texte: 'y' })
  ajouterElement(db, b, { type: 'note', titre: '', texte: 'z' })
  strictEqual(retirerElement(db, x), true)
  strictEqual(retirerElement(db, x), false)
  strictEqual(listerElements(db, a).length, 1)
  strictEqual(supprimerCible(db, a), true)
  strictEqual(supprimerCible(db, a), false)
  strictEqual((db.prepare('SELECT COUNT(*) AS n FROM cible_element').get() as { n: number }).n, 1)
  strictEqual(listerElements(db, b).length, 1)
})

test('l’export garde le nom et les éléments sans id, l’écriture ne laisse aucun fichier provisoire', () => {
  const db = ouvrirBase(':memory:')
  const c = creerCible(db, 'Voyage', 5)
  ajouterElement(db, c, { type: 'lien', titre: 'A', url: 'https://a.test/' }, 6)
  strictEqual(exporterCible(db, 99), null)
  const donnees = exporterCible(db, c)
  ok(donnees)
  deepStrictEqual(donnees.elements, [{ type: 'lien', titre: 'A', url: 'https://a.test/', cree: 6 }])
  const dossier = mkdtempSync(join(tmpdir(), 'cible-'))
  try {
    const chemin = join(dossier, 'voyage.json')
    ecrireExportCible(chemin, donnees)
    deepStrictEqual(JSON.parse(readFileSync(chemin, 'utf8')), donnees)
    deepStrictEqual(readdirSync(dossier), ['voyage.json'])
  } finally {
    rmSync(dossier, { recursive: true, force: true })
  }
})

test('modifier une note garde sa place et sa date, refuse un texte invalide et ne touche que les notes (ARB-168)', () => {
  const db = ouvrirBase(':memory:')
  const cible = creerCible(db, 'Voyage', 1)
  const lien = ajouterElement(db, cible, { type: 'lien', titre: 'A', url: 'https://a.test/' }, 5)
  const note = ajouterElement(db, cible, { type: 'note', titre: '', texte: 'avant' }, 6)
  const autre = ajouterElement(db, cible, { type: 'note', titre: '', texte: 'autre' }, 7)
  strictEqual(modifierNote(db, note, '  après  '), true)
  deepStrictEqual(
    listerElements(db, cible).map((e) => [e.id, e.type, e.texte, e.cree]),
    [
      [lien, 'lien', undefined, 5],
      [note, 'note', 'après', 6],
      [autre, 'note', 'autre', 7]
    ]
  )
  throws(() => modifierNote(db, note, ''))
  throws(() => modifierNote(db, note, '   '))
  throws(() => modifierNote(db, note, 'x'.repeat(LONGUEUR_MAX_NOTE + 1)))
  throws(() => modifierNote(db, note, 42))
  strictEqual(listerElements(db, cible)[1].texte, 'après')
  strictEqual(modifierNote(db, lien, 'texte'), false)
  strictEqual(modifierNote(db, 9999, 'texte'), false)
  strictEqual(listerElements(db, cible)[0].texte, undefined)
})
