import type { DatabaseSync } from 'node:sqlite'
import { PROFIL_PRINCIPAL } from '../../shared/profils.ts'
import { lirePreference } from './preferences.ts'

// Sites autorisés à ouvrir des pop-ups sans geste de l'utilisateur (ARB-108), dans la table `etat` sous `pref.popup.<hôte>` :
// pas de migration. shortcut: une ligne par hôte, jamais purgée ; le choix se retire depuis le panneau des permissions (ARB-169).
const PREFIXE = 'popup.'

export function popupsAutorises(db: DatabaseSync, hote: string): boolean {
  return lirePreference(db, PREFIXE + hote) === 'autorise'
}

export function autoriserPopups(db: DatabaseSync, hote: string): void {
  db.prepare('INSERT OR REPLACE INTO etat (cle, valeur) VALUES (?, ?)').run(`pref.${PREFIXE}${hote}`, 'autorise')
}

// Retire l'autorisation d'une clé d'hôte (`hotePourProfil`) : la page redevient limitée aux ouvertures faites par un geste.
export function retirerPopups(db: DatabaseSync, cle: string): void {
  db.prepare('DELETE FROM etat WHERE cle = ?').run(`pref.${PREFIXE}${cle}`)
}

// Hôtes autorisés pour un profil (ARB-169) : clé `<hôte>` pour le profil principal, `<id>@<hôte>` pour les autres. Triés.
export function listerPopupsAutorises(db: DatabaseSync, profil: number): string[] {
  const lignes = db
    .prepare('SELECT cle FROM etat WHERE cle LIKE ? AND valeur = ?')
    .all(`pref.${PREFIXE}%`, 'autorise') as { cle: string }[]
  const hotes: string[] = []
  for (const { cle } of lignes) {
    const reste = cle.slice(`pref.${PREFIXE}`.length)
    const prefixe = /^(\d+)@(.+)$/.exec(reste)
    if ((prefixe ? Number(prefixe[1]) : PROFIL_PRINCIPAL) === profil) hotes.push(prefixe ? prefixe[2] : reste)
  }
  return hotes.sort()
}
