import type { Espace } from './espaces'
import type { Profil } from './profils'
import type { Extension } from './extensions'
import type { ActionDossier, Reglages } from './reglages'
import type { ChoixMoteur } from './moteurs'
import type { Telechargement } from './telechargements'
import type { EntreeMenuPage, MenuPage } from './menuPage'
import type { ActionOnglet } from './menuOnglet'
import type { EntreePalette } from './palette'
import type { ListeFavoris } from './favoris'
import type { EtatMiseAJour } from './miseAJour'
import type { DossierOnglet } from './dossiersOnglets'
import type { ChoixSite, DemandePermission, PermissionSite, ReponsePermission, SitePermissions } from './permissions'
import type { ElementArchive } from './archivage'
import type { SessionTravail } from './sessionsTravail'
import type { Cible, ElementCible, TypeElement } from './cibles'
import type { RegleRoutage } from './routage'
import type { MemoireOnglets } from './veille'
import type { PeriodeEffacement, TypeEffacement, VisiteHistorique } from './historique'

export type BrowserTab = {
  id: string
  title: string
  url: string
  isLoading: boolean
  canGoBack: boolean
  canGoForward: boolean
  favicon?: string
  // États visuels de l'onglet (ARB-124).
  pinned?: boolean // épinglé par le menu de l'onglet (ARB-41), écrit dans la session et gardé en tête de liste (ARB-64)
  folder?: number // id du dossier d'onglets qui le contient (ARB-69), jamais pour un onglet épinglé
  audible?: boolean
  muted?: boolean
  error?: boolean
}

export type BrowserState = {
  // Onglets de l'espace actif seulement (ARB-61) ; ceux des autres espaces restent ouverts, masqués.
  tabs: BrowserTab[]
  activeTabId: string | null
  // Espaces de travail dans leur ordre et id de l'actif (ARB-61) ; vides et null si la base est indisponible.
  workspaces: Espace[]
  // Profils de navigation (ARB-143), le principal en premier : `Espace.profil` en désigne un ; le profil actif est celui de
  // l'espace affiché. Vide si la base est indisponible.
  profiles: Profil[]
  activeWorkspaceId: number | null
  // Extensions Chrome (ARB-144) : celles du profil de l'espace affiché, et le réglage maître (faux par défaut ; un changement
  // ne s'applique qu'au redémarrage).
  extensions: Extension[]
  extensionsActif: boolean
  // Partition de la session du profil affiché pour `<browser-action-list>` (ARB-160) : '_self' = session par défaut, celle de l'interface.
  extensionsPartition: string
  // La page de l'onglet actif est un favori (ARB-47) : faux pour une page hors du web (adresse non enregistrable).
  favorite: boolean
  // Grille de favoris en haut de la barre latérale (ARB-49) : les 8 premiers favoris, adresse d'historique et titre.
  favorites: { url: string; title: string }[]
  // Pop-ups bloquées sur la page de l'onglet actif, sans geste de l'utilisateur (ARB-108) ; 0 : rien à signaler.
  popupsBloquees: number
  // Permissions accordées à la page de l'onglet actif depuis son chargement (ARB-145) : l'icône d'usage de la barre d'adresse.
  permissionsUtilisees: PermissionSite[]
  // Dossiers d'onglets de l'espace affiché (ARB-69), dans l'ordre de création.
  folders: DossierOnglet[]
  // Vue partagée (ARB-72) : ids des deux onglets côte à côte (gauche, droite) dans l'espace affiché, sinon null.
  split: [string, string] | null
  // Part de la page de gauche en vue partagée, entre 0,2 et 0,8 (ARB-148).
  splitRatio: number
}

// Barre latérale (ARB-33, ARB-123) : masquée par défaut, ouverte par-dessus la page au survol du bord gauche ;
// épinglée, elle reste ouverte et la page lui laisse sa place, étendue (width) ou compacte (icônes seules).
export type SidebarState = {
  open: boolean
  pinned: boolean
  compact: boolean
  width: number
}

export type SidebarAction = 'open' | 'hide' | 'toggle-pin' | 'toggle-compact'

