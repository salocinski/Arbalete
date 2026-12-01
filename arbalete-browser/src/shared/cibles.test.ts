import { equal } from 'node:assert/strict'
import { test } from 'node:test'
import {
  adresseSource,
  LONGUEUR_MAX_NOM_CIBLE,
  LONGUEUR_MAX_NOTE,
  nomCibleValide,
  noteValide,
  typeElementValide
} from './cibles.ts'

test("le nom d'une cible est nettoyé, non vide et borné", () => {
  equal(nomCibleValide('  Voyage  '), 'Voyage')
  equal(nomCibleValide('   '), undefined)
  equal(nomCibleValide(42), undefined)
  equal(nomCibleValide('a'.repeat(LONGUEUR_MAX_NOM_CIBLE)), 'a'.repeat(LONGUEUR_MAX_NOM_CIBLE))
  equal(nomCibleValide('a'.repeat(LONGUEUR_MAX_NOM_CIBLE + 1)), undefined)
})

test('une note est nettoyée, non vide et bornée', () => {
  equal(noteValide(' à lire '), 'à lire')
  equal(noteValide(''), undefined)
  equal(noteValide(null), undefined)
  equal(noteValide('a'.repeat(LONGUEUR_MAX_NOTE + 1)), undefined)
})

test("le type d'un élément est dans la liste fermée", () => {
  for (const type of ['lien', 'note', 'capture']) equal(typeElementValide(type), true)
  for (const type of ['image', '', 1, undefined]) equal(typeElementValide(type), false)
})

test("l'adresse source est web, sans identifiants, de taille bornée", () => {
  equal(adresseSource('https://exemple.fr/a?b=1'), 'https://exemple.fr/a?b=1')
  equal(adresseSource('https://user:mdp@exemple.fr/'), 'https://exemple.fr/')
  for (const refusee of [
    'file:///C:/a',
    'javascript:alert(1)',
    'data:text/html,x',
    'about:blank',
    'pas une adresse',
    3
  ])
    equal(adresseSource(refusee), undefined)
  equal(adresseSource('https://exemple.fr/' + 'a'.repeat(2100)), undefined)
})
