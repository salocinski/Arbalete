import { Columns2, ExternalLink, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { PeekInfo } from '../../../shared/types'
import { IconButton } from '../components/ui/IconButton'
import { useSettings, useTheme } from '../state'

// Document de la vue native de la barre d'actions de l'aperçu de lien (?vue=peek, ARB-147), au-dessus de la page du lien.
// Le titre et l'hôte viennent du processus principal ; Échap ferme (la page du lien a son propre écouteur).
export function PeekView() {
  useTheme()
  useSettings()
  const [info, setInfo] = useState<PeekInfo | null>(null)

  useEffect(() => {
    document.documentElement.classList.add('vue-peek')
    return window.arbalete.onPeekInfo(setInfo)
  }, [])

  return (
    <div
      className="peek-bar"
      role="toolbar"
      aria-label="Aperçu du lien"
      onKeyDown={(event) => {
        if (event.key === 'Escape') void window.arbalete.peekAction('fermer')
      }}
    >
      <span className="peek-title" title={info?.titre}>
        {info?.hote ? `${info.hote} · ${info.titre || 'Chargement…'}` : 'Chargement…'}
      </span>
      <IconButton title="Ouvrir dans un onglet" onClick={() => void window.arbalete.peekAction('onglet')}>
        <ExternalLink size={16} />
      </IconButton>
      <IconButton title="Vue partagée avec l’onglet actif" onClick={() => void window.arbalete.peekAction('partage')}>
        <Columns2 size={16} />
      </IconButton>
      <IconButton title="Fermer (Échap)" onClick={() => void window.arbalete.peekAction('fermer')}>
        <X size={16} />
      </IconButton>
    </div>
  )
}
