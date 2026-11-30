import { deepEqual, strictEqual } from 'node:assert/strict'
import { test } from 'node:test'
import {
  ESPACE_PRIVE,
  PROFIL_PRIVE,
  avecEspacePrive,
  espacePrive,
  estEspacePrive,
  estProfilPrive,
  partitionPrivee
} from './espacePrive.ts'
import type { Espace } from './espaces.ts'

// Tests unitaires de l'espace privé (ARB-164).
const normal: Espace = { id: 1, nom: 'Perso', couleur: 'personal', icone: '✳', profil: 1 }

test("l'espace et le profil privés ont un id négatif, jamais celui d'une ligne de la base", () => {
  strictEqual(estEspacePrive(ESPACE_PRIVE), true)
  strictEqual(estEspacePrive(1), false)
  strictEqual(estEspacePrive(null), false)
  strictEqual(estProfilPrive(PROFIL_PRIVE), true)
  strictEqual(estProfilPrive(1), false)
  strictEqual(espacePrive().profil, PROFIL_PRIVE)
  strictEqual(ESPACE_PRIVE < 0 && PROFIL_PRIVE < 0, true)
})

test('la partition privée est en mémoire (sans persist:) et change à chaque numéro', () => {
  strictEqual(partitionPrivee(1).startsWith('persist:'), false)
  strictEqual(partitionPrivee(1) === partitionPrivee(2), false)
})

test("l'espace privé s'ajoute en dernier, une seule fois, et seulement s'il est ouvert", () => {
  deepEqual(avecEspacePrive([normal], false), [normal])
  deepEqual(avecEspacePrive([normal], true), [normal, espacePrive()])
  deepEqual(avecEspacePrive([normal, espacePrive()], true), [normal, espacePrive()])
  deepEqual(avecEspacePrive([normal, espacePrive()], false), [normal])
})
