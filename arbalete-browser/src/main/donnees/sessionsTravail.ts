import type { DatabaseSync } from 'node:sqlite'
import {
  SESSIONS_MAX,
  lireContenu,
  nomDeCopie,
  nomSessionValide,
  type ContenuSession,
  type SessionTravail
} from '../../shared/sessionsTravail.ts'

// Sessions de travail nommées (ARB-154) : dépôt sur la table `session_travail`. Un nom existant (casse ignorée) est refusé :
// enregistrer, renommer ou dupliquer n'écrase jamais une autre session.

function validerId(id: number): void {
  if (!Number.isSafeInteger(id)) throw new Error('Identifiant de session invalide')
}

function nomLibre(db: DatabaseSync, nom: unknown, sauf?: number): string {
  const propre = nomSessionValide(nom)
  if (!propre) throw new Error('Nom de session invalide')
  if (db.prepare('SELECT 1 FROM session_travail WHERE nom = ? AND id IS NOT ?').get(propre, sauf ?? null))
    throw new Error('Une session porte déjà ce nom')
  return propre
}

function inserer(db: DatabaseSync, nom: string, contenu: ContenuSession, maintenant: number): number {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM session_travail').get() as { n: number }
  if (n >= SESSIONS_MAX) throw new Error(`${SESSIONS_MAX} sessions au plus`)
  const resultat = db
    .prepare('INSERT INTO session_travail (nom, cree_le, onglets, contenu) VALUES (?, ?, ?, ?)')
    .run(nom, maintenant, contenu.onglets.length, JSON.stringify(contenu))
  return Number(resultat.lastInsertRowid)
}

// Les plus récentes d'abord.
export function listerSessions(db: DatabaseSync): SessionTravail[] {
  return (
    db
      .prepare('SELECT id, nom, cree_le AS creee, onglets FROM session_travail ORDER BY cree_le DESC, id DESC')
      .all() as SessionTravail[]
  ).map((s) => ({ ...s }))
}

export function creerSession(db: DatabaseSync, nom: unknown, contenu: ContenuSession, maintenant = Date.now()): number {
  return inserer(db, nomLibre(db, nom), contenu, maintenant)
}

// Renvoie faux si la session n'existe pas.
export function renommerSession(db: DatabaseSync, id: number, nom: unknown): boolean {
  validerId(id)
  return db.prepare('UPDATE session_travail SET nom = ? WHERE id = ?').run(nomLibre(db, nom, id), id).changes > 0
}

// Copie sous « nom (copie) ». Renvoie l'id de la copie, ou null si la session n'existe pas.
export function dupliquerSession(db: DatabaseSync, id: number, maintenant = Date.now()): number | null {
  validerId(id)
  const source = db.prepare('SELECT nom, contenu FROM session_travail WHERE id = ?').get(id) as
    { nom: string; contenu: string } | undefined
  if (!source) return null
  const noms = (db.prepare('SELECT nom FROM session_travail').all() as { nom: string }[]).map((s) => s.nom)
  return inserer(db, nomDeCopie(source.nom, noms), lireContenu(source.contenu), maintenant)
}

export function supprimerSession(db: DatabaseSync, id: number): boolean {
  validerId(id)
  return db.prepare('DELETE FROM session_travail WHERE id = ?').run(id).changes > 0
}

export function lireSessionTravail(db: DatabaseSync, id: number): ContenuSession | null {
  validerId(id)
  const ligne = db.prepare('SELECT contenu FROM session_travail WHERE id = ?').get(id) as
    { contenu: string } | undefined
  return ligne ? lireContenu(ligne.contenu) : null
}
