import type { DatabaseSync } from 'node:sqlite'
import { REGLES_MAX, motifValide, type RegleRoutage } from '../../shared/routage.ts'
import { enTransaction } from './transaction.ts'

// Règles de routage des liens (ARB-149) : dépôt sur la table `regle_routage`. Un motif existant (casse ignorée) est refusé ;
// l'ordre de `position` est l'ordre de priorité.

function validerId(id: number): void {
  if (!Number.isSafeInteger(id)) throw new Error('Identifiant de règle invalide')
}

type Ligne = { id: number; motif: string; espace: number; actif: number }

export function lireRegles(db: DatabaseSync): RegleRoutage[] {
  return (db.prepare('SELECT id, motif, espace, actif FROM regle_routage ORDER BY position, id').all() as Ligne[]).map(
    (r) => ({ id: r.id, motif: r.motif, espace: r.espace, actif: r.actif === 1 })
  )
}

// Ajoute la règle en dernière position (la moins prioritaire) et renvoie son id.
export function ajouterRegle(db: DatabaseSync, motif: unknown, espace: number): number {
  const propre = motifValide(motif)
  if (!propre) throw new Error('Motif invalide')
  validerId(espace)
  return enTransaction(db, () => {
    if (!db.prepare('SELECT 1 FROM espace WHERE id = ?').get(espace)) throw new Error('Espace inconnu')
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM regle_routage').get() as { n: number }
    if (n >= REGLES_MAX) throw new Error(`${REGLES_MAX} règles au plus`)
    if (db.prepare('SELECT 1 FROM regle_routage WHERE motif = ?').get(propre))
      throw new Error('Une règle porte déjà ce motif')
    const resultat = db
      .prepare(
        'INSERT INTO regle_routage (motif, espace, position) VALUES (?, ?, (SELECT COALESCE(MAX(position) + 1, 0) FROM regle_routage))'
      )
      .run(propre, espace)
    return Number(resultat.lastInsertRowid)
  })
}

// Renvoie faux si la règle n'existe pas.
export function activerRegle(db: DatabaseSync, id: number, actif: boolean): boolean {
  validerId(id)
  return db.prepare('UPDATE regle_routage SET actif = ? WHERE id = ?').run(actif ? 1 : 0, id).changes > 0
}

// Échange la règle avec sa voisine (-1 = vers le haut, plus prioritaire). Sans voisine, ou règle inconnue : faux.
export function deplacerRegle(db: DatabaseSync, id: number, sens: -1 | 1): boolean {
  validerId(id)
  return enTransaction(db, () => {
    const regles = lireRegles(db)
    const index = regles.findIndex((r) => r.id === id)
    const voisine = regles[index + sens]
    if (index === -1 || !voisine) return false
    const maj = db.prepare('UPDATE regle_routage SET position = ? WHERE id = ?')
    // Les positions peuvent avoir des trous (suppressions) : on réécrit tout l'ordre.
    const ordre = regles.map((r) => r.id)
    ;[ordre[index], ordre[index + sens]] = [ordre[index + sens], ordre[index]]
    ordre.forEach((idRegle, position) => maj.run(position, idRegle))
    return true
  })
}

export function supprimerRegle(db: DatabaseSync, id: number): boolean {
  validerId(id)
  return db.prepare('DELETE FROM regle_routage WHERE id = ?').run(id).changes > 0
}
