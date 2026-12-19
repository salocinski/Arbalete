import { isAbsolute, join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

// Protocole de l'interface empaquetée (ARB-138) : out/renderer est servi sous arbalete://interface/ et non en file://,
// ce qui permet de couper le fuse GrantFileProtocolExtraPrivileges. Seule la session par défaut le sert (protocol.handle) ;
// les pages web n'y accèdent jamais (cadreAutorise et navigationAutorisee refusent ce schéma).
export const SCHEMA_INTERFACE = 'arbalete'
export const HOTE_INTERFACE = 'interface'
export const PAGE_INTERFACE = `${SCHEMA_INTERFACE}://${HOTE_INTERFACE}/index.html`

// Seule la page d'accueil de l'interface (index.html, avec ou sans ?vue=) est l'interface : ses ressources n'ont pas le droit
// de piloter l'IPC.
export function estAdresseInterface(url: string): boolean {
  if (!URL.canParse(url)) return false
  const a = new URL(url)
  return a.protocol === `${SCHEMA_INTERFACE}:` && a.host === HOTE_INTERFACE && a.pathname === '/index.html'
}

// Fichier de `racine` demandé par une adresse arbalete://interface/..., ou null (autre hôte, chemin qui sort de la racine).
export function cheminInterface(url: string, racine: string): string | null {
  if (!URL.canParse(url)) return null
  const a = new URL(url)
  if (a.protocol !== `${SCHEMA_INTERFACE}:` || a.host !== HOTE_INTERFACE) return null
  let chemin: string
  try {
    chemin = decodeURIComponent(a.pathname)
  } catch {
    return null
  }
  if (chemin.includes('\\') || chemin.includes('\0')) return null
  const cible = resolve(join(racine, chemin === '/' ? 'index.html' : chemin))
  const rel = relative(resolve(racine), cible)
  return rel === '' || rel.startsWith('..') || isAbsolute(rel) ? null : cible
}

type Protocole = {
  handle: (schema: string, gestionnaire: (requete: { url: string }) => Promise<Response> | Response) => void
}

// Branche le service des fichiers (après app.whenReady). `lire` = net.fetch d'Electron, injecté pour les tests.
export function servirInterface(protocole: Protocole, racine: string, lire: (url: string) => Promise<Response>) {
  protocole.handle(SCHEMA_INTERFACE, (requete) => {
    const chemin = cheminInterface(requete.url, racine)
    return chemin ? lire(pathToFileURL(chemin).href) : new Response('Introuvable', { status: 404 })
  })
}
