import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ACTIONS_PALETTE, construirePalette } from './palette.ts'

const onglets = [
  { id: 't1', titre: 'Google', url: 'https://www.google.com/', adresse: 'https://www.google.com/' },
  { id: 't2', titre: 'GitHub', url: 'https://github.com/', adresse: 'https://github.com/' }
]

test('« git » mène à l’onglet GitHub, en tête de liste', () => {
  const liste = construirePalette('git', onglets, [], [])
  assert.deepEqual(liste[0], { kind: 'onglet', titre: 'GitHub', detail: 'https://github.com/', cle: 't2' })
  assert.equal(liste.filter((e) => e.kind === 'onglet').length, 1)
})

test('sans texte : les onglets puis les actions, sans favori ni historique', () => {
  const liste = construirePalette(
    '',
    onglets,
    [{ url: 'https://a.fr/', titre: 'A' }],
    [{ url: 'https://b.fr/', titre: 'B' }]
  )
  assert.deepEqual(
    liste.map((e) => e.kind),
    ['onglet', 'onglet', ...ACTIONS_PALETTE.map(() => 'action')]
  )
})

test('tous les mots doivent correspondre, casse ignorée', () => {
  const favoris = [{ url: 'https://doc.rust-lang.org/', titre: 'Rust docs' }]
  assert.equal(construirePalette('RUST doc', [], favoris, []).length, 1)
  assert.equal(construirePalette('rust python', [], favoris, []).length, 0)
})

test('une page déjà ouverte, ou déjà proposée comme favori, n’est pas répétée', () => {
  const favoris = [
    { url: 'https://github.com/', titre: 'GitHub' },
    { url: 'https://gitlab.com/', titre: 'GitLab' }
  ]
  const historique = [
    { url: 'https://gitlab.com/', titre: 'GitLab' },
    { url: 'https://git-scm.com/', titre: '' }
  ]
  const liste = construirePalette('git', onglets, favoris, historique)
  assert.deepEqual(
    liste.map((e) => `${e.kind}:${e.cle}`),
    ['onglet:t2', 'favori:https://gitlab.com/', 'historique:https://git-scm.com/']
  )
  assert.equal(liste[2].titre, 'https://git-scm.com/') // titre vide : l’adresse en tient lieu
})

test('les accents et la casse sont ignorés', () => {
  const pages = [{ url: 'https://e.fr/', titre: 'Été à Paris' }]
  assert.equal(construirePalette('ete a paris', [], pages, []).length, 1)
  assert.equal(construirePalette('ÉTÉ', [], pages, []).length, 1)
  assert.equal(construirePalette('hiver', [], pages, []).length, 0)
})

test('le titre qui commence par le texte passe avant celui qui le contient', () => {
  const liste = [
    { id: 'a', titre: 'Un guide de git', url: 'https://a.fr/', adresse: 'https://a.fr/' },
    { id: 'b', titre: 'Notes', url: 'https://b.fr/git', adresse: 'https://b.fr/git' },
    { id: 'c', titre: 'Git book', url: 'https://c.fr/', adresse: 'https://c.fr/' }
  ]
  assert.deepEqual(
    construirePalette('git', liste, [], []).map((e) => e.cle),
    ['c', 'a', 'b']
  )
})

test('un espace se trouve par son nom ou par « espace », seulement avec du texte', () => {
  const espaces = [
    { id: 2, nom: 'Travail' },
    { id: 3, nom: 'Perso' }
  ]
  assert.deepEqual(construirePalette('trav', [], [], [], espaces), [
    { kind: 'espace', titre: 'Travail', detail: 'Espace', cle: '2' }
  ])
  assert.equal(construirePalette('espace', [], [], [], espaces).filter((e) => e.kind === 'espace').length, 2)
  assert.equal(construirePalette('', [], [], [], espaces).filter((e) => e.kind === 'espace').length, 0)
})

test('un fragment du mot « espace » ne liste pas tous les espaces', () => {
  const espaces = [
    { id: 2, nom: 'Travail' },
    { id: 3, nom: 'Perso' }
  ]
  assert.equal(construirePalette('sp', [], [], [], espaces).filter((e) => e.kind === 'espace').length, 0)
  assert.deepEqual(
    construirePalette('espace per', [], [], [], espaces).map((e) => e.cle),
    ['3']
  )
})

test('fermer et épingler l’onglet actif sont des actions, avec leur raccourci', () => {
  const actions = construirePalette('onglet actif', [], [], [])
  assert.deepEqual(
    actions.map((e) => e.cle),
    ['fermer-onglet', 'epingler-onglet']
  )
  assert.equal(actions[0].detail, 'Ctrl W')
})

test('une action se trouve par son libellé', () => {
  assert.deepEqual(
    construirePalette('thème', [], [], []).map((e) => e.cle),
    ['theme']
  )
})

test('le plafond par type est respecté', () => {
  const beaucoup = Array.from({ length: 20 }, (_, i) => ({
    id: `t${i}`,
    titre: `page ${i}`,
    url: `https://x.fr/${i}`,
    adresse: `https://x.fr/${i}`
  }))
  assert.equal(construirePalette('page', beaucoup, [], []).length, 6)
})