export type ThemeChoice = 'system' | 'dark' | 'light'

// Ce qu'un import de données (ARB-79, ARB-146) a ajouté : favoris, pages d'historique (nouvelles ou complétées), espaces,
// profils, permissions de site, éléments d'archive (archive et onglets ouverts du fichier) ; `reglages` vrai si le fichier
// en portait. `conflits` : permissions déjà réglées autrement, gardées telles quelles.
export interface BilanImport {
  favoris: number
  pages: number
  espaces: number
  profils: number
  permissions: number
  archive: number
  conflits: number
  reglages: boolean
}

// Aperçu d'un fichier de sauvegarde avant restauration (ARB-146) : ce que l'import ajouterait (`ajouts`, calculé par un essai
// annulé), si le fichier est une sauvegarde complète et à quelle date il a été fait (0 si inconnue).
export interface ApercuImport {
  ajouts: BilanImport
  complet: boolean
  exporteLe: number
}

// Ce qu'un export a écrit (ARB-79, ARB-146) ; les champs de la sauvegarde complète valent 0 pour un export simple.
export interface BilanExport {
  favoris: number
  pages: number
  profils: number
  permissions: number
  archive: number
}

// Réponse à l'invite de restauration qui suit un arrêt forcé (ARB-46).
export type RestoreAnswer = 'restore' | 'dismiss'

// Incident de la base à l'ouverture (ARB-119) : illisible et mise de côté sous le nom backup, plus récente que cette
// version d'Arbalète, ou indisponible. Dans les deux derniers cas, rien n'est conservé pendant la session.
export type DataIncident =
  { kind: 'corrupted'; backup: string; restored: boolean } | { kind: 'newer' } | { kind: 'unavailable' }

// Suggestions de la barre d'adresse (ARB-53) : une ligne est ce que ferait Entrée (chercher ou aller à l'adresse) ou une
// page déjà visitée. `selection` vaut -1 tant qu'aucune ligne n'est choisie aux flèches ; `anchor` est le champ, en
// coordonnées de la fenêtre, sous lequel la liste s'affiche.
export type Suggestion = { kind: 'recherche' | 'adresse' | 'historique'; titre: string; url: string }
export type SuggestionsState = {
  items: Suggestion[]
  selection: number
  anchor: { x: number; y: number; width: number; height: number }
}

// Résultat de la recherche dans la page (ARB-70) : rang du résultat actif (1 à total, 0 sans résultat) et nombre total.
export type FindResult = { active: number; total: number }

// Peek (ARB-147) : titre et hôte de la page d'aperçu, poussés à la vue de sa barre.
export type PeekInfo = { titre: string; hote: string }
export type ActionPeek = 'fermer' | 'onglet' | 'partage'

