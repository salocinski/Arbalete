import { useEffect, useState } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { ESPACE_PRIVE } from '../../../shared/espacePrive'
import { motifValide, type RegleRoutage } from '../../../shared/routage'
import { useBrowserState } from '../state'
import { Button } from './ui/Button'
import { IconButton } from './ui/IconButton'
import { Input } from './ui/Input'

// Section « Routage des liens » de la page Paramètres (ARB-149) : des règles « motif → espace » décident où s'ouvre un lien venu
// d'une autre application. La première règle active qui correspond l'emporte (l'ordre de la liste est la priorité) ; sans règle,
// le lien s'ouvre dans l'espace affiché. Désactiver une règle la garde sans l'appliquer.
export function RoutageSection() {
  const { workspaces } = useBrowserState()
  const espaces = workspaces.filter((espace) => espace.id !== ESPACE_PRIVE)
  const identifiantsEspaces = workspaces.map((espace) => espace.id).join()
  const [regles, setRegles] = useState<RegleRoutage[]>([])
  const [motif, setMotif] = useState('')
  const [cible, setCible] = useState<number | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  // Un espace choisi puis supprimé retombe sur le premier (le sélecteur affiche alors sa première option).
  const espaceChoisi = espaces.some((espace) => espace.id === cible) ? cible : (espaces[0]?.id ?? null)

  const relire = () =>
    window.arbalete.listRoutingRules().then(
      (liste) => setRegles(liste),
      () => setRegles([])
    )
  // Supprimer un espace supprime ses règles : la liste se relit quand l'ensemble des espaces change.
  useEffect(() => {
    void relire()
  }, [identifiantsEspaces])

  const agir = (action: Promise<unknown>, apres?: () => void) => {
    setErreur(null)
    action
      .then(() => {
        apres?.()
        return relire()
      })
      .catch((e: unknown) =>
        setErreur(
          e instanceof Error ? e.message.replace(/^Error invoking remote method '[^']*': (Error: )?/, '') : 'Échec'
        )
      )
  }
  const nomEspace = (id: number) => espaces.find((espace) => espace.id === id)?.nom ?? 'Espace supprimé'
  const ajouter = () => {
    if (espaceChoisi === null || !motifValide(motif)) return
    agir(window.arbalete.addRoutingRule(motif, espaceChoisi), () => setMotif(''))
  }

  return (
    <>
      <p className="settings-help">
        Un lien ouvert depuis une autre application va dans l’espace de la première règle active qui lui correspond,
        sinon dans l’espace affiché. Motifs : <code>exemple.com</code> (avec ses sous-domaines),{' '}
        <code>*.exemple.com</code> (sous-domaines seulement), <code>exemple.com/chemin</code>. Les liens des pages, et
        les pages déjà ouvertes, ne sont pas déplacés.
      </p>
      <ul className="profiles-list" aria-label="Règles de routage">
        {regles.length === 0 && <li className="palette-vide">Aucune règle</li>}
        {regles.map((regle, index) => (
          <li key={regle.id} className="profiles-row" data-testid="regle-routage">
            <label className="settings-row settings-row--case">
              <input
                type="checkbox"
                checked={regle.actif}
                aria-label={`Activer la règle ${regle.motif}`}
                onChange={(event) => agir(window.arbalete.setRoutingRuleEnabled(regle.id, event.target.checked))}
              />
              <span className="workspace-name">{regle.motif}</span>
              <span className="profiles-count">→ {nomEspace(regle.espace)}</span>
            </label>
            <IconButton
              title={`Monter ${regle.motif}`}
              disabled={index === 0}
              onClick={() => agir(window.arbalete.moveRoutingRule(regle.id, -1))}
            >
              <ArrowUp size={14} />
            </IconButton>
            <IconButton
              title={`Descendre ${regle.motif}`}
              disabled={index === regles.length - 1}
              onClick={() => agir(window.arbalete.moveRoutingRule(regle.id, 1))}
            >
              <ArrowDown size={14} />
            </IconButton>
            <IconButton
              title={`Supprimer ${regle.motif}`}
              onClick={() => agir(window.arbalete.deleteRoutingRule(regle.id))}
            >
              <Trash2 size={14} />
            </IconButton>
          </li>
        ))}
      </ul>
      <Input
        aria-label="Motif de la règle"
        placeholder="exemple.com, *.exemple.com ou exemple.com/chemin"
        value={motif}
        onChange={(event) => setMotif(event.target.value)}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === 'Enter') ajouter()
        }}
      />
      <div className="settings-actions">
        <select
          aria-label="Espace de la règle"
          value={espaceChoisi ?? ''}
          onChange={(event) => setCible(Number(event.target.value))}
        >
          {espaces.map((espace) => (
            <option key={espace.id} value={espace.id}>
              {espace.nom}
            </option>
          ))}
        </select>{' '}
        <Button size="sm" disabled={!motifValide(motif) || espaceChoisi === null} onClick={ajouter}>
          Ajouter la règle
        </Button>
      </div>
      {erreur && (
        <p className="settings-help" role="alert">
          {erreur}
        </p>
      )}
    </>
  )
}
