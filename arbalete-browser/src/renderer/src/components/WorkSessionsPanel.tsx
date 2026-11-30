import { useEffect, useState } from 'react'
import { Copy, Pencil, Trash2 } from 'lucide-react'
import { LONGUEUR_MAX_NOM_SESSION, nomSessionValide, type SessionTravail } from '../../../shared/sessionsTravail'
import { Button } from './ui/Button'
import { IconButton } from './ui/IconButton'
import { Input } from './ui/Input'
import { Modal } from './ui/Modal'

type Action = { kind: 'renommer'; id: number } | { kind: 'supprimer'; id: number }

// Panneau des sessions de travail (ARB-154) : modale de la couche d'overlays, sur le modèle des profils. Un clic sur une session
// rouvre ses onglets en plus de ceux déjà ouverts ; le champ du bas enregistre les onglets ouverts sous un nouveau nom (un nom
// pris est refusé par le processus principal, l'erreur s'affiche ici) ; renommer, dupliquer et supprimer ne touchent qu'une ligne.
export function WorkSessionsPanel({ onClose }: { onClose: () => void }) {
  const [sessions, setSessions] = useState<SessionTravail[] | null>(null)
  const [action, setAction] = useState<Action | null>(null)
  const [nom, setNom] = useState('')
  const [nouveau, setNouveau] = useState('')
  const [erreur, setErreur] = useState<string | null>(null)

  const relire = () =>
    window.arbalete.listWorkSessions().then(
      (liste) => setSessions(liste),
      () => setSessions([])
    )
  useEffect(() => {
    void relire()
  }, [])

  // Une action à la fois : un double-clic ne doit pas enregistrer ou dupliquer deux fois.
  const [occupe, setOccupe] = useState(false)
  const lancer = (demarrer: () => Promise<unknown>, apres?: () => void) => {
    if (occupe) return
    setOccupe(true)
    setErreur(null)
    demarrer()
      .then(() => {
        apres?.()
        return relire()
      })
      .catch((e: unknown) => setErreur(e instanceof Error ? e.message : 'Action impossible'))
      .finally(() => {
        setOccupe(false)
      })
  }
  const terminer = () => {
    setAction(null)
    setNom('')
  }
  const touches = (valider: () => void, annuler: () => void) => (event: React.KeyboardEvent) => {
    event.stopPropagation()
    if (event.key === 'Enter') valider()
    if (event.key === 'Escape') annuler()
  }
  const jour = (creee: number) => new Date(creee).toLocaleDateString('fr-FR')

  return (
    <Modal className="profiles-modal" label="Sessions de travail" onClose={onClose}>
      <div className="color-modal-title">Sessions de travail</div>
      <ul className="profiles-list" aria-label="Sessions enregistrées">
        {sessions?.length === 0 && <li className="palette-vide">Aucune session enregistrée</li>}
        {sessions?.map((session) => {
          if (action?.kind === 'supprimer' && action.id === session.id)
            return (
              <li key={session.id} className="profiles-row profiles-row--confirm">
                <span className="workspace-confirm-text">Supprimer « {session.nom} » ?</span>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => lancer(() => window.arbalete.deleteWorkSession(session.id), terminer)}
                >
                  Supprimer
                </Button>
                <Button size="sm" onClick={terminer}>
                  Annuler
                </Button>
              </li>
            )
          if (action?.kind === 'renommer' && action.id === session.id)
            return (
              <li key={session.id} className="profiles-row">
                <Input
                  autoFocus
                  value={nom}
                  maxLength={LONGUEUR_MAX_NOM_SESSION}
                  aria-label="Nouveau nom de la session"
                  onChange={(event) => setNom(event.target.value)}
                  onKeyDown={touches(
                    () =>
                      nomSessionValide(nom) &&
                      lancer(() => window.arbalete.renameWorkSession(session.id, nom), terminer),
                    terminer
                  )}
                />
              </li>
            )
          return (
            <li key={session.id} className="profiles-row">
              <button
                className="workspace-choice"
                data-testid="session-travail"
                onClick={() => lancer(() => window.arbalete.restoreWorkSession(session.id))}
              >
                <span className="workspace-name">{session.nom}</span>
                <span className="profiles-count">
                  {session.onglets} onglet(s) · {jour(session.creee)}
                </span>
              </button>
              <IconButton
                title={`Renommer ${session.nom}`}
                onClick={() => {
                  setNom(session.nom)
                  setAction({ kind: 'renommer', id: session.id })
                }}
              >
                <Pencil size={14} />
              </IconButton>
              <IconButton
                title={`Dupliquer ${session.nom}`}
                onClick={() => lancer(() => window.arbalete.duplicateWorkSession(session.id))}
              >
                <Copy size={14} />
              </IconButton>
              <IconButton
                title={`Supprimer ${session.nom}`}
                onClick={() => setAction({ kind: 'supprimer', id: session.id })}
              >
                <Trash2 size={14} />
              </IconButton>
            </li>
          )
        })}
      </ul>
      <Input
        value={nouveau}
        maxLength={LONGUEUR_MAX_NOM_SESSION}
        aria-label="Nom de la nouvelle session"
        placeholder="Nom de la session"
        onChange={(event) => setNouveau(event.target.value)}
        onKeyDown={touches(
          () =>
            nomSessionValide(nouveau) &&
            lancer(
              () => window.arbalete.saveWorkSession(nouveau),
              () => setNouveau('')
            ),
          () => setNouveau('')
        )}
      />
      <Button
        size="sm"
        disabled={!nomSessionValide(nouveau)}
        onClick={() =>
          lancer(
            () => window.arbalete.saveWorkSession(nouveau),
            () => setNouveau('')
          )
        }
      >
        Enregistrer les onglets ouverts
      </Button>
      {erreur && (
        <div role="alert" className="profiles-error">
          {erreur}
        </div>
      )}
    </Modal>
  )
}
