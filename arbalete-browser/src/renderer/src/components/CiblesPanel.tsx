import { useEffect, useState } from 'react'
import { ArrowLeft, Camera, Download, ExternalLink, Link, Pencil, StickyNote, Trash2 } from 'lucide-react'
import {
  LONGUEUR_MAX_NOM_CIBLE,
  LONGUEUR_MAX_NOTE,
  nomCibleValide,
  noteValide,
  type Cible,
  type ElementCible
} from '../../../shared/cibles'
import { Button } from './ui/Button'
import { IconButton } from './ui/IconButton'
import { Input } from './ui/Input'
import { Modal } from './ui/Modal'

type Action = { kind: 'renommer'; id: number } | { kind: 'supprimer'; id: number }

// Panneau des cibles (ARB-158) : modale de la couche d'overlays, sur le modèle des sessions de travail. La liste montre les
// cibles ; en ouvrir une montre ses éléments (liens, notes, captures) et de quoi y ajouter la page de l'onglet actif, une capture
// de cette page ou une note. L'adresse et la capture viennent du processus principal, pas de cette interface.
export function CiblesPanel({ onClose }: { onClose: () => void }) {
  const [cibles, setCibles] = useState<Cible[] | null>(null)
  const [ouverte, setOuverte] = useState<Cible | null>(null)
  const [elements, setElements] = useState<ElementCible[]>([])
  const [action, setAction] = useState<Action | null>(null)
  const [nom, setNom] = useState('')
  const [nouveau, setNouveau] = useState('')
  const [note, setNote] = useState('')
  // Note en cours de modification (ARB-168) : son id et le texte saisi.
  const [edition, setEdition] = useState<{ id: number; texte: string } | null>(null)
  const [erreur, setErreur] = useState<string | null>(null)
  const [occupe, setOccupe] = useState(false)

  // Les éléments de la cible ouverte se relisent à l'ouverture et après chaque action ; la réponse d'une cible quittée est ignorée.
  const [version, setVersion] = useState(0)
  useEffect(() => {
    if (!ouverte) return
    let actuel = true
    window.arbalete.listTargetItems(ouverte.id).then(
      (liste) => actuel && setElements(liste),
      () => actuel && setElements([])
    )
    return () => {
      actuel = false
    }
  }, [ouverte, version])
  const relire = () => {
    setVersion((n) => n + 1)
    return window.arbalete.listTargets().then(setCibles, () => setCibles([]))
  }
  useEffect(() => {
    void relire()
  }, [])

  // Une action à la fois : un double-clic ne doit pas ajouter ou créer deux fois.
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
      .finally(() => setOccupe(false))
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
  const ouvrir = (cible: Cible) => {
    setEdition(null)
    setOuverte(cible)
    setElements([])
    setErreur(null)
  }

  if (ouverte) {
    const ajouter = (type: 'lien' | 'capture') => lancer(() => window.arbalete.addTargetItem(ouverte.id, type))
    return (
      <Modal className="profiles-modal" label={`Cible ${ouverte.nom}`} onClose={onClose}>
        <div className="color-modal-title">
          <IconButton
            title="Retour aux cibles"
            onClick={() => {
              setOuverte(null)
              setErreur(null)
            }}
          >
            <ArrowLeft size={14} />
          </IconButton>{' '}
          {ouverte.nom}
        </div>
        <ul className="profiles-list" aria-label="Éléments de la cible">
          {elements.length === 0 && <li className="palette-vide">Cible vide</li>}
          {elements.map((e) => (
            <li key={e.id} className="profiles-row cible-element" data-testid="cible-element" data-type={e.type}>
              {edition?.id === e.id ? (
                <Input
                  autoFocus
                  value={edition.texte}
                  maxLength={LONGUEUR_MAX_NOTE}
                  aria-label="Texte de la note"
                  onChange={(event) => setEdition({ id: e.id, texte: event.target.value })}
                  onKeyDown={touches(
                    () =>
                      noteValide(edition.texte) &&
                      lancer(
                        () => window.arbalete.updateTargetNote(e.id, edition.texte),
                        () => setEdition(null)
                      ),
                    () => setEdition(null)
                  )}
                />
              ) : (
                <span className="workspace-name">{e.type === 'note' ? e.texte : e.titre}</span>
              )}
              {e.type === 'note' && edition?.id !== e.id && (
                <IconButton title="Modifier la note" onClick={() => setEdition({ id: e.id, texte: e.texte ?? '' })}>
                  <Pencil size={14} />
                </IconButton>
              )}
              {e.image && <img className="cible-vignette" src={e.image} alt={`Capture de ${e.titre}`} />}
              {e.url && (
                <IconButton
                  title={`Ouvrir la page ${e.titre}`}
                  onClick={() =>
                    lancer(
                      () => window.arbalete.openTargetItem(e.id),
                      () => onClose()
                    )
                  }
                >
                  <ExternalLink size={14} />
                </IconButton>
              )}
              <IconButton
                title="Retirer de la cible"
                onClick={() => lancer(() => window.arbalete.removeTargetItem(e.id))}
              >
                <Trash2 size={14} />
              </IconButton>
            </li>
          ))}
        </ul>
        <div className="profiles-row">
          <Button size="sm" onClick={() => ajouter('lien')}>
            <Link size={14} /> Ajouter la page
          </Button>
          <Button size="sm" onClick={() => ajouter('capture')}>
            <Camera size={14} /> Capturer la page
          </Button>
          <Button size="sm" onClick={() => lancer(() => window.arbalete.exportTarget(ouverte.id))}>
            <Download size={14} /> Exporter
          </Button>
        </div>
        <Input
          value={note}
          maxLength={LONGUEUR_MAX_NOTE}
          aria-label="Nouvelle note"
          placeholder="Note"
          onChange={(event) => setNote(event.target.value)}
          onKeyDown={touches(
            () =>
              noteValide(note) &&
              lancer(
                () => window.arbalete.addTargetItem(ouverte.id, 'note', note),
                () => setNote('')
              ),
            () => setNote('')
          )}
        />
        <Button
          size="sm"
          disabled={!noteValide(note)}
          onClick={() =>
            lancer(
              () => window.arbalete.addTargetItem(ouverte.id, 'note', note),
              () => setNote('')
            )
          }
        >
          <StickyNote size={14} /> Ajouter la note
        </Button>
        {erreur && (
          <div role="alert" className="profiles-error">
            {erreur}
          </div>
        )}
      </Modal>
    )
  }

  const jour = (creee: number) => new Date(creee).toLocaleDateString('fr-FR')
  return (
    <Modal className="profiles-modal" label="Cibles" onClose={onClose}>
      <div className="color-modal-title">Cibles</div>
      <ul className="profiles-list" aria-label="Cibles enregistrées">
        {cibles?.length === 0 && <li className="palette-vide">Aucune cible</li>}
        {cibles?.map((cible) => {
          if (action?.kind === 'supprimer' && action.id === cible.id)
            return (
              <li key={cible.id} className="profiles-row profiles-row--confirm">
                <span className="workspace-confirm-text">Supprimer « {cible.nom} » et son contenu ?</span>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => lancer(() => window.arbalete.deleteTarget(cible.id), terminer)}
                >
                  Supprimer
                </Button>
                <Button size="sm" onClick={terminer}>
                  Annuler
                </Button>
              </li>
            )
          if (action?.kind === 'renommer' && action.id === cible.id)
            return (
              <li key={cible.id} className="profiles-row">
                <Input
                  autoFocus
                  value={nom}
                  maxLength={LONGUEUR_MAX_NOM_CIBLE}
                  aria-label="Nouveau nom de la cible"
                  onChange={(event) => setNom(event.target.value)}
                  onKeyDown={touches(
                    () => nomCibleValide(nom) && lancer(() => window.arbalete.renameTarget(cible.id, nom), terminer),
                    terminer
                  )}
                />
              </li>
            )
          return (
            <li key={cible.id} className="profiles-row">
              <button className="workspace-choice" data-testid="cible" onClick={() => ouvrir(cible)}>
                <span className="workspace-name">{cible.nom}</span>
                <span className="profiles-count">
                  {cible.elements} élément(s) · {jour(cible.creee)}
                </span>
              </button>
              <IconButton
                title={`Renommer ${cible.nom}`}
                onClick={() => {
                  setNom(cible.nom)
                  setAction({ kind: 'renommer', id: cible.id })
                }}
              >
                <Pencil size={14} />
              </IconButton>
              <IconButton
                title={`Supprimer ${cible.nom}`}
                onClick={() => setAction({ kind: 'supprimer', id: cible.id })}
              >
                <Trash2 size={14} />
              </IconButton>
            </li>
          )
        })}
      </ul>
      <Input
        value={nouveau}
        maxLength={LONGUEUR_MAX_NOM_CIBLE}
        aria-label="Nom de la nouvelle cible"
        placeholder="Nom de la cible"
        onChange={(event) => setNouveau(event.target.value)}
        onKeyDown={touches(
          () =>
            nomCibleValide(nouveau) &&
            lancer(
              () => window.arbalete.createTarget(nouveau),
              () => setNouveau('')
            ),
          () => setNouveau('')
        )}
      />
      <Button
        size="sm"
        disabled={!nomCibleValide(nouveau)}
        onClick={() =>
          lancer(
            () => window.arbalete.createTarget(nouveau),
            () => setNouveau('')
          )
        }
      >
        Créer la cible
      </Button>
      {erreur && (
        <div role="alert" className="profiles-error">
          {erreur}
        </div>
      )}
    </Modal>
  )
}
