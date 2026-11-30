// Peek (ARB-147) : aperçu d'un lien dans un panneau flottant au-dessus de la page, sans créer d'onglet. Ici, la partie
// pure : placement des deux vues natives (barre d'actions et page) et liste fermée des actions.
import type { ActionPeek } from '../shared/types.ts'
import type { Rectangle } from './bornes.ts'

export const HAUTEUR_BARRE_PEEK = 44
// Part de la zone de page occupée par le panneau.
const LARGEUR_RELATIVE = 0.8
const HAUTEUR_RELATIVE = 0.9
// Sous cette taille de page, le panneau prend toute la zone plutôt que de devenir inutilisable.
const MINIMUM = 240

export const ACTIONS_PEEK = ['fermer', 'onglet', 'partage'] as const

export function actionPeekValide(valeur: unknown): valeur is ActionPeek {
  return typeof valeur === 'string' && (ACTIONS_PEEK as readonly string[]).includes(valeur)
}

// Panneau centré dans la zone de page : la barre d'actions en haut, la page du lien dessous.
export function placerPeek(zone: Rectangle): { barre: Rectangle; page: Rectangle } {
  const petite = zone.width < MINIMUM || zone.height < MINIMUM + HAUTEUR_BARRE_PEEK
  const width = petite ? zone.width : Math.round(zone.width * LARGEUR_RELATIVE)
  const height = petite ? zone.height : Math.round(zone.height * HAUTEUR_RELATIVE)
  const x = zone.x + Math.round((zone.width - width) / 2)
  const y = zone.y + Math.round((zone.height - height) / 2)
  const haut = Math.min(HAUTEUR_BARRE_PEEK, height)
  return { barre: { x, y, width, height: haut }, page: { x, y: y + haut, width, height: height - haut } }
}
