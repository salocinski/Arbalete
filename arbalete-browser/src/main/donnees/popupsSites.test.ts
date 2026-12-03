import { deepStrictEqual, strictEqual } from 'node:assert/strict'
import { test } from 'node:test'
import { ouvrirBase } from './base.ts'
import { ecrirePreference } from './preferences.ts'
import { autoriserPopups, listerPopupsAutorises, popupsAutorises, retirerPopups } from './popupsSites.ts'

// Tests unitaires des sites autorisés à ouvrir des pop-ups sans geste (ARB-108).

test('sans choix enregistré, les pop-ups restent bloquées', () => {
  strictEqual(popupsAutorises(ouvrirBase(':memory:'), 'exemple.fr'), false)
})

test('l’autorisation est relue par hôte, sans déborder', () => {
  const db = ouvrirBase(':memory:')
  autoriserPopups(db, 'exemple.fr')
  autoriserPopups(db, 'exemple.fr')
  strictEqual(popupsAutorises(db, 'exemple.fr'), true)
  strictEqual(popupsAutorises(db, 'autre.fr'), false)
})

test('une valeur aberrante en base est ignorée', () => {
  const db = ouvrirBase(':memory:')
  ecrirePreference(db, 'popup.exemple.fr', 'peut-etre')
  strictEqual(popupsAutorises(db, 'exemple.fr'), false)
})

test('retirer une autorisation redonne le blocage, sans toucher aux autres sites (ARB-169)', () => {
  const db = ouvrirBase(':memory:')
  autoriserPopups(db, 'exemple.fr')
  autoriserPopups(db, 'autre.fr')
  retirerPopups(db, 'exemple.fr')
  retirerPopups(db, 'inconnu.fr')
  strictEqual(popupsAutorises(db, 'exemple.fr'), false)
  strictEqual(popupsAutorises(db, 'autre.fr'), true)
})

test('les sites autorisés se listent par profil, triés, sans valeur aberrante', () => {
  const db = ouvrirBase(':memory:')
  autoriserPopups(db, 'zeta.fr')
  autoriserPopups(db, 'alpha.fr')
  autoriserPopups(db, '2@profil2.fr')
  ecrirePreference(db, 'popup.faux.fr', 'peut-etre')
  deepStrictEqual(listerPopupsAutorises(db, 1), ['alpha.fr', 'zeta.fr'])
  deepStrictEqual(listerPopupsAutorises(db, 2), ['profil2.fr'])
  deepStrictEqual(listerPopupsAutorises(db, 3), [])
})