export type BrowserAPI = {
  getState: () => Promise<BrowserState>
  createTab: (url?: string) => Promise<string>
  closeTab: (id: string) => Promise<void>
  tabAction: (id: string, action: ActionOnglet) => Promise<void>
  moveTab: (id: string, index: number) => Promise<void>
  // Dossiers d'onglets (ARB-69), dans l'espace affiché. `createTabFolder` renvoie l'id du dossier créé ; `setTabFolder` range
  // un onglet non épinglé de l'espace dans un dossier, ou le remet à la racine avec null ; supprimer un dossier garde ses onglets.
  createTabFolder: () => Promise<number | null>
  renameTabFolder: (id: number, nom: string) => Promise<void>
  toggleTabFolder: (id: number) => Promise<void>
  deleteTabFolder: (id: number) => Promise<void>
  setTabFolder: (tabId: string, dossier: number | null) => Promise<void>
  activateTab: (id: string) => Promise<void>
  navigate: (url: string) => Promise<void>
  goBack: () => Promise<void>
  goForward: () => Promise<void>
  reload: () => Promise<void>
  setSplitRatio: (ratio: number) => void
  setContentBounds: (bounds: { x: number; y: number; width: number; height: number }) => void
  getSystemTheme: () => Promise<'dark' | 'light'>
  onSystemTheme: (callback: (theme: 'dark' | 'light') => void) => () => void
  onState: (callback: (state: BrowserState) => void) => () => void
  getSidebar: () => Promise<SidebarState>
  setSidebar: (action: SidebarAction) => Promise<void>
  onSidebar: (callback: (state: SidebarState) => void) => () => void
  // Largeur de la barre étendue (ARB-123) : bornée côté processus principal, conservée au redémarrage.
  setSidebarWidth: (width: number) => Promise<void>
  // Couche d'overlays (ARB-39) : vrai tant que la vue de la barre couvre la fenêtre pour un menu ou une palette. Seule
  // la vue de la barre peut l'ouvrir ou le fermer ; le processus principal le ferme aussi (Échap, raccourci, focus perdu).
  getOverlay: () => Promise<boolean>
  setOverlay: (open: boolean) => Promise<void>
  onOverlay: (callback: (open: boolean) => void) => () => void
  // Permissions de site (ARB-15) : le processus principal tient l'invite en cours (null : aucune) et la diffuse ; la vue de la
  // barre l'affiche en modale et ne renvoie que la réponse, mémorisée pour le site. Fermer l'overlay sans répondre refuse sans mémoriser.
  getPermissionRequest: () => Promise<DemandePermission | null>
  onPermissionRequest: (callback: (demande: DemandePermission | null) => void) => () => void
  answerPermission: (reponse: ReponsePermission) => Promise<void>
  // Suggestions de la barre d'adresse (ARB-53). Le champ de la fenêtre garde le clavier : il envoie le texte (`suggest`) et
  // les flèches (`moveSuggestion`), le processus principal tient la liste, ouvre l'overlay et la diffuse à la vue de la
  // barre, qui l'affiche. Un texte vide ou `closeSuggestions` ferme la liste ; `chooseSuggestion` ouvre la ligne donnée
  // (clic) ou la ligne choisie aux flèches (Entrée) ; faux si aucune ligne n'a été ouverte.
  suggest: (text: string, anchor: { x: number; y: number; width: number; height: number }) => Promise<void>
  moveSuggestion: (step: 1 | -1) => Promise<void>
  chooseSuggestion: (index?: number) => Promise<boolean>
  closeSuggestions: () => Promise<void>
  getSuggestions: () => Promise<SuggestionsState | null>
  onSuggestions: (callback: (state: SuggestionsState | null) => void) => () => void
  // Menu contextuel des pages (ARB-40) : le processus principal le décide et l'ouvre au clic droit dans la page ; la vue de
  // la barre l'affiche et ne renvoie que l'entrée choisie (`pageMenuAction`), qui ferme l'overlay.
  getPageMenu: () => Promise<MenuPage | null>
  onPageMenu: (callback: (menu: MenuPage | null) => void) => () => void
  pageMenuAction: (entree: EntreeMenuPage) => Promise<void>
  // Palette de commandes Ctrl+K (ARB-67) : le processus principal l'ouvre au raccourci (ou à `openPalette`, bouton « Rechercher »),
  // garde les lignes proposées et les diffuse (null : fermée) ; le champ de la vue de la barre envoie son texte
  // (`searchPalette`) et l'index de la ligne choisie (`choosePalette`), qui ferme l'overlay et agit. Index hors liste : sans effet.
  getPalette: () => Promise<EntreePalette[] | null>
  onPalette: (callback: (lignes: EntreePalette[] | null) => void) => () => void
  // Ctrl+H (ARB-165) : le processus principal ouvre l'overlay et tient ce drapeau, la vue de la barre affiche le panneau Historique.
  getHistoryPanel: () => Promise<boolean>
  onHistoryPanel: (callback: (ouvert: boolean) => void) => () => void
  openPalette: () => Promise<void>
  searchPalette: (text: string) => Promise<void>
  choosePalette: (index: number, cle: string) => Promise<void>
  // Panneau Historique (ARB-52) : visites les plus récentes d'abord, filtrées par le texte (mots dans l'adresse ou le titre).
  // `openHistoryPage` ouvre une page déjà visitée dans un nouvel onglet et ferme l'overlay ; une adresse inconnue est refusée.
  // Seule la vue de la barre, qui affiche le panneau, les appelle.
  searchHistory: (text: string) => Promise<VisiteHistorique[]>
  openHistoryPage: (url: string) => Promise<void>
  // Supprime une ligne du panneau (ARB-166) : les visites de la page ce jour-là (heure locale de `date`), pas les autres jours.
  deleteHistoryEntry: (url: string, date: number) => Promise<void>
  // Effacement (ARB-54) : l'historique depuis la période choisie ; cookies et cache, en entier. Période et types hors listes refusés.
  clearBrowsingData: (period: PeriodeEffacement, types: TypeEffacement[]) => Promise<void>
  // Recherche dans la page (ARB-70), pilotée par la seule vue de la recherche. `next` : continuer la recherche en cours
  // (Entrée) plutôt que la recommencer (frappe) ; `forward` faux remonte. Un texte vide efface les résultats.
  findInPage: (text: string, forward: boolean, next: boolean) => Promise<void>
  closeFind: () => Promise<void>
  onFindResult: (callback: (result: FindResult) => void) => () => void
  // Le champ reprend le clavier et sélectionne son texte (Ctrl+F sur une recherche ouverte). `reopened` : la recherche
  // vient de s'ouvrir, le champ et le compteur sont vidés.
  onFindFocus: (callback: (reopened: boolean) => void) => () => void
  // Peek (ARB-147) : seule la vue de sa barre agit (fermer, ouvrir dans un onglet, vue partagée) et reçoit titre et hôte.
  peekAction: (action: ActionPeek) => Promise<void>
  onPeekInfo: (callback: (info: PeekInfo) => void) => () => void
  // Pop-ups bloquées (ARB-108) : l'icône de la barre d'adresse rouvre l'avis (`showBlockedPopups`) ; la vue de l'avis
  // seule autorise les pop-ups du site de l'onglet actif (`allowPopups`) ou le ferme (`closePopupNotice`).
  showBlockedPopups: () => Promise<void>
  // Panneau des permissions par site (ARB-145) : `openSitePermissions` l'ouvre dans la couche d'overlays (bouton de la barre
  // latérale, icône d'usage de la barre d'adresse) ; la vue de la barre seule liste les sites du profil de l'espace affiché,
  // règle un choix (`demander` l'efface) ou réinitialise un site.
  getPermissionsPanel: () => Promise<boolean>
  onPermissionsPanel: (callback: (ouvert: boolean) => void) => () => void
  openSitePermissions: () => Promise<void>
  listSitePermissions: () => Promise<SitePermissions[]>
  setSitePermission: (hote: string, permission: PermissionSite, choix: ChoixSite) => Promise<void>
  resetSitePermissions: (hote: string) => Promise<void>
  // Sites autorisés à ouvrir des pop-ups sans geste (ARB-169), pour le profil de l'espace affiché ; `removePopupSite` les limite de nouveau.
  listPopupSites: () => Promise<string[]>
  removePopupSite: (hote: string) => Promise<void>
  allowPopups: () => Promise<void>
  closePopupNotice: () => Promise<void>
  // Infobulle (ARB-126) : la fenêtre et la vue de la barre la montrent sous un élément (rectangle dans leur propre vue), le texte
  // est nettoyé et le rectangle borné par le processus principal ; `hideTooltip` la ferme en fondu.
  showTooltip: (text: string, anchor: { x: number; y: number; width: number; height: number }) => Promise<void>
  hideTooltip: () => Promise<void>
  // Ajoute la page de l'onglet actif aux favoris, ou l'en retire (ARB-47) ; sans effet sur une page hors du web. L'état
  // `favorite` en rend compte.
  toggleFavorite: () => Promise<void>
  // Active l'onglet ouvert sur ce favori, ou l'ouvre dans un nouvel onglet (ARB-49) ; sans effet si ce n'est pas un favori.
  openFavorite: (url: string) => Promise<void>
  // Panneau des favoris (ARB-48), vue de la barre seule : tous les favoris et les dossiers ; créer, renommer, supprimer un
  // dossier (ses favoris reviennent à la racine), ranger un favori dans un dossier (null : racine) ou le retirer. Un nom
  // invalide ou un id inconnu est refusé ; `listFavorites` rend la liste à jour.
  listFavorites: () => Promise<ListeFavoris>
  createFavoriteFolder: (nom: string) => Promise<void>
  renameFavoriteFolder: (id: number, nom: string) => Promise<void>
  deleteFavoriteFolder: (id: number) => Promise<void>
  moveFavorite: (id: number, dossier: number | null) => Promise<void>
  removeFavorite: (id: number) => Promise<void>
  // Importe les favoris d'un fichier HTML exporté de Chrome ou Edge, choisi dans une boîte système (ARB-50) : nombre de
  // favoris ajoutés, null si annulé.
  importFavorites: () => Promise<number | null>
  // Navigateur par défaut (ARB-80) : `getDefaultBrowser` rend le nom du navigateur que Windows ouvre pour https (null si
  // inconnu) ; `openDefaultApps` ouvre les paramètres Windows où l'utilisateur choisit Arbalète. Vue de la barre seule.
  getDefaultBrowser: () => Promise<string | null>
  openDefaultApps: () => Promise<void>
  // Mises à jour automatiques (ARB-77), vue de la barre seule : `getUpdateState` rend l'état, `checkForUpdates` lance une
  // recherche (sans effet pendant une recherche ou un téléchargement, ni hors app empaquetée), `installUpdate` ferme
  // l'application pour installer la version téléchargée et la relancer ; `onUpdateState` suit les changements.
  getUpdateState: () => Promise<EtatMiseAJour>
  checkForUpdates: () => Promise<void>
  installUpdate: () => Promise<void>
  onUpdateState: (callback: (state: EtatMiseAJour) => void) => () => void
  // Sauvegarde des données (ARB-79, ARB-146) : `exportData(complet)` écrit favoris, historique, espaces et réglages dans un
  // fichier JSON choisi dans une boîte système, avec en plus profils, permissions de site, archive et onglets ouverts si
  // `complet` (null si annulé). Un import se fait en deux temps : `previewImport` choisit le fichier, le valide et rend ce
  // qu'il ajouterait sans rien écrire (null si annulé) ; `confirmImport` ajoute alors à la base ce fichier, sans rien
  // supprimer (sauf les réglages du fichier qui remplacent les actuels) ; `cancelImport` l'abandonne. Vue de la barre seule.
  exportData: (complet: boolean) => Promise<BilanExport | null>
  previewImport: () => Promise<ApercuImport | null>
  confirmImport: () => Promise<BilanImport>
  cancelImport: () => Promise<void>
  // Passe à cet espace (ARB-61) : ses onglets remplacent ceux affichés, son dernier onglet actif reprend la page ; un espace
  // sans onglet en ouvre un. Sans effet si l'espace est inconnu ou déjà actif.
  setWorkspace: (id: number) => Promise<void>
  // Gestion des espaces (ARB-62). `createWorkspace` ajoute un espace en fin de liste et l'affiche ; `renameWorkspace` ne change
  // que le nom ; `moveWorkspace` décale d'un cran (-1 haut, 1 bas) ; `deleteWorkspace` ferme ses onglets et refuse de supprimer
  // le dernier espace. Un nom vide ou trop long, un espace inconnu sont refusés ou sans effet.
  createWorkspace: (name: string) => Promise<void>
  // Navigation privée (ARB-164) : ouvre (ou affiche) l'espace privé, en mémoire et sans trace écrite ; le supprimer le ferme.
  openPrivateSpace: () => Promise<void>
  renameWorkspace: (id: number, name: string) => Promise<void>
  moveWorkspace: (id: number, direction: -1 | 1) => Promise<void>
  deleteWorkspace: (id: number) => Promise<void>
  // Couleur d'un espace (ARB-134) : le nom d'une couleur de `COULEURS_ESPACE` ; un nom hors liste est refusé, un espace
  // inconnu est sans effet.
  setWorkspaceColor: (id: number, color: string) => Promise<void>
  // Profils (ARB-143, décision 0007), seule la vue de la barre agit. Un profil a sa propre session (cookies, cache, stockage,
  // permissions et zoom par site) ; changer le profil d'un espace recharge ses onglets dans la nouvelle session, un espace ou
  // un profil inconnu est sans effet. `createProfile` renvoie l'id ; un nom vide ou de plus de 40 caractères est refusé,
  // `deleteProfile` refuse le profil principal et un profil qui a encore des espaces, et efface ses données.
  setWorkspaceProfile: (id: number, profileId: number) => Promise<void>
  createProfile: (name: string) => Promise<number>
  renameProfile: (id: number, name: string) => Promise<void>
  deleteProfile: (id: number) => Promise<void>
  // Efface cookies, cache et stockage du profil seulement (les autres profils gardent leurs comptes).
  clearProfileData: (id: number) => Promise<void>
  // Extensions Chrome (ARB-144), vue de la barre seule : `addExtensionFolder` ouvre une boîte système et renvoie l'id ajouté
  // (null si annulé) ; une extension s'ajoute inactive.
  addExtensionFolder: () => Promise<number | null>
  setExtensionEnabled: (id: number, actif: boolean) => Promise<void>
  removeExtension: (id: number) => Promise<void>
  // ARB-161 : installe depuis un identifiant ou un lien du Chrome Web Store (inactive, signature vérifiée) et rend l'id ajouté ;
  // `updateExtension` cherche à la demande une version plus récente (permissions élargies : l'extension revient inactive).
  addExtensionStore: (entree: string) => Promise<number>
  updateExtension: (id: number) => Promise<'a-jour' | 'mise-a-jour'>
  setExtensionsEnabled: (actif: boolean) => Promise<void>
  // Téléchargements (ARB-55) : enregistrés sans invite dans le dossier Téléchargements, du plus récent au plus ancien, et
  // conservés au redémarrage (un téléchargement alors actif devient `interrompu`). Pause, reprise et annulation ne
  // concernent qu'un téléchargement actif ; `removeDownload` retire une ligne terminée de la liste, sans effacer le fichier.
  getDownloads: () => Promise<Telechargement[]>
  onDownloads: (callback: (downloads: Telechargement[]) => void) => () => void
  pauseDownload: (id: number) => Promise<void>
  resumeDownload: (id: number) => Promise<void>
  cancelDownload: (id: number) => Promise<void>
  removeDownload: (id: number) => Promise<void>
  // ARB-56 : ouvre le fichier d'un téléchargement terminé avec son application par défaut (refusé pour un exécutable) ou
  // le montre dans l'Explorateur ; sans effet si le téléchargement n'est pas terminé ou si le fichier a disparu.
  openDownload: (id: number) => Promise<void>
  revealDownload: (id: number) => Promise<void>
  getTheme: () => Promise<ThemeChoice>
  setTheme: (choice: ThemeChoice) => Promise<void>
  onTheme: (callback: (choice: ThemeChoice) => void) => () => void
  // Moteur de recherche de la barre d'adresse (ARB-58) ; un choix invalide est refusé par le processus principal.
  getSearchEngine: () => Promise<ChoixMoteur>
  setSearchEngine: (choix: ChoixMoteur) => Promise<void>
  // Page Paramètres (ARB-57) : page d'accueil (adresse http(s), refusée sinon), réduction des animations et dossier de
  // téléchargement, choisi dans une boîte système (`defaut` revient au dossier Téléchargements) ; `onSettings` suit les changements.
  getSettings: () => Promise<Reglages>
  setHomePage: (url: string) => Promise<void>
  setReducedMotion: (reduced: boolean) => Promise<void>
  setDownloadFolder: (action: ActionDossier) => Promise<void>
  // Onglets du jour (ARB-64) : délai en heures avant l'archivage d'un onglet non épinglé (liste fermée, 0 : jamais) ;
  // `listArchive` rend l'archive, les plus récents d'abord, et `restoreArchived` rouvre un élément dans un nouvel onglet de
  // l'espace affiché et ferme l'overlay (id absent : rien). Seule la vue de la barre lit et rouvre.
  // Sessions de travail nommées (ARB-154) : `saveWorkSession` garde les onglets web ouverts (espaces, dossiers, épinglés, vue
  // partagée ; jamais l'espace privé) sous un nom libre et rend son id ; `restoreWorkSession` les rouvre en plus de ceux déjà
  // ouverts ; renommer, dupliquer et supprimer ne touchent qu'une session. Un nom pris est une erreur. Vue de la barre seule.
  listWorkSessions: () => Promise<SessionTravail[]>
  saveWorkSession: (nom: string) => Promise<number>
  renameWorkSession: (id: number, nom: string) => Promise<void>
  duplicateWorkSession: (id: number) => Promise<void>
  deleteWorkSession: (id: number) => Promise<void>
  restoreWorkSession: (id: number) => Promise<void>
  // Cibles (ARB-158) : tableaux nommés de liens, notes et captures. `addTargetItem` prend la page de l'onglet actif (adresse et titre
  // lus par le processus principal, jamais envoyés par l'interface ; refusé depuis l'espace privé) ou, pour une note, le texte ;
  // `openTargetItem` rouvre la page source dans un nouvel onglet ; `exportTarget` écrit un fichier JSON choisi par boîte système
  // (faux si annulé). Un nom pris est une erreur. Vue de la barre seule.
  listTargets: () => Promise<Cible[]>
  createTarget: (nom: string) => Promise<number>
  renameTarget: (id: number, nom: string) => Promise<void>
  deleteTarget: (id: number) => Promise<void>
  listTargetItems: (id: number) => Promise<ElementCible[]>
  addTargetItem: (id: number, type: TypeElement, texte?: string) => Promise<void>
  // Remplace le texte d'une note (ARB-168) ; l'élément garde sa place et sa date. Un élément qui n'est pas une note est refusé.
  updateTargetNote: (id: number, texte: string) => Promise<void>
  removeTargetItem: (id: number) => Promise<void>
  openTargetItem: (id: number) => Promise<void>
  exportTarget: (id: number) => Promise<boolean>
  // Routage des liens (ARB-149) : un lien venu d'une autre application s'ouvre dans l'espace de la première règle active qui lui
  // correspond (motif de domaine, de sous-domaines ou de chemin), sinon dans l'espace affiché. Un motif invalide ou déjà pris, un
  // espace inconnu ou plus de 100 règles sont des erreurs. Vue de la barre seule.
  listRoutingRules: () => Promise<RegleRoutage[]>
  addRoutingRule: (motif: string, espace: number) => Promise<number>
  setRoutingRuleEnabled: (id: number, actif: boolean) => Promise<void>
  moveRoutingRule: (id: number, sens: -1 | 1) => Promise<void>
  deleteRoutingRule: (id: number) => Promise<void>
  setArchiveDelay: (heures: number) => Promise<void>
  listArchive: () => Promise<ElementArchive[]>
  restoreArchived: (id: number) => Promise<void>
  // Vide toute l'archive (ARB-167).
  clearArchive: () => Promise<void>
  // Mise en veille (ARB-78) : délai en minutes avant que la page d'un onglet laissé de côté soit fermée (liste fermée,
  // 0 : jamais) ; `getMemory` rend la mémoire des pages chargées (Mo) et le nombre d'onglets sans page.
  setSleepDelay: (minutes: number) => Promise<void>
  getMemory: () => Promise<MemoireOnglets>
  onSettings: (callback: (settings: Reglages) => void) => () => void
  // Ctrl+L pressé hors de la fenêtre (page, barre latérale) : la fenêtre sélectionne sa barre d'adresse.
  onFocusAddress: (callback: () => void) => () => void
  // Invite de restauration (ARB-46) : vraie tant qu'une session interrompue par un arrêt forcé attend une réponse.
  getRestoreOffer: () => Promise<boolean>
  onRestoreOffer: (callback: (offer: boolean) => void) => () => void
  answerRestoreOffer: (answer: RestoreAnswer) => Promise<void>
  // Incident de la base (ARB-119) : null une fois l'avertissement fermé, ou s'il n'y en a pas.
  getDataIncident: () => Promise<DataIncident | null>
  onDataIncident: (callback: (incident: DataIncident | null) => void) => () => void
  dismissDataIncident: () => Promise<void>
}
