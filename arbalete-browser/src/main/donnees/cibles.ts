import { renameSync, rmSync, writeFileSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import {
  CAPTURES_CIBLE_MAX,
  CIBLES_MAX,
  ELEMENTS_CIBLE_MAX,
  LONGUEUR_MAX_TITRE,
  OCTETS_CAPTURE_MAX,
  adresseSource,
  nomCibleValide,
  noteValide,
  typeElementValide,
  type Cible,
  type ElementCible,
  type TypeElement
} from '../../shared/cibles.ts'

// Cibles (ARB-158) : dépôt sur les tables `cible` et `cible_element` (migration 16). Un nom existant (casse ignorée) est refusé ;
// supprimer une cible supprime ses éléments (clé étrangère en cascade).

function validerId(id: number): void {
  if (!Number.isSafeInteger(id)) throw new Error('Identifiant invalide')
}

function nomLibre(db: DatabaseSync, nom: unknown, sauf?: number): string {
  const propre = nomCibleValide(nom)
  if (!propre) throw new Error('Nom de cible invalide')
  // NOCASE de SQLite ne replie que l'ASCII : « Été » et « été » se comparent ici, en code (50 cibles au plus).
  const bas = propre.toLocaleLowerCase('fr')
  const pris = (db.prepare('SELECT id, nom FROM cible').all() as { id: number; nom: string }[]).some(
    (c) => c.id !== sauf && c.nom.toLocaleLowerCase('fr') === bas
  )
  if (pris) throw new Error('Une cible porte déjà ce nom')
  return propre
}

// Les plus récentes d'abord.
export function listerCibles(db: DatabaseSync): Cible[] {
  return (
    db
      .prepare(
        'SELECT c.id, c.nom, c.cree_le AS creee, (SELECT COUNT(*) FROM cible_element e WHERE e.cible = c.id) AS elements ' +
          'FROM cible c ORDER BY c.cree_le DESC, c.id DESC'
      )
      .all() as Cible[]
  ).map((c) => ({ ...c }))
}

export function creerCible(db: DatabaseSync, nom: unknown, maintenant = Date.now()): number {
  const propre = nomLibre(db, nom)
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM cible').get() as { n: number }
  if (n >= CIBLES_MAX) throw new Error(`${CIBLES_MAX} cibles au plus`)
  return Number(db.prepare('INSERT INTO cible (nom, cree_le) VALUES (?, ?)').run(propre, maintenant).lastInsertRowid)
}

// Renvoie faux si la cible n'existe pas.
export function renommerCible(db: DatabaseSync, id: number, nom: unknown): boolean {
  validerId(id)
  return db.prepare('UPDATE cible SET nom = ? WHERE id = ?').run(nomLibre(db, nom, id), id).changes > 0
}

export function supprimerCible(db: DatabaseSync, id: number): boolean {
  validerId(id)
  return db.prepare('DELETE FROM cible WHERE id = ?').run(id).changes > 0
}

type LigneElement = {
  id: number
  type: TypeElement
  titre: string
  url: string | null
  texte: string | null
  image: Uint8Array | null
  cree: number
}

const enElement = (l: LigneElement): ElementCible => ({
  id: l.id,
  type: l.type,
  titre: l.titre,
  ...(l.url ? { url: l.url } : {}),
  ...(l.texte ? { texte: l.texte } : {}),
  ...(l.image ? { image: `data:image/jpeg;base64,${Buffer.from(l.image).toString('base64')}` } : {}),
  cree: l.cree
})

// Dans l'ordre d'ajout.
export function listerElements(db: DatabaseSync, cible: number): ElementCible[] {
  validerId(cible)
  return (
    db
      .prepare(
        'SELECT id, type, titre, url, texte, image, cree_le AS cree FROM cible_element WHERE cible = ? ORDER BY id'
      )
      .all(cible) as LigneElement[]
  ).map(enElement)
}

export type NouvelElement = { type: TypeElement; titre: string; url?: string; texte?: string; image?: Uint8Array }

// Valide l'élément selon son type (lien : adresse web ; capture : adresse web et image JPEG bornée ; note : texte), puis
// l'ajoute à la fin de la cible. Renvoie son id.
export function ajouterElement(db: DatabaseSync, cible: number, e: NouvelElement, maintenant = Date.now()): number {
  validerId(cible)
  if (!typeElementValide(e.type)) throw new Error("Type d'élément invalide")
  if (!db.prepare('SELECT 1 FROM cible WHERE id = ?').get(cible)) throw new Error('Cible introuvable')
  const titre = (e.titre ?? '').slice(0, LONGUEUR_MAX_TITRE)
  let url: string | null = null
  let texte: string | null = null
  let image: Uint8Array | null = null
  if (e.type === 'note') {
    texte = noteValide(e.texte) ?? null
    if (!texte) throw new Error('Note vide ou trop longue')
  } else {
    url = adresseSource(e.url) ?? null
    if (!url) throw new Error('Seule une page web peut être ajoutée')
    if (e.type === 'capture') {
      if (!e.image?.length || e.image.length > OCTETS_CAPTURE_MAX) throw new Error('Capture absente ou trop lourde')
      image = e.image
    }
  }
  const comptes = db
    .prepare("SELECT COUNT(*) AS n, COALESCE(SUM(type = 'capture'), 0) AS captures FROM cible_element WHERE cible = ?")
    .get(cible) as { n: number; captures: number }
  if (comptes.n >= ELEMENTS_CIBLE_MAX) throw new Error(`${ELEMENTS_CIBLE_MAX} éléments au plus par cible`)
  if (e.type === 'capture' && comptes.captures >= CAPTURES_CIBLE_MAX)
    throw new Error(`${CAPTURES_CIBLE_MAX} captures au plus par cible`)
  return Number(
    db
      .prepare(
        'INSERT INTO cible_element (cible, type, titre, url, texte, image, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)'
      )
      .run(cible, e.type, titre, url, texte, image, maintenant).lastInsertRowid
  )
}

// Remplace le texte d'une note (ARB-168) : l'élément garde sa place (id) et sa date de création. Faux si l'id n'est pas celui
// d'une note ; un texte vide ou trop long est refusé comme à la création.
export function modifierNote(db: DatabaseSync, id: number, texte: unknown): boolean {
  validerId(id)
  const propre = noteValide(texte)
  if (!propre) throw new Error('Note vide ou trop longue')
  return db.prepare("UPDATE cible_element SET texte = ? WHERE id = ? AND type = 'note'").run(propre, id).changes > 0
}

export function retirerElement(db: DatabaseSync, id: number): boolean {
  validerId(id)
  return db.prepare('DELETE FROM cible_element WHERE id = ?').run(id).changes > 0
}

// Adresse de la page source d'un élément (lien ou capture), ou null.
export function adresseElement(db: DatabaseSync, id: number): string | null {
  validerId(id)
  const ligne = db.prepare('SELECT url FROM cible_element WHERE id = ?').get(id) as { url: string | null } | undefined
  return ligne?.url ?? null
}

export type ExportCible = {
  format: 'arbalete-cible'
  version: 1
  nom: string
  creee: number
  elements: Omit<ElementCible, 'id'>[]
}

// Contenu d'une cible pour l'export, ou null si elle n'existe pas. shortcut: pas d'import de ce fichier, ni de cibles dans la
// sauvegarde de Paramètres ; à ajouter avec une version 3 du format d'export.
export function exporterCible(db: DatabaseSync, id: number): ExportCible | null {
  validerId(id)
  const c = db.prepare('SELECT nom, cree_le AS creee FROM cible WHERE id = ?').get(id) as
    { nom: string; creee: number } | undefined
  if (!c) return null
  return {
    format: 'arbalete-cible',
    version: 1,
    nom: c.nom,
    creee: c.creee,
    elements: listerElements(db, id).map(({ id: _id, ...reste }) => reste)
  }
}

// Écrit à côté (création exclusive) puis renomme : un échec laisse l'ancien fichier et retire le fichier provisoire.
export function ecrireExportCible(chemin: string, donnees: ExportCible): void {
  const provisoire = `${chemin}.${process.pid}-${Date.now()}.tmp`
  writeFileSync(provisoire, JSON.stringify(donnees, null, 2), { encoding: 'utf8', flag: 'wx' })
  try {
    renameSync(provisoire, chemin)
  } catch (erreur) {
    rmSync(provisoire, { force: true })
    throw erreur
  }
}
