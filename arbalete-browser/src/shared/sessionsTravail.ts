// Sessions de travail nommées (ARB-154, EP-12) : un instantané des onglets ouverts (espaces, épinglés, dossiers, vue partagée),
// gardé sous un nom et rouvert à la demande, sans toucher aux autres sessions ni aux onglets déjà ouverts. Les espaces et
// dossiers s'écrivent par leur nom (un id de base ne survit pas à un import ou à une suppression) ; l'espace privé n'y
// entre jamais (ARB-164).
import { LONGUEUR_MAX_NOM_DOSSIER_ONGLET } from './dossiersOnglets.ts'

export const LONGUEUR_MAX_NOM_SESSION = 60
export const SESSIONS_MAX = 50
export const ONGLETS_SESSION_MAX = 500
// Onglets ouverts au plus après une réouverture : chacun crée une vue native tout de suite.
export const ONGLETS_ROUVRIR_MAX = 300

// Adresse sans identifiants (user:pass@) : la table des sessions est lue telle quelle, jamais effacée avec l'historique.
export function sansIdentifiants(adresse: string): string {
  if (!URL.canParse(adresse)) return adresse
  const url = new URL(adresse)
  if (!url.username && !url.password) return adresse
  url.username = ''
  url.password = ''
  return url.href
}

export type OngletSession = {
  url: string
  titre: string
  // Nom de l'espace ; absent si l'onglet n'en avait pas.
  espace?: string
  epingle?: boolean
  // Nom du dossier d'onglets (jamais pour un épinglé).
  dossier?: string
}

// `partage` : indices des deux pages de la vue partagée dans `onglets`, et leur ratio (0,2 à 0,8, comme `ratioBorne`).
export type ContenuSession = { onglets: OngletSession[]; partage?: { g: number; d: number; r: number } }

export type SessionTravail = { id: number; nom: string; creee: number; onglets: number }

// Nom nettoyé (espaces de bord retirés), ou undefined s'il est vide ou trop long.
export function nomSessionValide(nom: unknown): string | undefined {
  const propre = typeof nom === 'string' ? nom.trim() : ''
  return propre.length > 0 && propre.length <= LONGUEUR_MAX_NOM_SESSION ? propre : undefined
}

const chaine = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

// Lecture défensive (base éditable à la main) : seules les adresses web sont gardées, comme à la restauration de la session
// (ARB-45) ; une vue partagée dont un indice sort de la liste ou qui vise deux fois la même page est écartée.
export function lireContenu(texte: string): ContenuSession {
  let brut: { onglets?: unknown; partage?: { g?: unknown; d?: unknown; r?: unknown } }
  try {
    brut = JSON.parse(texte)
  } catch {
    return { onglets: [] }
  }
  const sources = Array.isArray(brut?.onglets) ? brut.onglets.slice(0, ONGLETS_SESSION_MAX) : []
  // Un onglet écarté ne doit pas décaler la vue partagée : on garde la trace de l'indice d'origine.
  const nouvelIndice = new Map<number, number>()
  const onglets: OngletSession[] = []
  sources.forEach((o: Record<string, unknown> | null, i: number) => {
    // Une adresse trop longue est écartée, jamais coupée : elle ouvrirait une autre page.
    const url = typeof o?.url === 'string' && o.url.length <= 2048 ? o.url : ''
    if (!/^https?:\/\//i.test(url) || !URL.canParse(url)) return
    const espace = chaine(o?.espace, 200)
    const dossier = chaine(o?.dossier, LONGUEUR_MAX_NOM_DOSSIER_ONGLET).trim()
    nouvelIndice.set(i, onglets.length)
    onglets.push({
      url,
      titre: chaine(o?.titre, 300),
      ...(espace ? { espace } : {}),
      ...(o?.epingle === true ? { epingle: true } : {}),
      ...(dossier && o?.epingle !== true ? { dossier } : {})
    })
  })
  const g = nouvelIndice.get(brut?.partage?.g as number)
  const d = nouvelIndice.get(brut?.partage?.d as number)
  const r = Number(brut?.partage?.r)
  return g !== undefined && d !== undefined && g !== d && r >= 0.2 && r <= 0.8
    ? { onglets, partage: { g, d, r } }
    : { onglets }
}

// Espace où rouvrir un onglet : celui du même nom, sinon l'espace affiché (un espace supprimé depuis ne perd pas l'onglet).
export function espaceCible(
  nom: string | undefined,
  espaces: readonly { id: number; nom: string }[],
  affiche: number | null
) {
  return (espaces.find((e) => e.nom === nom && e.id === affiche) ?? espaces.find((e) => e.nom === nom))?.id ?? affiche
}

// Nom libre pour la copie d'une session : « nom (copie) », « nom (copie 2) »… ; la comparaison ignore la casse, comme l'unicité en base.
export function nomDeCopie(nom: string, existants: readonly string[]): string {
  const pris = new Set(existants.map((n) => n.toLowerCase()))
  for (let n = 1; ; n++) {
    const suffixe = n === 1 ? ' (copie)' : ` (copie ${n})`
    const candidat = nom.slice(0, LONGUEUR_MAX_NOM_SESSION - suffixe.length).trimEnd() + suffixe
    if (!pris.has(candidat.toLowerCase())) return candidat
  }
}
