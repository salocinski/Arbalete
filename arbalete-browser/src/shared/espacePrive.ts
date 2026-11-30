// Navigation privée (ARB-164) : un espace éphémère de la barre latérale, rattaché à un profil en mémoire. Ni l'un ni l'autre
// n'existent en base : ids négatifs, partition sans `persist:` (cookies, cache et stockage restent en mémoire et disparaissent
// avec la session), aucune trace écrite (session, historique, archive, réglages par site).
import type { Espace } from './espaces.ts'

export const ESPACE_PRIVE = -1
export const PROFIL_PRIVE = -1
export const NOM_ESPACE_PRIVE = 'Privé'

export function estEspacePrive(espace: number | null | undefined): boolean {
  return espace === ESPACE_PRIVE
}

export function estProfilPrive(profil: number | null | undefined): boolean {
  return profil === PROFIL_PRIVE
}

// Partition Electron de la `n`-ième session privée : sans `persist:`, donc en mémoire ; un numéro neuf à chaque ouverture, pour
// qu'une nouvelle session privée ne retrouve rien de la précédente.
export function partitionPrivee(n: number): string {
  return `arbalete-prive-${n}`
}

export function espacePrive(): Espace {
  return { id: ESPACE_PRIVE, nom: NOM_ESPACE_PRIVE, couleur: 'ardoise', icone: '◐', profil: PROFIL_PRIVE }
}

// Espaces de la base, suivis de l'espace privé s'il est ouvert (toujours en dernier : jamais écrit, jamais déplacé).
export function avecEspacePrive(espaces: readonly Espace[], ouvert: boolean): Espace[] {
  const base = espaces.filter((e) => e.id !== ESPACE_PRIVE)
  return ouvert ? [...base, espacePrive()] : base
}
