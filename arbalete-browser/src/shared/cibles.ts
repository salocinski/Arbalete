// Cibles (ARB-158, EP-13) : des tableaux nommés où l'on dépose des liens, des notes et des captures de pages, chaque lien ou
// capture gardant l'adresse de sa page source. Une cible n'est pas une toile libre : ses éléments forment une liste ordonnée.
import { sansIdentifiants } from './sessionsTravail.ts'

export const LONGUEUR_MAX_NOM_CIBLE = 60
export const CIBLES_MAX = 50
export const ELEMENTS_CIBLE_MAX = 200
// Captures au plus par cible : la liste les rend toutes d'un coup, en data: JPEG.
export const CAPTURES_CIBLE_MAX = 30
export const LONGUEUR_MAX_NOTE = 5000
export const LONGUEUR_MAX_TITRE = 300
export const LONGUEUR_MAX_ADRESSE = 2048
// Capture d'une page : largeur réduite à 640 px et JPEG ; au-delà de cette taille elle est refusée.
export const LARGEUR_CAPTURE = 640
export const OCTETS_CAPTURE_MAX = 200_000

export const TYPES_ELEMENT = ['lien', 'note', 'capture'] as const
export type TypeElement = (typeof TYPES_ELEMENT)[number]

export type Cible = { id: number; nom: string; creee: number; elements: number }

// `image` : data: image/jpeg, présente pour une capture seulement ; `url` : lien et capture ; `texte` : note.
export type ElementCible = {
  id: number
  type: TypeElement
  titre: string
  url?: string
  texte?: string
  image?: string
  cree: number
}

export function typeElementValide(type: unknown): type is TypeElement {
  return typeof type === 'string' && (TYPES_ELEMENT as readonly string[]).includes(type)
}

// Nom nettoyé (espaces de bord retirés), ou undefined s'il est vide ou trop long.
export function nomCibleValide(nom: unknown): string | undefined {
  const propre = typeof nom === 'string' ? nom.trim() : ''
  return propre && propre.length <= LONGUEUR_MAX_NOM_CIBLE ? propre : undefined
}

// Note nettoyée, ou undefined si elle est vide ou trop longue.
export function noteValide(texte: unknown): string | undefined {
  const propre = typeof texte === 'string' ? texte.trim() : ''
  return propre && propre.length <= LONGUEUR_MAX_NOTE ? propre : undefined
}

// Adresse web (http ou https) sans identifiants, ou undefined : la table est lue telle quelle, jamais effacée avec l'historique.
export function adresseSource(adresse: unknown): string | undefined {
  if (typeof adresse !== 'string' || adresse.length > LONGUEUR_MAX_ADRESSE || !URL.canParse(adresse)) return undefined
  const { protocol } = new URL(adresse)
  return protocol === 'http:' || protocol === 'https:' ? sansIdentifiants(adresse) : undefined
}
