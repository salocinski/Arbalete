// Palette de commandes Ctrl+K (ARB-67) : la liste est construite ici, sans accès à Electron ni à la base, puis tenue par le
// processus principal et affichée par la vue de la barre (couche d'overlays, décision 0002).
export type TypePalette = 'onglet' | 'espace' | 'action' | 'favori' | 'historique'

// `cle` est ce que le processus principal retrouve au choix : id d'onglet, adresse ou id d'action. L'interface ne renvoie
// que l'index de la ligne choisie.
export type EntreePalette = { kind: TypePalette; titre: string; detail: string; cle: string }

// `detail` est le raccourci affiché ; vide quand l'action n'en a pas.
// shortcut: pas d'action « archiver » ni « vue partagée » (elles demandent un second onglet ou un choix), ni commandes de page ;
// à ajouter avec leur propre ligne quand le besoin se confirme.
export const ACTIONS_PALETTE = [
  { id: 'nouvel-onglet', titre: 'Nouvel onglet', detail: 'Ctrl T' },
  { id: 'fermer-onglet', titre: "Fermer l'onglet actif", detail: 'Ctrl W' },
  { id: 'epingler-onglet', titre: "Épingler ou désépingler l'onglet actif", detail: '' },
  { id: 'rouvrir-onglet', titre: 'Rouvrir le dernier onglet fermé', detail: 'Ctrl Maj T' },
  { id: 'theme', titre: 'Basculer entre thème clair et sombre', detail: '' },
  { id: 'epingler-barre', titre: 'Épingler ou désépingler la barre latérale', detail: 'Ctrl Maj B' }
] as const

export type ActionPalette = (typeof ACTIONS_PALETTE)[number]['id']

// Plafond par type : la liste reste courte, l'overlay n'a pas de pagination.
export const PALETTE_MAX = { onglet: 6, espace: 4, action: 6, favori: 4, historique: 5 } as const

export type OngletPalette = { id: string; titre: string; url: string; adresse: string }
export type PagePalette = { url: string; titre: string }
export type EspacePalette = { id: number; nom: string }

// Casse et accents ignorés : « ete » trouve « Été ».
const plier = (texte: string) => texte.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const mots = (texte: string) => plier(texte).split(/\s+/).filter(Boolean)
const contientTout = (champs: string, requis: string[]) => {
  const bas = plier(champs)
  return requis.every((mot) => bas.includes(mot))
}
// Pertinence d'un titre : 0 il commence par le texte, 1 un de ses mots le fait, 2 le texte est ailleurs (adresse comprise).
const rang = (titre: string, requis: string[]) => {
  const bas = plier(titre)
  const premier = requis[0] ?? ''
  if (!premier || bas.startsWith(premier)) return 0
  return bas.split(/[\s/.:_-]+/).some((mot) => mot.startsWith(premier)) ? 1 : 2
}
// Tri stable : à pertinence égale, l'ordre d'origine (récence) est gardé.
const classer = <T>(liste: T[], titre: (element: T) => string, requis: string[]) =>
  liste
    .map((element, index) => ({ element, index, note: rang(titre(element), requis) }))
    .sort((a, b) => a.note - b.note || a.index - b.index)
    .map(({ element }) => element)

// Chaque mot du texte doit se trouver dans le titre ou l'adresse (casse et accents ignorés). Ordre : onglets ouverts, espaces,
// actions, favoris, historique, chaque groupe classé par pertinence. Un favori ou une page déjà ouverte dans un onglet n'est
// pas répété. Sans texte : onglets et actions seulement.
// shortcut: le repli des accents s'applique à la palette seule (rechercherPages, côté historique, ne le fait pas, ses pages
// sont donc filtrées ici sans que la requête SQL les rende) ; pas de tolérance aux fautes de frappe, à ajouter si besoin.
export function construirePalette(
  texte: string,
  onglets: OngletPalette[],
  favoris: PagePalette[],
  historique: PagePalette[],
  espaces: EspacePalette[] = []
): EntreePalette[] {
  const requis = mots(texte)
  const trouve = (titre: string, url: string) => contientTout(`${titre} ${url}`, requis)
  const ouverts = new Set(onglets.map((onglet) => onglet.adresse))
  const dejaVu = new Set<string>()
  const pages = (liste: PagePalette[], kind: 'favori' | 'historique'): EntreePalette[] =>
    classer(
      liste.filter((page) => trouve(page.titre, page.url) && !ouverts.has(page.url) && !dejaVu.has(page.url)),
      (page) => page.titre || page.url,
      requis
    )
      .slice(0, PALETTE_MAX[kind])
      .map((page) => {
        dejaVu.add(page.url)
        return { kind, titre: page.titre || page.url, detail: page.url, cle: page.url }
      })

  const entreesOnglets = classer(
    onglets.filter((onglet) => trouve(onglet.titre, onglet.url)),
    (onglet) => onglet.titre || onglet.url,
    requis
  )
    .slice(0, PALETTE_MAX.onglet)
    .map((onglet): EntreePalette => ({
      kind: 'onglet',
      titre: onglet.titre || onglet.url,
      detail: onglet.url,
      cle: onglet.id
    }))
  const entreesEspaces = classer(
    espaces.filter(
      (espace) =>
        contientTout(espace.nom, requis) || (requis[0] === 'espace' && contientTout(espace.nom, requis.slice(1)))
    ),
    (espace) => espace.nom,
    requis
  )
    .slice(0, PALETTE_MAX.espace)
    .map((espace): EntreePalette => ({ kind: 'espace', titre: espace.nom, detail: 'Espace', cle: String(espace.id) }))
  const entreesActions = classer(
    ACTIONS_PALETTE.filter((action) => contientTout(action.titre, requis)),
    (action) => action.titre,
    requis
  )
    .slice(0, PALETTE_MAX.action)
    .map((action): EntreePalette => ({ kind: 'action', titre: action.titre, detail: action.detail, cle: action.id }))
  if (!requis.length) return [...entreesOnglets, ...entreesActions]
  return [
    ...entreesOnglets,
    ...entreesEspaces,
    ...entreesActions,
    ...pages(favoris, 'favori'),
    ...pages(historique, 'historique')
  ]
}
