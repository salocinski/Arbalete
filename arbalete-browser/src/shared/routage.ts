// Routage des liens (ARB-149) : des règles « motif → espace » décident où s'ouvre un lien venu d'une autre application. La règle
// active la plus haute de la liste qui correspond l'emporte (ordre déterministe) ; sans règle, le lien s'ouvre dans l'espace affiché.

export const LONGUEUR_MAX_MOTIF = 200
export const REGLES_MAX = 100

export type RegleRoutage = { id: number; motif: string; espace: number; actif: boolean }

const HOTE = /^(\*\.)?[a-z0-9-]+(\.[a-z0-9-]+)*$/
const CHEMIN = /^\/[^\s?#]*$/

// Motif normalisé (minuscules, sans schéma http(s)), ou undefined s'il est invalide : `exemple.com` (le domaine et ses
// sous-domaines), `*.exemple.com` (ses sous-domaines seulement), `exemple.com/chemin` (les adresses sous ce chemin).
// shortcut: hôtes ASCII seulement (un domaine accentué se saisit en punycode), pas d'expression régulière ni de port.
export function motifValide(texte: unknown): string | undefined {
  if (typeof texte !== 'string') return undefined
  const motif = texte
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
  if (!motif || motif.length > LONGUEUR_MAX_MOTIF) return undefined
  const coupe = motif.indexOf('/')
  const hote = coupe === -1 ? motif : motif.slice(0, coupe)
  const chemin = coupe === -1 ? '' : motif.slice(coupe)
  if (!HOTE.test(hote) || (chemin && !CHEMIN.test(chemin))) return undefined
  return motif
}

// Vrai si l'adresse web (http ou https) correspond au motif ; toute autre adresse, ou un motif invalide, jamais.
export function correspond(motif: string, adresse: string): boolean {
  const propre = motifValide(motif)
  if (!propre || !URL.canParse(adresse)) return false
  const url = new URL(adresse)
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
  const coupe = propre.indexOf('/')
  const hote = coupe === -1 ? propre : propre.slice(0, coupe)
  const chemin = coupe === -1 ? '' : propre.slice(coupe)
  const sousDomaines = hote.startsWith('*.')
  const base = sousDomaines ? hote.slice(2) : hote
  // Un point final (exemple.com.) désigne le même hôte.
  const nom = url.hostname.replace(/\.$/, '')
  const dansDomaine = nom.endsWith(`.${base}`) || (!sousDomaines && nom === base)
  if (!dansDomaine) return false
  if (!chemin) return true
  const sansBarre = chemin.replace(/\/$/, '')
  const page = url.pathname.toLowerCase() // le motif est en minuscules
  return page === sansBarre || page.startsWith(`${sansBarre}/`)
}

// Espace de la première règle active qui correspond, ou null. `regles` est dans l'ordre d'affichage.
export function espaceRoute(regles: readonly RegleRoutage[], adresse: string): number | null {
  return regles.find((regle) => regle.actif && correspond(regle.motif, adresse))?.espace ?? null
}
