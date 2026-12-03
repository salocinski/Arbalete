import type { DatabaseSync } from 'node:sqlite'
import { ARCHIVE_GARDEE_MAX, type ElementArchive } from '../../shared/archivage.ts'
import { enTransaction } from './transaction.ts'

// Archive des onglets (ARB-64) : les plus récents d'abord, ARCHIVE_GARDEE_MAX au plus (les plus anciens sont oubliés).
// shortcut: la limite est fixe et l'archive ne se parcourt pas au-delà ; à régler si l'usage la déborde.
export type AArchiver = { url: string; titre: string; espace: number | null; date?: number }

// Range ces onglets d'un bloc : un échec n'en laisse aucun à moitié écrit, et l'appelant ne ferme alors rien.
export function archiver(db: DatabaseSync, onglets: readonly AArchiver[], maintenant = Date.now()): void {
  enTransaction(db, () => ajouterArchive(db, onglets, maintenant))
}

// Même chose dans la transaction de l'appelant (import de sauvegarde, ARB-146) ; `date` propre à l'élément si elle est donnée.
export function ajouterArchive(db: DatabaseSync, onglets: readonly AArchiver[], maintenant = Date.now()): void {
  const inserer = db.prepare(
    'INSERT INTO archive (url, titre, espace, date) VALUES (?, ?, (SELECT id FROM espace WHERE id = ?), ?)'
  )
  for (const { url, titre, espace, date } of onglets) inserer.run(url, titre, espace, date ?? maintenant)
  db.prepare('DELETE FROM archive WHERE id NOT IN (SELECT id FROM archive ORDER BY date DESC, id DESC LIMIT ?)').run(
    ARCHIVE_GARDEE_MAX
  )
}

export function listerArchive(db: DatabaseSync): ElementArchive[] {
  return (
    db.prepare('SELECT id, url, titre, date FROM archive ORDER BY date DESC, id DESC').all() as ElementArchive[]
  ).map((ligne) => ({ ...ligne }))
}

// Vide toute l'archive (ARB-167) ; rend le nombre d'éléments supprimés.
export function viderArchive(db: DatabaseSync): number {
  return Number(db.prepare('DELETE FROM archive').run().changes)
}

// Sort l'élément de l'archive et le rend ; undefined si l'id n'y est plus (déjà rouvert depuis une autre vue).
export function retirerDeLArchive(db: DatabaseSync, id: number): ElementArchive | undefined {
  return enTransaction(db, () => {
    const ligne = db.prepare('SELECT id, url, titre, date FROM archive WHERE id = ?').get(id) as
      ElementArchive | undefined
    if (!ligne) return undefined
    db.prepare('DELETE FROM archive WHERE id = ?').run(id)
    return { ...ligne }
  })
}
