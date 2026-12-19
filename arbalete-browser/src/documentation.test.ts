import { ok, strictEqual } from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { basename, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { test } from 'node:test'

// Garde-fou du budget des instructions (ARB-171) : CLAUDE.md est rechargé à chaque session et à chaque requête.
// Le détail (inventaire des modules, contrat de régression C1-C117, workflow) vit dans la skill
// .claude/skills/reference-arbalete/, chargée à la demande ; ce test empêche le fichier de regonfler et le détail
// de se perdre.

const racine = fileURLToPath(new URL('../..', import.meta.url))
const dossierSkill = join(racine, '.claude/skills/reference-arbalete')
const BUDGET = 8 * 1024
const FICHIERS_SKILL = ['modules.md', 'contrat-regression.md', 'workflow.md']

test('CLAUDE.md tient dans le budget de 8 Ko', () => {
  const taille = statSync(join(racine, 'CLAUDE.md')).size
  ok(
    taille <= BUDGET,
    `CLAUDE.md fait ${taille} octets, budget ${BUDGET} : déplacer le détail dans la skill reference-arbalete`
  )
})

test('CLAUDE.md renvoie à la skill reference-arbalete pour le détail', () => {
  const claude = readFileSync(join(racine, 'CLAUDE.md'), 'utf8')
  ok(claude.includes('.claude/skills/reference-arbalete/'), 'le chemin de la skill est cité')
  for (const fichier of FICHIERS_SKILL) ok(claude.includes(fichier), `CLAUDE.md cite ${fichier}`)
})

test('le frontmatter de SKILL.md reste lisible par un analyseur YAML', () => {
  // Claude Code ignore name et description si le YAML ne se lit pas : un scalaire simple ne peut pas contenir « : ».
  const index = readFileSync(join(dossierSkill, 'SKILL.md'), 'utf8')
  const lignes = index.split('\n')
  strictEqual(lignes[0], '---', 'frontmatter ouvert en première ligne')
  const fin = lignes.indexOf('---', 1)
  ok(fin > 1, 'frontmatter fermé par ---')
  const champs = new Map<string, string>()
  for (const ligne of lignes.slice(1, fin)) {
    const trouve = /^([a-z-]+):\s*(.+)$/.exec(ligne)
    ok(trouve, `ligne de frontmatter lisible : ${ligne}`)
    champs.set(trouve[1], trouve[2])
  }
  strictEqual(champs.get('name'), basename(dossierSkill), 'name = identifiant du dossier (minuscules à tirets)')
  const description = champs.get('description') ?? ''
  if (description.startsWith('"') || description.startsWith("'")) {
    ok(description.length > 2 && description.endsWith(description[0]), 'guillemets fermés')
  } else {
    ok(!description.includes(': '), 'une description non quotée ne contient pas « : »')
  }
  ok(description.replace(/^["']|["']$/g, '').length > 40, 'description assez fournie pour déclencher la skill')
})

test('la skill reference-arbalete garde le détail déplacé', () => {
  const index = readFileSync(join(dossierSkill, 'SKILL.md'), 'utf8')
  for (const fichier of FICHIERS_SKILL) {
    ok(index.includes(fichier), `SKILL.md cite ${fichier}`)
    const taille = statSync(join(dossierSkill, fichier)).size
    ok(taille > 4 * 1024, `${fichier} garde le détail déplacé (${taille} octets)`)
  }
})

test('le contrat de régression reste dans la skill, jusqu’à C117', () => {
  const contrat = readFileSync(join(dossierSkill, 'contrat-regression.md'), 'utf8')
  for (const repere of ['C1', 'C7', 'C117']) {
    ok(new RegExp(`\\b${repere}\\b`).test(contrat), `le point ${repere} est conservé`)
  }
  // Plancher de 100 sur les 103 points cités aujourd'hui : tolère le retrait de quelques points obsolètes.
  const numeros = new Set([...contrat.matchAll(/\bC(\d{1,3})\b/g)].map((trouve) => Number(trouve[1])))
  ok(numeros.size >= 100, `le contrat cite ${numeros.size} points, au moins 100 attendus`)
})
