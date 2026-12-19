import {
  app,
  net,
  protocol,
  BrowserWindow,
  Menu,
  clipboard,
  dialog,
  WebContentsView,
  ipcMain,
  screen,
  session,
  shell,
  nativeTheme,
  type IpcMainEvent,
  type IpcMainInvokeEvent,
  type Session,
  type WebContents
} from 'electron'
import { mkdirSync, statSync, readFileSync } from 'node:fs'
import { isAbsolute, join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'
import { PAGE_INTERFACE, SCHEMA_INTERFACE, estAdresseInterface, servirInterface } from './protocoleInterface.ts'
import { autoUpdater } from 'electron-updater'
import { creerMiseAJour } from './miseAJour.ts'
import type {
  ApercuImport,
  BilanImport,
  BrowserState,
  BrowserTab,
  DataIncident,
  RestoreAnswer,
  SidebarAction,
  SidebarState,
  SuggestionsState,
  ThemeChoice
} from '../shared/types'
import { importerFavoris, lireFavorisHtml, TAILLE_MAX_IMPORT } from './donnees/importFavoris.ts'
import {
  TAILLE_MAX_FICHIER,
  construireExport,
  ecrireExport,
  importerExport,
  lireExport,
  type DonneesExportees
} from './donnees/exportDonnees.ts'
import { ouvrirBaseOuRecuperer, type IncidentBase } from './donnees/base.ts'
import { estAboutBlank, retourPermis } from './aboutBlank.ts'
import {
  numeroDOnglet,
  ongletNumero,
  ongletRelatif,
  pasDEspace,
  pasDOnglet,
  rechargement
} from './navigationClavier.ts'
import { ongletVoisin } from './voisin.ts'
import { depiler, empiler } from './ongletsFermes.ts'
import {
  ESPACE_PRIVE,
  PROFIL_PRIVE,
  avecEspacePrive,
  estEspacePrive,
  estProfilPrive,
  partitionPrivee
} from '../shared/espacePrive.ts'
import { borner } from './bornes.ts'
import { adresseFichierLocal, filtrerCadres, navigationAutorisee } from './fichierLocal.ts'
import { AVIS_DUREE_MS, estGeste, estPopup, gesteRecent, placerAvisPopup, POPUPS_MAX, tailleDePopup } from './popup.ts'
import { autoriserPopups, listerPopupsAutorises, popupsAutorises, retirerPopups } from './donnees/popupsSites.ts'
import { palierZoom, sensDuZoom, type SensZoom } from './zoom.ts'
import { ecrireZoomSite, hoteZoom, lireZoomSite } from './donnees/zoomSites.ts'
import {
  definirPermissionSite,
  ecrirePermissionSite,
  lirePermissionSite,
  listerPermissionsSites,
  reinitialiserSite
} from './donnees/permissionsSites.ts'
import {
  REPONSES_PERMISSION,
  choixSiteValide,
  decisionPermissions,
  permissionSiteValide,
  permissionsDemandees,
  type DemandePermission,
  type PermissionSite,
  type ReponsePermission
} from '../shared/permissions.ts'
import {
  DUREE_FERMETURE,
  DUREE_OUVERTURE,
  RAYON_APERCU,
  pageApercu,
  placerApercu,
  placerInfobulle,
  scriptApercu,
  scriptOuverture,
  texteApercu,
  texteInfobulle,
  type CoteApercu
} from './apercuUrl.ts'
import { placerRecherche, texteRecherche } from './recherche.ts'
import { actionPeekValide, placerPeek } from './peek.ts'
import type { ActionPeek } from '../shared/types.ts'
import { entreeMenuPageValide, type EntreeMenuPage, type MenuPage } from '../shared/menuPage.ts'
import { adresseWeb, entreesMenuPage } from './menuPage.ts'
import { reordonnerOnglets } from '../shared/ordreOnglets.ts'
import {
  basculerPartage,
  dansPartage,
  ecrirePartage,
  lirePartage,
  ratioBorne,
  scinder,
  type Partage
} from '../shared/vuePartagee.ts'
import { construirePalette, type ActionPalette, type EntreePalette } from '../shared/palette.ts'
import { estActionOnglet, ongletsAFermer, type ActionOnglet } from '../shared/menuOnglet.ts'
import { MOTEUR_DEFAUT, choixMoteurValide, modeleDe, urlRecherche, type ChoixMoteur } from '../shared/moteurs.ts'
import {
  SUGGESTIONS_MAX,
  construireSuggestions,
  deplacerSelection,
  indexValide,
  texteSuggestion
} from './suggestions.ts'
import { faviconAcceptable } from './favicon.ts'
import { lireUrlDev } from './urlDev.ts'
import { creerEcritureDifferee } from './donnees/ecritureDifferee.ts'
import { noterFermetureNormale, noterOuverture } from './donnees/fermeture.ts'
import { sauvegarderBase } from './donnees/sauvegarde.ts'
import {
  basculerFavori,
  creerDossier,
  deplacerFavori,
  estFavori,
  favorisGrille,
  listerFavoris,
  renommerDossier,
  retirerFavori,
  supprimerDossier
} from './donnees/favoris.ts'
import {
  adresseHistorique,
  ajouterVisite,
  effacerHistorique,
  lirePage,
  listerHistorique,
  nommerPage,
  rechercherPages,
  supprimerVisitesJour
} from './donnees/historique.ts'
import {
  PERIODES_EFFACEMENT,
  TYPES_EFFACEMENT,
  debutEffacement,
  type PeriodeEffacement,
  type TypeEffacement
} from '../shared/historique.ts'
import { ETAT_BARRE_INITIAL, borneLargeurBarre, largeurBarre, transitionBarre } from '../shared/barre.ts'
import {
  THEMES,
  ecrireBarre,
  ecrireMoteur,
  ecrireReglages,
  ecrirePreference,
  ecrireTheme,
  lireBarre,
  lireMoteur,
  lirePreference,
  lireReglages,
  lireTheme
} from './donnees/preferences.ts'
import { CHEMIN_LONGUEUR_MAX, REGLAGES_DEFAUT, accueilValide, type Reglages } from '../shared/reglages.ts'
import {
  actifsParEspace,
  lireSession,
  ongletsARestaurer,
  rattacherAuxEspaces,
  sauverSession,
  type OngletSauve
} from './donnees/session.ts'
import { dossierAccepte } from '../shared/dossiersOnglets.ts'
import {
  creerDossierOnglet,
  lireDossiersOnglets,
  renommerDossierOnglet,
  replierDossierOnglet,
  supprimerDossierOnglet,
  type DossierOngletEspace
} from './donnees/dossiersOnglets.ts'
import {
  creerProfil,
  definirProfilEspace,
  lireProfils,
  renommerProfil,
  supprimerProfil,
  type ProfilStocke
} from './donnees/profils.ts'
import { hotePourProfil, PROFIL_PRINCIPAL } from '../shared/profils.ts'
import type { ElectronChromeExtensions as ElectronChromeExtensionsType } from 'electron-chrome-extensions'
import { creerGestionnaireExtensions, type GestionnaireExtensions } from './extensions.ts'
import { creerRequeteNet, telechargerCrx, type FabriqueNet } from './webStore.ts'
import {
  creerEspace,
  ecrireEspaceActif,
  lireEspaceActif,
  lireEspaces,
  modifierEspace,
  ordonnerEspaces,
  semerEspaces,
  supprimerEspace
} from './donnees/espaces.ts'
import { champsNouvelEspace, ordreApresDeplacement, type CouleurEspace, type Espace } from '../shared/espaces.ts'
import { creerGestionnaire } from './gestionnaireTelechargements.ts'
import { ARCHIVE_GARDEE_MAX, delaiArchivageValide, epinglesDabord, ongletsAArchiver } from '../shared/archivage.ts'
import {
  delaiVeilleValide,
  enImageDansImageAvecDelai,
  memoireDesOnglets,
  ongletsAEndormir,
  ongletsSansImageDansImage,
  type MemoireOnglets
} from '../shared/veille.ts'
import { archiver, listerArchive, retirerDeLArchive, viderArchive } from './donnees/archive.ts'
import {
  creerSession,
  dupliquerSession,
  listerSessions,
  lireSessionTravail,
  renommerSession,
  supprimerSession
} from './donnees/sessionsTravail.ts'
import {
  ONGLETS_ROUVRIR_MAX,
  ONGLETS_SESSION_MAX,
  espaceCible,
  sansIdentifiants,
  type OngletSession
} from '../shared/sessionsTravail.ts'
import {
  adresseElement,
  ajouterElement,
  creerCible,
  ecrireExportCible,
  exporterCible,
  listerCibles,
  listerElements,
  modifierNote,
  renommerCible,
  retirerElement,
  supprimerCible
} from './donnees/cibles.ts'
import {
  LARGEUR_CAPTURE,
  LONGUEUR_MAX_ADRESSE,
  LONGUEUR_MAX_TITRE,
  OCTETS_CAPTURE_MAX,
  adresseSource,
  noteValide,
  typeElementValide
} from '../shared/cibles.ts'
import { ajouterRegle, activerRegle, deplacerRegle, lireRegles, supprimerRegle } from './donnees/reglesRoutage.ts'
import { espaceDeDestination } from '../shared/routage.ts'

const RACINE_INTERFACE = join(__dirname, '../renderer')
// ARB-138 : l'interface empaquetée est servie sous arbalete://interface/ ; le schéma est déclaré avant app.ready.
protocol.registerSchemesAsPrivileged([
  { scheme: SCHEMA_INTERFACE, privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }
])
// Icône lue sur disque : resources/ en développement, extraResources de l'installeur (hors app.asar) une fois empaquetée.
const CHEMIN_ICONE = app.isPackaged
  ? join(process.resourcesPath, 'icone.ico')
  : join(__dirname, '../../resources/icone.ico')

type TabRecord = {
  data: BrowserTab
  view: WebContentsView
  // Page demandée à la vue. Un onglet restauré en arrière-plan (ARB-45) attend d'être affiché pour charger.
  chargee: boolean
  // Adresse de la dernière visite enregistrée dans l'historique (ARB-51), null sur une page qui n'y entre pas.
  adresseVisitee: string | null
  // Espace de l'onglet (ARB-61) ; null si la base est indisponible, donc sans espaces.
  espace: number | null
  // Pop-ups refusées faute de geste de l'utilisateur sur la page affichée (ARB-108), remises à zéro à la navigation.
  popupsBloquees: number
  // Permissions accordées à la page affichée depuis son chargement (ARB-145), remises à zéro à la navigation vers un autre
  // document : caméra, micro, position, notifications, presse-papiers (le plein écran n'y entre pas).
  permissionsUtilisees: Set<PermissionSite>
  // Dernier usage, en millisecondes depuis 1970 (ARB-64) : l'archivage compte le délai à partir de là.
  activite: number
}

let mainWindow: BrowserWindow | null = null
// Base de données (ARB-43, décision 0001). null si elle n'a pas pu s'ouvrir : le navigateur marche sans persistance.
let base: DatabaseSync | null = null
// Ce que l'ouverture de la base a dû faire (ARB-119), affiché dans la fenêtre jusqu'à ce que l'utilisateur le ferme.
let incidentBase: DataIncident | null = null
let cheminBase: string | null = null
let copiesSuspendues = false
// Barre latérale (ARB-33) : vue native au-dessus de l'onglet, car une WebContentsView masque tout HTML de la fenêtre
// (règle 4). Masquée, elle n'est qu'une bande transparente au bord gauche qui détecte le survol.
let barreView: WebContentsView | null = null
let barre: SidebarState = { ...ETAT_BARRE_INITIAL }
// Couche d'overlays (ARB-39, décision 0002) : menus et palettes s'affichent dans la vue de la barre, agrandie à toute
// la fenêtre tant qu'un overlay est ouvert. Le contenu de l'overlay ne regarde que cette vue.
let overlayOuvert = false
// Extensions Chrome (ARB-144) : gestionnaire créé au démarrage, réglage maître lu une fois (faux par défaut, un changement ne
// s'applique qu'au redémarrage : rien n'est chargé ni créé tant qu'il est faux).
let extensions: GestionnaireExtensions | null = null
let extensionsActif = false
let boiteFichierOuverte = false // boîte « Ouvrir » de l'import des favoris (ARB-50) : le blur qu'elle cause ne ferme pas l'overlay
let echapAvale = false
// Suggestions de la barre d'adresse (ARB-53) : liste affichée dans l'overlay tant qu'elle existe, fermée avec lui. Le
// champ qui les a demandées garde le clavier, donc sa fermeture ne rend pas le focus à la page (sauf choix d'une ligne).
let suggestions: SuggestionsState | null = null
// Menu contextuel d'une page (ARB-40) : tenu ici avec l'adresse du lien et de l'image du clic, que l'interface ne voit
// pas ; elle n'envoie que l'entrée choisie. Fermé avec l'overlay.
let menuPage: (MenuPage & { tabId: string; lien: string; image: string; pageX: number; pageY: number }) | null = null
// Palette de commandes (ARB-67) : les lignes proposées, avec la clé (onglet, adresse, action) que l'interface ne choisit
// que par index. null tant qu'elle est fermée ; fermée avec l'overlay.
let palette: EntreePalette[] | null = null
// Permissions de site (ARB-15) : l'invite affichée dans l'overlay (modale) et celles qui attendent leur tour, une à la fois.
// La page est tenue en attente par `reponse` (le callback d'Electron) ; fermer l'overlay sans répondre refuse sans mémoriser.
type InvitePermission = DemandePermission & { profil: number; reponse: (accordee: boolean) => void }
let invitePermission: InvitePermission | null = null
const invitesEnAttente: InvitePermission[] = []
// Plein écran demandé par la page (ARB-15, requestFullscreen) : sa vue couvre alors toute la fenêtre, passée en plein écran.
let pleinEcranPage: WebContentsView | null = null
let fenetreDejaPleinEcran = false
let choixTheme: ThemeChoice = 'system'
// Moteur de la barre d'adresse (ARB-58) : relu de la base au démarrage, changé par set-search-engine.
let moteur: ChoixMoteur = MOTEUR_DEFAUT
// Réglages de la page Paramètres (ARB-57) : page d'accueil, animations, dossier de téléchargement ; relus au démarrage.
let reglages: Reglages = { ...REGLAGES_DEFAUT }
// Fond natif de la fenêtre, visible avant le rendu de l'interface et au redimensionnement : jumeau de
// --color-background dans src/renderer/src/design-system/tokens.css (ARB-34), à changer ensemble.
const FOND_FENETRE = { dark: '#111820', light: '#F3F5F7' } as const
// Symboles des boutons Windows (titleBarOverlay, ARB-30) : jumeaux de --color-text-primary, sur le fond de la barre de
// contrôle. Hauteur : jumelle de --size-control-bar (48 px).
const SYMBOLES_FENETRE = { dark: '#E8EDF2', light: '#202B36' } as const
const HAUTEUR_BARRE_CONTROLE = 48
// Coins du cadre de page (ARB-32) : jumeau de --radius-md (10 px) dans tokens.css, appliqué à chaque vue web.
const RAYON_PAGE = 10
function themeEffectif(): 'dark' | 'light' {
  if (choixTheme !== 'system') return choixTheme
  return nativeTheme.shouldUseDarkColors ? 'dark' : 'light'
}
function overlayBoutons() {
  const theme = themeEffectif()
  return { color: FOND_FENETRE[theme], symbolColor: SYMBOLES_FENETRE[theme], height: HAUTEUR_BARRE_CONTROLE }
}
// Thème choisi (set-theme, palette) : tenu ici, écrit en base, diffusé aux interfaces (ARB-59).
function appliquerTheme(choix: ThemeChoice) {
  choixTheme = choix
  if (base) {
    try {
      ecrireTheme(base, choixTheme)
    } catch (erreur) {
      console.error('Thème non enregistré :', erreur)
    }
  }
  envoyerAuxInterfaces('browser:theme', choixTheme)
  appliquerThemeFenetre()
}
// Fond natif et boutons Windows suivent le thème effectif.
function appliquerThemeFenetre() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.setBackgroundColor(FOND_FENETRE[themeEffectif()])
  mainWindow.setTitleBarOverlay(overlayBoutons())
  dessinerApercu()
}
const tabs = new Map<string, TabRecord>()
// Onglet actif de l'espace affiché (ARB-61) ; celui des autres espaces est gardé dans dernierActif, jusqu'au retour.
let activeTabId: string | null = null
let espaces: Espace[] = []
// Navigation privée (ARB-164) : session en mémoire de l'espace privé, nulle tant qu'il n'est pas ouvert ; jamais en base.
let sessionPrivee: Session | null = null
// Espace affiché avant l'ouverture de l'espace privé, rendu à sa fermeture.
let espaceAvantPrive: number | null = null
// Repli d'un appel tardif après la fermeture : session en mémoire, jamais la session persistante (téléchargements privés aussi).
let sessionPriveeFermee: Session | null = null
let numeroSessionPrivee = 0
// Espaces de la base, suivis de l'espace privé ouvert : chaque relecture le conserve.
function relireEspaces(db: Parameters<typeof lireEspaces>[0]): Espace[] {
  return avecEspacePrive(lireEspaces(db), sessionPrivee !== null)
}
// Profils de navigation (ARB-143), le principal en premier ; la session d'un espace est celle de son profil.
let profils: ProfilStocke[] = []
let espaceActif: number | null = null
// Dossiers d'onglets de tous les espaces (ARB-69) ; la barre n'en reçoit que ceux de l'espace affiché.
let dossiersOnglets: DossierOngletEspace[] = []
const dernierActif = new Map<number | null, string>()
let nextTabNumber = 1

// Ids des onglets de l'espace affiché, dans leur ordre : ceux que la barre, Ctrl+Tab, Ctrl+1…9 et la fermeture parcourent.
// Les épinglés d'abord (ARB-64), chaque groupe dans l'ordre de la Map.
function ongletsVisibles(): string[] {
  return epinglesDabord(
    [...tabs.values()]
      .filter((tab) => tab.espace === espaceActif)
      .map((tab) => ({ id: tab.data.id, epingle: !!tab.data.pinned }))
  ).map((tab) => tab.id)
}
// Bornes de la vue web avant que l'interface envoie les siennes : pleine largeur sous la barre de contrôle (48 px, --size-control-bar),
// la barre latérale étant masquée à l'ouverture (ARB-33).
let contentBounds = { x: 8, y: 48, width: 884, height: 544 }
// Vue partagée (ARB-72) : deux onglets de l'espace affiché côte à côte, dont l'actif.
// Écrite avec la session sous `pref.partage` (ARB-148), indices des deux onglets web.
let partage: Partage | null = null
// Zone de la page de l'onglet actif : sa moitié en vue partagée, sinon tout le cadre. Les petites vues natives (recherche, avis, aperçu) s'y placent.
function rectanglePage() {
  if (!partage || !dansPartage(partage, activeTabId)) return contentBounds
  const moities = scinder(contentBounds, partage.ratio)
  return activeTabId === partage.gauche ? moities.gauche : moities.droite
}

// Une seule instance d'Arbalète (ARB-117) : deux instances partageraient arbalete.db et écraseraient la session l'une
// de l'autre. Un second lancement transmet ses adresses à la première instance, puis se ferme sans ouvrir la base.
const ADRESSES_MAX_PAR_LANCEMENT = 10

// Adresses web passées au lancement (arbalete.exe https://…) : seules les adresses http(s) sont ouvertes, les options
// de Chromium et les chemins sont ignorés.
function adressesLancees(valeurs: unknown): string[] {
  if (!Array.isArray(valeurs)) return []
  return valeurs
    .filter(
      (valeur): valeur is string =>
        typeof valeur === 'string' && /^https?:\/\/[^\s"]+$/i.test(valeur) && URL.canParse(valeur)
    )
    .slice(0, ADRESSES_MAX_PAR_LANCEMENT)
}

// Profil de données des tests (ARB-118) : les tests Playwright lancent l'app avec ARBALETE_PROFIL_TEST pointant vers
// un dossier temporaire, pour ne jamais lire ni écrire l'arbalete.db de l'utilisateur. Lu avant le verrou d'instance
// unique, qui dépend du dossier userData : l'app des tests ne bute donc pas sur un Arbalète déjà ouvert. Ignoré dans
// l'app empaquetée.
const profilTest = app.isPackaged ? undefined : process.env.ARBALETE_PROFIL_TEST
if (profilTest && isAbsolute(profilTest)) {
  app.setPath('userData', profilTest)
  // Les téléchargements des tests (ARB-55) ne vont jamais dans le dossier Téléchargements de l'utilisateur.
  app.setPath('downloads', join(profilTest, 'telechargements'))
}

const adressesAuLancement = adressesLancees(process.argv.slice(1))
// Les adresses passent par additionalData : Windows peut réordonner ou compléter l'argv reçu par second-instance.
const instancePrincipale = app.requestSingleInstanceLock({ adresses: adressesAuLancement })
if (!instancePrincipale) app.quit()

function normalizeUrl(input: string): string {
  const value = input.trim()
  if (!value) return reglages.accueil
  if (/^https?:\/\//i.test(value)) return value
  // file: (ARB-17) : disque local seulement ; un chemin réseau renvoie à la page d'accueil, sans l'envoyer au moteur.
  if (/^file:/i.test(value)) return adresseFichierLocal(value) ?? reglages.accueil
  if (/^(localhost|127\.0\.0\.1)(:\d+)?(\/.*)?$/i.test(value)) return `http://${value}`
  if (!value.includes(' ') && value.includes('.') && !value.startsWith('about:')) return `https://${value}`
  return urlRecherche(modeleDe(moteur), value)
}

// Écrit d'abord (comme le moteur) : un échec remonte à la modale au lieu d'un choix perdu au redémarrage.
function appliquerReglages(suivants: Reglages) {
  if (base) ecrireReglages(base, suivants)
  reglages = suivants
  envoyerAuxInterfaces('browser:settings', { ...reglages })
}

function appliquerMoteur(choix: ChoixMoteur) {
  // Écrit d'abord : un échec remonte à la modale, qui reste ouverte, au lieu d'un choix perdu au redémarrage.
  if (base) ecrireMoteur(base, choix)
  moteur = choix
}

// Partition du profil affiché, comme `<browser-action-list partition>` la désigne (ARB-160) ; '_self' = session par défaut.
function partitionExtensions(): string {
  return profils.find((p) => p.id === profilDeEspace(espaceActif))?.partition ?? '_self'
}

function stateSnapshot(): BrowserState {
  return {
    tabs: ongletsVisibles().map((id) => ({ ...tabs.get(id)!.data })),
    activeTabId,
    workspaces: espaces,
    profiles: profils.map(({ id, nom }) => ({ id, nom })),
    activeWorkspaceId: espaceActif,
    extensions: extensionsDuProfilAffiche(),
    extensionsActif: extensionsActif && !estEspacePrive(espaceActif),
    extensionsPartition: partitionExtensions(),
    favorite: pageActiveEstFavorite(),
    favorites: grilleFavoris(),
    popupsBloquees: activeRecord()?.popupsBloquees ?? 0,
    permissionsUtilisees: [...(activeRecord()?.permissionsUtilisees ?? [])],
    folders: dossiersOnglets
      .filter((dossier) => dossier.espace === espaceActif)
      .map(({ id, nom, replie }) => ({ id, nom, replie })),
    split: partage ? [partage.gauche, partage.droite] : null,
    splitRatio: ratioBorne(partage?.ratio)
  }
}

function extensionsDuProfilAffiche(): BrowserState['extensions'] {
  if (!base || !extensions) return []
  try {
    return extensions.lister(profilDeEspace(espaceActif))
  } catch (erreur) {
    console.error('Extensions non lues :', erreur)
    return []
  }
}

function grilleFavoris(): BrowserState['favorites'] {
  if (!base) return []
  try {
    return favorisGrille(base).map(({ url, titre }) => ({ url, title: titre }))
  } catch (erreur) {
    console.error('Favoris non lus :', erreur)
    return []
  }
}

// Clic sur un favori de la grille (ARB-49) : l'onglet déjà ouvert sur cette page est activé, sinon un onglet l'ouvre.
// L'adresse reçue doit être un favori enregistré, jamais une adresse libre.
function ouvrirFavori(url: string) {
  if (!base) return
  try {
    if (!estFavori(base, url)) return
  } catch (erreur) {
    console.error('Favori non lu :', erreur)
    return
  }
  const ouvert = [...tabs.values()].find((tab) => tab.espace === espaceActif && adresseHistorique(tab.data.url) === url)
  if (ouvert) activerOnglet(ouvert.data.id)
  else createTab(url)
}

// Favoris (ARB-47) : la page de l'onglet actif, sous son adresse d'historique (web seulement, sans identifiants ni fragment).
function adresseFavorite(): string | null {
  const actif = activeRecord()
  return actif && !estEspacePrive(actif.espace) ? adresseHistorique(actif.data.url) : null
}

function pageActiveEstFavorite(): boolean {
  const adresse = adresseFavorite()
  if (!base || !adresse) return false
  try {
    return estFavori(base, adresse)
  } catch (erreur) {
    console.error('Favori non lu :', erreur)
    return false
  }
}

function basculerFavoriActif() {
  const adresse = adresseFavorite()
  if (!base || !adresse) return
  try {
    basculerFavori(base, adresse, activeRecord()!.data.title)
  } catch (erreur) {
    console.error('Favori non enregistré :', erreur)
  }
  broadcastState()
}

// Les vues de l'interface : la fenêtre (barre d'outils, zone de page), la barre latérale et la recherche dans la page.
function contenusInterface(): WebContents[] {
  const fenetre = mainWindow && !mainWindow.isDestroyed() ? mainWindow.webContents : undefined
  return [
    fenetre,
    barreView?.webContents,
    rechercheView?.webContents,
    avisView?.webContents,
    peekBarre?.webContents
  ].filter((contenu): contenu is WebContents => !!contenu && !contenu.isDestroyed())
}

function envoyerAuxInterfaces(canal: string, valeur: unknown) {
  for (const contenu of contenusInterface()) contenu.send(canal, valeur)
}

// Mises à jour automatiques (ARB-77) : actives dans l'application empaquetée seulement (ni `npm run dev` ni les tests).
const miseAJour = creerMiseAJour({
  updater: autoUpdater,
  versionSemver: app.getVersion(),
  actif: app.isPackaged,
  diffuser: (etat) => envoyerAuxInterfaces('browser:update-state', etat)
})

// Téléchargements (ARB-55) : enregistrés sans invite dans le dossier Téléchargements de l'utilisateur (créé au besoin).
const telechargements = creerGestionnaire({
  dossier: () => {
    // Dossier choisi dans les Paramètres (ARB-57) ; disque ou dossier devenu introuvable : retour au dossier Téléchargements.
    if (reglages.dossierTelechargements) {
      try {
        mkdirSync(reglages.dossierTelechargements, { recursive: true })
        return reglages.dossierTelechargements
      } catch {
        /* repli ci-dessous */
      }
    }
    const dossier = app.getPath('downloads')
    mkdirSync(dossier, { recursive: true })
    return dossier
  },
  base: () => base,
  diffuser: (liste) => envoyerAuxInterfaces('browser:downloads', liste),
  ouvrir: (chemin) => {
    void shell.openPath(chemin).then((erreur) => {
      if (erreur) console.error('Ouverture du téléchargement impossible :', erreur)
    })
  },
  reveler: (chemin) => shell.showItemInFolder(chemin)
})

// Session des onglets (ARB-44) : écrite une seconde après le dernier changement, au plus tard 5 secondes après le
// premier, et à la fermeture. Les chargements changent l'état sans changer la session : une session identique à la
// dernière écrite n'est pas réécrite.
let derniereSessionEcrite = ''
// Arrêt forcé (ARB-46) : la session interrompue n'est pas rouverte d'office, une invite propose de la restaurer. Tant
// qu'elle attend sa réponse, la session n'est pas réécrite : la base garde celle qui a été interrompue. Fermer
// Arbalète sans répondre la laisse donc à la restauration du démarrage suivant.
let precedenteInterrompue = false
let sessionProposee: OngletSauve[] | null = null
// Onglet ouvert d'office au démarrage, faute de session : la restauration le remplace s'il n'a pas servi.
let ongletDeDemarrage: string | null = null

function ecrireSession() {
  if (!base || sessionProposee) return
  const enregistres = [...tabs.entries()].filter(([, r]) => !estEspacePrive(r.espace))
  const onglets: OngletSauve[] = enregistres.map(([, { data, espace, activite }]) => ({
    url: data.url,
    titre: data.title,
    actif: data.id === (espace === espaceActif ? activeTabId : dernierActif.get(espace)),
    ...(espace === null ? {} : { espace }),
    ...(data.pinned ? { epingle: true } : {}),
    ...(data.folder === undefined ? {} : { dossier: data.folder }),
    activite
  }))
  // La vue partagée s'écrit en indices parmi les onglets web, ceux que la restauration rouvre (ARB-148).
  const web = ongletsARestaurer(onglets).onglets
  const cles = enregistres.map(([id]) => id)
  const partageEcrit = ecrirePartage(partage, (id) => web.indexOf(onglets[cles.indexOf(id)]))
  const serialisee = JSON.stringify(onglets) + partageEcrit
  if (serialisee === derniereSessionEcrite) return
  try {
    sauverSession(base, onglets, partageEcrit)
    derniereSessionEcrite = serialisee
  } catch (erreur) {
    console.error('Session des onglets non enregistrée :', erreur)
  }
}

const sauvegardeSession = creerEcritureDifferee(ecrireSession, 1000, 5000)

function broadcastState() {
  envoyerAuxInterfaces('browser:state', stateSnapshot())
  sauvegardeSession.demander()
}

// Rectangle de la page de l'onglet actif : le cadre de l'interface, ou toute la fenêtre pendant un plein écran de la page.
function placerPage() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (pleinEcranPage) {
    const { width, height } = mainWindow.getContentBounds()
    pleinEcranPage.setBounds({ x: 0, y: 0, width, height })
  } else if (partage) {
    const moities = scinder(contentBounds, partage.ratio)
    tabs.get(partage.gauche)?.view.setBounds(moities.gauche)
    tabs.get(partage.droite)?.view.setBounds(moities.droite)
  } else activeRecord()?.view.setBounds(contentBounds)
}

// Electron n'a pas d'API pour sortir du plein écran HTML d'une page : le document le fait lui-même (script constant, sans donnée).
function finirPleinEcranHtml(contenu: WebContents) {
  contenu.executeJavaScript('document.fullscreenElement && document.exitFullscreen()').catch(() => {})
}

function entrerPleinEcranPage(view: WebContentsView) {
  if (!mainWindow || mainWindow.isDestroyed() || view !== activeRecord()?.view) {
    finirPleinEcranHtml(view.webContents)
    return
  }
  pleinEcranPage = view
  fenetreDejaPleinEcran = mainWindow.isFullScreen()
  if (!fenetreDejaPleinEcran) mainWindow.setFullScreen(true)
  view.setBorderRadius(0)
  placerPage()
}

// Sortie demandée par la page (Échap, fin de la vidéo), par la fenêtre (F11) ou par un changement d'onglet.
function sortirPleinEcranPage(view: WebContentsView) {
  if (pleinEcranPage !== view) return
  pleinEcranPage = null
  if (!view.webContents.isDestroyed()) {
    view.setBorderRadius(RAYON_PAGE)
    finirPleinEcranHtml(view.webContents)
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (!fenetreDejaPleinEcran && mainWindow.isFullScreen()) mainWindow.setFullScreen(false)
    placerPage()
  }
}

function setActiveView() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (pleinEcranPage && pleinEcranPage !== activeRecord()?.view) sortirPleinEcranPage(pleinEcranPage)
  // Activer un onglet hors des deux pages met fin à la vue partagée.
  if (partage && !dansPartage(partage, activeTabId)) {
    // Les deux pages viennent d'être affichées : pas de mise en veille immédiate de celle qu'on n'a pas activée.
    toucher(partage.gauche)
    toucher(partage.droite)
    partage = null
  }
  retirerApercu()
  // L'avis de pop-up bloquée est celui de l'onglet affiché : un autre onglet le retire (réactiver l'actif ne le touche pas).
  if (avisOnglet !== activeTabId) retirerAvis()
  // La recherche suit l'onglet qu'elle cherche : un autre onglet affiché la ferme (réactiver l'actif ne la touche pas).
  if (rechercheContenu !== activeRecord()?.view.webContents) fermerRecherche()
  // Le panneau d'aperçu est celui de l'onglet affiché à son ouverture : un autre onglet le ferme.
  if (peekOnglet !== activeTabId) fermerPeek()
  for (const [id, record] of tabs) {
    try {
      mainWindow.contentView.removeChildView(record.view)
    } catch {
      // La vue peut déjà être détachée.
    }
    if (id === activeTabId || dansPartage(partage, id)) {
      mainWindow.contentView.addChildView(record.view)
      placerPage()
      chargerOnglet(record)
    }
  }
  // La zone de page a pu changer (vue partagée formée ou quittée) : les petites vues suivent.
  placerRechercheVue()
  placerAvisVue()
  placerPeekVues()
  // Réajouter une vue déjà présente la remet au premier plan : la recherche ouverte, puis la barre, restent au-dessus de
  // l'onglet affiché (réactiver l'onglet actif le remet lui aussi au premier plan).
  if (rechercheView && rechercheVisible) mainWindow.contentView.addChildView(rechercheView)
  if (avisView && avisVisible) mainWindow.contentView.addChildView(avisView)
  if (peekPage && peekBarre) {
    mainWindow.contentView.addChildView(peekPage)
    mainWindow.contentView.addChildView(peekBarre)
  }
  if (barreView) mainWindow.contentView.addChildView(barreView)
  const actif = activeRecord()
  if (actif) extensions?.selectionnerOnglet(profilDeEspace(actif.espace), actif.view.webContents)
}

// Ouverte ou épinglée : pleine largeur de barre sur toute la hauteur ; masquée : la bande de survol. Pendant un
// overlay : toute la fenêtre.
function placerBarre() {
  if (!mainWindow || mainWindow.isDestroyed() || !barreView) return
  const { width, height } = mainWindow.getContentBounds()
  barreView.setBounds({ x: 0, y: 0, width: overlayOuvert ? width : largeurBarre(barre), height })
}

// Mode et largeur de la barre conservés au redémarrage (ARB-123).
function enregistrerBarre() {
  if (!base) return
  try {
    ecrireBarre(base, barre)
  } catch (erreur) {
    console.error('Barre latérale non enregistrée :', erreur)
  }
}

// Différée : le glissement de la poignée envoie une largeur par mouvement du pointeur, une seule écriture suit.
const sauvegardeBarre = creerEcritureDifferee(enregistrerBarre, 300, 2000)

function appliquerBarre(suivant: SidebarState) {
  if (
    suivant.open === barre.open &&
    suivant.pinned === barre.pinned &&
    suivant.compact === barre.compact &&
    suivant.width === barre.width
  )
    return
  const persistant =
    suivant.pinned !== barre.pinned || suivant.compact !== barre.compact || suivant.width !== barre.width
  barre = suivant
  if (persistant) sauvegardeBarre.demander()
  placerBarre()
  envoyerAuxInterfaces('browser:sidebar', barre)
}

// Masquer n'agit pas sur une barre épinglée ni pendant un overlay (la souris peut alors quitter la zone de la barre
// sans la quitter) ; désépingler la referme.
function agirSurBarre(action: SidebarAction) {
  if (action === 'hide' && overlayOuvert) return
  appliquerBarre(transitionBarre(barre, action))
}

function ouvrirOverlay() {
  if (overlayOuvert || !mainWindow || mainWindow.isDestroyed() || !barreView) return
  overlayOuvert = true
  retirerInfobulle(true)
  // Réajoutée, la vue repasse au-dessus de tout, page comprise.
  mainWindow.contentView.addChildView(barreView)
  placerBarre()
  envoyerAuxInterfaces('browser:overlay', true)
}

// À la fermeture, la vue reprend sa taille de barre. Une barre non épinglée se retire si la souris n'est plus sur elle :
// la vue rétrécie sous le pointeur ne reçoit pas toujours de sortie de souris.
function fermerOverlay() {
  if (!overlayOuvert) return
  overlayOuvert = false
  const duChamp = suggestions !== null
  const duMenu = menuPage !== null
  const dePalette = palette !== null
  const dePermissions = panneauPermissions
  panneauPermissions = false
  const dHistorique = panneauHistorique
  panneauHistorique = false
  suggestions = null
  menuPage = null
  palette = null
  // Une invite de permission fermée sans réponse (Échap, clic à côté, focus perdu) refuse cette fois, sans mémoriser.
  const invite = invitePermission
  invitePermission = null
  placerBarre()
  envoyerAuxInterfaces('browser:overlay', false)
  if (invite) {
    envoyerAuxInterfaces('browser:permission', null)
    invite.reponse(false)
  }
  queueMicrotask(afficherInvitePermission)
  envoyerAuxInterfaces('browser:suggestions', null)
  if (duMenu) envoyerAuxInterfaces('browser:page-menu', null)
  if (dePermissions) envoyerAuxInterfaces('browser:permissions-panel', false)
  if (dHistorique) envoyerAuxInterfaces('browser:history-panel', false)
  if (dePalette) {
    envoyerAuxInterfaces('browser:palette', null)
    // Le champ de la palette avait le clavier : il revient à la page, barre épinglée comprise.
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused()) activeRecord()?.view.webContents.focus()
  }
  if (!mainWindow || mainWindow.isDestroyed() || barre.pinned) return
  const pointeur = screen.getCursorScreenPoint()
  const zone = mainWindow.getContentBounds()
  const surLaBarre =
    pointeur.x >= zone.x &&
    pointeur.x < zone.x + largeurBarre({ ...barre, open: true }) &&
    pointeur.y >= zone.y &&
    pointeur.y < zone.y + zone.height
  if (surLaBarre) return
  agirSurBarre('hide')
  // La barre retirée gardait le clavier (clic droit, menu) : il revient à la page, sauf s'il est dans le champ d'adresse.
  if (!duChamp) activeRecord()?.view.webContents.focus()
}

// Une invite à la fois, quand l'overlay est libre (un menu ouvert la fait attendre).
function afficherInvitePermission() {
  if (invitePermission || overlayOuvert || !barreView || !mainWindow || mainWindow.isDestroyed()) return
  // Un choix mémorisé entre-temps (Refuser, Autoriser) répond aux invites restées en file sans les montrer.
  // shortcut: une invite dont l'onglet a été fermé ou a navigué reste affichée ; la réponse vaut pour l'hôte indiqué.
  let invite = invitesEnAttente.shift()
  while (invite) {
    const decision = decisionSite(invite.profil, invite.hote, invite.permissions)
    if (decision === 'demander') break
    invite.reponse(decision === 'autoriser')
    invite = invitesEnAttente.shift()
  }
  if (!invite) return
  invitePermission = invite
  ouvrirOverlay()
  envoyerAuxInterfaces('browser:permission', { hote: invite.hote, permissions: invite.permissions })
}

function repondreInvitePermission(reponse: ReponsePermission) {
  const invite = invitePermission
  if (!invite) return
  invitePermission = null
  if (base && !estProfilPrive(invite.profil)) {
    try {
      for (const permission of invite.permissions)
        ecrirePermissionSite(base, hotePourProfil(invite.hote, invite.profil), permission, reponse)
    } catch (erreur) {
      console.error('Permission de site non enregistrée :', erreur)
    }
  }
  envoyerAuxInterfaces('browser:permission', null)
  invite.reponse(reponse === 'autoriser')
  fermerOverlay()
  if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused()) activeRecord()?.view.webContents.focus()
}

// Indication d'usage (ARB-145) : le plein écran n'est pas signalé ; le reste l'est dès que la page l'a obtenu.
// shortcut: « accordée » ne veut pas dire « en cours d'usage » (Electron n'expose pas l'état de la caméra ou du micro) ; lire
// l'état réel des flux quand Chromium le permettra.
function noterUsage(record: TabRecord, permissions: readonly PermissionSite[]) {
  const avant = record.permissionsUtilisees.size
  for (const permission of permissions) if (permission !== 'plein-ecran') record.permissionsUtilisees.add(permission)
  if (record.permissionsUtilisees.size !== avant) broadcastState()
}

// Panneau des permissions par site (ARB-145) : modale de la couche d'overlays, ouverte par le bouton « Permissions » de la
// barre latérale ou par l'icône d'usage de la barre d'adresse. Un overlay déjà ouvert n'est pas remplacé.
let panneauPermissions = false

function ouvrirPanneauPermissions() {
  if (overlayOuvert || !barreView) return
  ouvrirOverlay()
  if (!overlayOuvert) return
  panneauPermissions = true
  barreView.webContents.focus()
  envoyerAuxInterfaces('browser:permissions-panel', true)
}

// Hôte reçu de l'interface pour un réglage de site : un nom d'hôte, sans préfixe de profil (`@`), espace ni barre.
function exigerHoteSite(valeur: unknown): string {
  const hote = exigerTexte(valeur)
  // `_` est admis (Chromium l'accepte dans un hôte) ; la clé est en minuscules, comme celle de `hoteZoom`.
  if (!/^[a-z0-9._[\]:-]{1,253}$/i.test(hote)) throw new Error('Argument IPC invalide : hôte inconnu')
  return hote.toLowerCase()
}

// Choix mémorisé du site pour ces permissions : accordé, refusé ou à demander. Une base indisponible refuse.
function decisionSite(profil: number, hote: string, permissions: PermissionSite[]): ReponsePermission | 'demander' {
  if (!base) return 'refuser'
  try {
    return decisionPermissions(permissions, (permission) =>
      lirePermissionSite(base!, hotePourProfil(hote, profil), permission)
    )
  } catch (erreur) {
    console.error('Permission de site non relue :', erreur)
    return 'refuser'
  }
}

// Clic droit dans la page de l'onglet actif (ARB-40) : le menu s'ouvre dans la couche d'overlays, au point du clic.
// Un overlay déjà ouvert n'est pas remplacé.
function ouvrirMenuPage(tabId: string, params: Electron.ContextMenuParams) {
  const record = tabs.get(tabId)
  if (!record || tabId !== activeTabId || overlayOuvert || !barreView) return
  const wc = record.view.webContents
  const entrees = entreesMenuPage({
    lien: params.linkURL,
    image: params.mediaType === 'image' ? params.srcURL : '',
    texteSelectionne: params.selectionText.trim() !== '' && params.editFlags.canCopy,
    video: params.mediaType === 'video',
    peutReculer: wc.navigationHistory.canGoBack(),
    peutAvancer: wc.navigationHistory.canGoForward(),
    inspecter: !app.isPackaged
  })
  if (!entrees.length) return
  const { x, y, width, height } = record.view.getBounds()
  // Le point vient du rendu de la page : borné à la page, un nombre aberrant (négatif, NaN) ne sort pas le menu de la fenêtre.
  const pageX = Number.isFinite(params.x) ? Math.max(0, Math.min(params.x, width)) : 0
  const pageY = Number.isFinite(params.y) ? Math.max(0, Math.min(params.y, height)) : 0
  menuPage = { tabId, x: x + pageX, y: y + pageY, entrees, lien: params.linkURL, image: params.srcURL, pageX, pageY }
  ouvrirOverlay()
  if (!overlayOuvert) {
    menuPage = null
    return
  }
  envoyerAuxInterfaces('browser:page-menu', menuPage && { x: menuPage.x, y: menuPage.y, entrees: menuPage.entrees })
}

// Image dans l'image (ARB-151) : bascule le PiP vidéo natif de Chromium sur la vidéo sous le point du clic (la fenêtre flottante
// est celle de Chromium, elle reste ouverte quand on change d'onglet). Exécuté dans la page avec un geste, que
// requestPictureInPicture exige ; le code est constant, seuls deux nombres bornés y entrent, et rien de la réponse n'est lu.
// shortcut: seule une vidéo du cadre principal est trouvée (pas celle d'un iframe, ni dans un shadow DOM fermé) ; à étendre avec
// params.frame si un lecteur courant l'exige.
function basculerImageDansImage(wc: Electron.WebContents, x: number, y: number) {
  const code = `(async () => {
    const v = document.elementsFromPoint(${x}, ${y}).find((e) => e instanceof HTMLVideoElement)
    if (!v) return
    if (document.pictureInPictureElement === v) await document.exitPictureInPicture()
    else await v.requestPictureInPicture()
  })()`
  wc.executeJavaScript(code, true).catch(() => {
    // Vidéo sans PiP (attribut disablePictureInPicture, pas encore de média) : rien à faire.
  })
}

// Vrai si la page de l'onglet a une vidéo en image dans l'image (décision et délai de 2 s : `enImageDansImageAvecDelai`).
function enImageDansImage(wc: Electron.WebContents): Promise<boolean> {
  if (wc.isDestroyed()) return Promise.resolve(false)
  return enImageDansImageAvecDelai(() => wc.executeJavaScript('!!document.pictureInPictureElement'), 2000)
}

function agirSurMenuPage(entree: EntreeMenuPage) {
  const menu = menuPage
  if (!menu || !menu.entrees.includes(entree)) return
  const wc = tabs.get(menu.tabId)?.view.webContents
  fermerOverlay()
  if (!wc || wc.isDestroyed()) return
  // Les actions de navigation visent l'onglet du clic, même si un autre est devenu actif pendant que le menu était ouvert.
  if (entree === 'retour') {
    if (wc.navigationHistory.canGoBack()) wc.navigationHistory.goBack()
  } else if (entree === 'avancer') {
    if (wc.navigationHistory.canGoForward()) wc.navigationHistory.goForward()
  } else if (entree === 'recharger') wc.reload()
  else if (entree === 'copier') wc.copy()
  else if (entree === 'ouvrir-lien') {
    createTab(menu.lien)
    activeRecord()?.view.webContents.focus()
  } else if (entree === 'apercu-lien') {
    if (menu.tabId === activeTabId) ouvrirPeek(menu.lien)
  } else if (entree === 'copier-lien') clipboard.writeText(menu.lien)
  else if (entree === 'enregistrer-image') wc.downloadURL(menu.image)
  else if (entree === 'image-dans-image') basculerImageDansImage(wc, menu.pageX, menu.pageY)
  else wc.inspectElement(menu.pageX, menu.pageY)
}

// Palette de commandes (ARB-67) : onglets de l'espace affiché, favoris, pages de l'historique et actions qui correspondent
// au texte. Sans texte, l'historique n'est pas lu.
function entreesPalette(texte: string) {
  let favoris: { url: string; titre: string }[] = []
  let pages: { url: string; titre: string }[] = []
  if (base) {
    try {
      favoris = texte ? favorisGrille(base, 500) : []
      pages = texte ? rechercherPages(base, texte, 20) : []
    } catch (erreur) {
      console.error('Favoris ou historique non lus pour la palette :', erreur)
    }
  }
  const ouverts = [...tabs.values()]
    .filter((tab) => tab.espace === espaceActif)
    .map(({ data }) => ({
      id: data.id,
      titre: data.title,
      url: data.url,
      adresse: adresseHistorique(data.url) ?? data.url
    }))
  return construirePalette(
    texte,
    ouverts,
    favoris,
    pages,
    espaces.filter((espace) => espace.id !== espaceActif).map(({ id, nom }) => ({ id, nom }))
  )
}

// Ctrl+H (ARB-165) : même ouverture que le bouton « Historique » de la barre latérale. L'état est tenu ici (la vue le relit
// au chargement) : un message envoyé à une vue qui n'écoute pas encore serait perdu.
let panneauHistorique = false

function ouvrirHistorique() {
  if (overlayOuvert || !barreView) return
  ouvrirOverlay()
  if (!overlayOuvert) return
  panneauHistorique = true
  barreView.webContents.focus()
  envoyerAuxInterfaces('browser:history-panel', true)
}

// Ctrl+K ou le bouton « Rechercher » : la vue de la barre prend le clavier, son champ cherche. Un overlay déjà ouvert n'est
// pas remplacé.
function ouvrirPalette() {
  if (overlayOuvert || !barreView) return
  palette = entreesPalette('')
  ouvrirOverlay()
  if (!overlayOuvert) {
    palette = null
    return
  }
  barreView.webContents.focus()
  envoyerAuxInterfaces('browser:palette', palette)
}

// `cle` est celle de la ligne affichée : si la liste a changé entre-temps (frappe puis Entrée), le choix est refusé.
function choisirPalette(index: number, cle: string) {
  const entree = palette?.[index]
  if (!entree || entree.cle !== cle) return
  fermerOverlay()
  if (entree.kind === 'onglet') activerAutreOnglet(entree.cle)
  else if (entree.kind === 'espace') {
    const id = Number(entree.cle)
    if (espaces.some((espace) => espace.id === id)) changerEspace(id)
  } else if (entree.kind === 'favori') {
    ouvrirFavori(entree.cle)
    activeRecord()?.view.webContents.focus()
  } else if (entree.kind === 'historique') {
    if (adresseWeb(entree.cle)) createTab(entree.cle)
    activeRecord()?.view.webContents.focus()
  } else actionPalette(entree.cle as ActionPalette)
}

function actionPalette(action: ActionPalette) {
  if (action === 'nouvel-onglet') {
    createTab()
    focaliserAdresse()
  } else if (action === 'rouvrir-onglet') {
    rouvrirOnglet()
    activeRecord()?.view.webContents.focus()
  } else if (action === 'fermer-onglet') {
    const actif = activeRecord()
    if (actif) closeTab(actif.data.id)
    activeRecord()?.view.webContents.focus()
  } else if (action === 'epingler-onglet') {
    const actif = activeRecord()
    if (actif) actionOnglet(actif.data.id, 'epingler')
    activeRecord()?.view.webContents.focus()
  } else if (action === 'theme') appliquerTheme(themeEffectif() === 'dark' ? 'light' : 'dark')
  else agirSurBarre('toggle-pin')
}

// Navigation de l'onglet actif vers un texte tapé ou une adresse (barre d'adresse, suggestions).
function naviguer(texte: string) {
  const record = activeRecord()
  if (!record) return
  const normalized = normalizeUrl(texte)
  record.data.url = normalized
  void record.view.webContents.loadURL(normalized).catch(console.error)
  broadcastState()
}

// Suggestions (ARB-53) : liste pour le texte tapé, affichée dans l'overlay sous le champ. Une liste vide, ou un overlay
// déjà pris par autre chose, ne laisse rien d'ouvert.
function proposerSuggestions(texte: string, ancre: SuggestionsState['anchor']) {
  if (!texte) return fermerSuggestions()
  if (overlayOuvert && !suggestions) return
  let pages: ReturnType<typeof rechercherPages> = []
  try {
    pages = base ? rechercherPages(base, texte, SUGGESTIONS_MAX) : []
  } catch (erreur) {
    console.error('Historique non lu pour les suggestions :', erreur)
  }
  const items = construireSuggestions(texte, normalizeUrl(texte), pages, modeleDe(moteur))
  if (!items.length) return fermerSuggestions()
  suggestions = { items, selection: -1, anchor: ancre }
  ouvrirOverlay()
  // Fenêtre ou vue de la barre absente (démarrage, fermeture) : l'overlay ne s'est pas ouvert, la liste ne doit pas rester.
  if (!overlayOuvert) {
    suggestions = null
    return
  }
  envoyerAuxInterfaces('browser:suggestions', suggestions)
}

function fermerSuggestions() {
  if (suggestions) fermerOverlay()
}

// Un clic dans la page ou dans la barre d'outils retire la barre non épinglée. Le clic, pas le focus : au démarrage le
// focus passe de lui-même d'une vue à l'autre, et une page le reprend à la fin de son chargement.
function masquerAuClic(contenu: WebContents) {
  contenu.on('before-mouse-event', (_event, souris) => {
    if (souris.type === 'mouseDown') agirSurBarre('hide')
  })
}

// Aperçu de l'adresse d'un lien survolé (ARB-36, décision 0003) : petite vue native, créée au premier survol, posée
// au bas de la page. Sans script ni IPC : le processus principal y écrit le texte (apercuUrl.ts).
let apercuView: WebContentsView | null = null
let apercuCharge = false
let apercuVisible = false
let apercuTexte = ''
let apercuCote: CoteApercu = 'gauche'
// ARB-126 : la même vue sert d'infobulle (ancrée à un bouton, au-dessus de la barre) ; `apercuEmplacement` est alors son rectangle.
let apercuMode: 'url' | 'infobulle' = 'url'
let apercuEmplacement: { x: number; y: number; width: number; height: number } | null = null
let apercuRetrait: ReturnType<typeof setTimeout> | null = null
// Minuteur de sécurité : une infobulle dont le retrait n'est jamais venu (souris perdue) disparaît seule.
let infobulleSecours: ReturnType<typeof setTimeout> | null = null
const DELAI_SECOURS_INFOBULLE = 10_000

function creerApercu(): WebContentsView {
  const vue = new WebContentsView({
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true }
  })
  vue.setBackgroundColor('#00000000')
  vue.setBorderRadius(RAYON_APERCU)
  const contenu = vue.webContents
  contenu.on('will-navigate', (event) => event.preventDefault())
  contenu.setWindowOpenHandler(() => ({ action: 'deny' }))
  contenu.on('did-finish-load', () => {
    apercuCharge = true
    dessinerApercu()
  })
  // La bulle gêne le lien qu'elle recouvre : sous la souris, elle passe de l'autre côté de la page (comme Chrome).
  contenu.on('before-mouse-event', (_event, souris) => {
    if (souris.type !== 'mouseMove' || !apercuVisible || apercuMode !== 'url') return
    apercuCote = apercuCote === 'gauche' ? 'droite' : 'gauche'
    placerApercuVue()
  })
  void contenu.loadURL(pageApercu())
  return vue
}

function dessinerApercu() {
  if (!apercuView || !apercuCharge) return
  apercuView.webContents.executeJavaScript(scriptApercu(apercuTexte, themeEffectif())).catch(() => {})
}

function placerApercuVue() {
  if (!apercuView || !apercuVisible) return
  apercuView.setBounds(
    apercuMode === 'infobulle' && apercuEmplacement
      ? apercuEmplacement
      : placerApercu(rectanglePage(), apercuTexte, apercuCote)
  )
}

function retirerApercu() {
  if (apercuRetrait) {
    clearTimeout(apercuRetrait)
    apercuRetrait = null
  }
  if (infobulleSecours) {
    clearTimeout(infobulleSecours)
    infobulleSecours = null
  }
  apercuTexte = ''
  apercuCote = 'gauche'
  apercuEmplacement = null
  if (!apercuVisible || !apercuView) return
  apercuVisible = false
  dessinerApercu()
  try {
    mainWindow?.contentView.removeChildView(apercuView)
  } catch {
    // La vue peut déjà être détachée.
  }
}

// Durée d'un fondu : nulle quand l'utilisateur a réduit les animations (le système aussi, la vue étant une page data:).
const dureeFondu = (ms: number) => (reglages.animationsReduites ? 0 : ms)

function afficherInfobulle(texte: unknown, ancre: unknown, origine: { x: number; y: number }) {
  if (!mainWindow || mainWindow.isDestroyed() || !barreView || overlayOuvert) return
  const fenetre = mainWindow.getContentBounds()
  const brut = ancre as Partial<{ x: number; y: number; width: number; height: number }> | undefined
  const rect = borner(brut, fenetre.width, fenetre.height)
  const libelle = texteInfobulle(texte)
  if (!rect || !libelle) return retirerInfobulle()
  if (apercuRetrait) {
    clearTimeout(apercuRetrait)
    apercuRetrait = null
  }
  apercuView ??= creerApercu()
  apercuMode = 'infobulle'
  apercuTexte = libelle
  apercuEmplacement = placerInfobulle(
    { ...rect, x: rect.x + origine.x, y: rect.y + origine.y },
    { x: 0, y: 0, width: fenetre.width, height: fenetre.height },
    libelle
  )
  apercuVisible = true
  dessinerApercu()
  apercuView.setBounds(apercuEmplacement)
  // Ajoutée en dernier, la bulle passe au-dessus de la barre : c'est dans la barre que se trouve l'ancre.
  mainWindow.contentView.addChildView(apercuView)
  apercuView.webContents.executeJavaScript(scriptOuverture(true, dureeFondu(DUREE_OUVERTURE))).catch(() => {})
  if (infobulleSecours) clearTimeout(infobulleSecours)
  infobulleSecours = setTimeout(() => {
    infobulleSecours = null
    retirerInfobulle()
  }, DELAI_SECOURS_INFOBULLE)
}

// Fermeture en fondu (150 ms) puis retrait de la vue ; `immediat` quand la barre ou un overlay va la recouvrir.
function retirerInfobulle(immediat = false) {
  if (apercuMode !== 'infobulle' || !apercuVisible || !apercuView) return
  const vue = apercuView
  if (immediat || reglages.animationsReduites) return retirerApercu()
  if (apercuRetrait) return
  vue.webContents.executeJavaScript(scriptOuverture(false, DUREE_FERMETURE)).catch(() => {})
  apercuRetrait = setTimeout(() => {
    apercuRetrait = null
    retirerApercu()
  }, DUREE_FERMETURE)
}

function afficherApercu(url: unknown) {
  if (!mainWindow || mainWindow.isDestroyed()) return
  const texte = texteApercu(url)
  if (!texte) return retirerApercu()
  if (apercuRetrait) {
    clearTimeout(apercuRetrait)
    apercuRetrait = null
  }
  // Venant d'une infobulle, la vue est déjà affichée mais pas au rang de l'aperçu : la barre doit repasser au-dessus.
  const dejaEnUrl = apercuVisible && apercuMode === 'url'
  apercuMode = 'url'
  apercuTexte = texte
  apercuView ??= creerApercu()
  apercuView.webContents.executeJavaScript(scriptOuverture(true, 0)).catch(() => {})
  dessinerApercu()
  apercuVisible = true
  placerApercuVue()
  if (dejaEnUrl) return
  mainWindow.contentView.addChildView(apercuView)
  // La barre et ses overlays restent au-dessus de la bulle.
  if (barreView) mainWindow.contentView.addChildView(barreView)
}

// Recherche dans la page (ARB-70) : petite vue d'interface (?vue=recherche) posée au coin haut-droit de la page, créée au
// premier Ctrl+F. Contrairement à un overlay (décision 0002), elle ne couvre pas la page : défilement et clics restent
// à la page, et la recherche reste ouverte jusqu'à Échap ou la croix. shortcut: une navigation de la page n'est pas
// suivie (le compteur reste celui de la page quittée jusqu'à la frappe suivante).
let rechercheView: WebContentsView | null = null
let rechercheVisible = false
// Page cherchée : celle de l'onglet actif à l'ouverture.
let rechercheContenu: WebContents | null = null

function creerRecherche(): WebContentsView {
  const vue = new WebContentsView({ webPreferences: PREFERENCES_INTERFACE })
  vue.setBackgroundColor('#00000000')
  vue.setBorderRadius(RAYON_PAGE)
  verrouillerInterface(vue.webContents)
  // Le focus ne se prend que dans une fenêtre active : sinon Windows la ramènerait au premier plan (comme ARB-112).
  vue.webContents.on('did-finish-load', () => {
    if (rechercheVisible && mainWindow?.isFocused()) focaliserRecherche(true)
  })
  // Un rendu planté ne se recharge pas : la vue est jetée, la prochaine ouverture en recrée une.
  vue.webContents.on('render-process-gone', () => {
    fermerRecherche()
    rechercheView = null
    if (!vue.webContents.isDestroyed()) vue.webContents.close()
  })
  chargerInterface(vue.webContents, 'recherche')
  return vue
}

function placerRechercheVue() {
  if (rechercheView && rechercheVisible) rechercheView.setBounds(placerRecherche(rectanglePage()))
}

// Le clavier va au champ, dont le texte est sélectionné (Ctrl+F sur une recherche ouverte). `nouvelle` : la recherche vient
// de s'ouvrir, le champ repart vide (le texte et le compteur de la précédente ne valent plus rien pour cette page).
function focaliserRecherche(nouvelle = false) {
  if (!rechercheView || rechercheView.webContents.isDestroyed()) return
  rechercheView.webContents.focus()
  rechercheView.webContents.send('browser:find-focus', nouvelle)
}

function ouvrirRecherche() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  if (rechercheVisible) return focaliserRecherche()
  const contenu = activeRecord()?.view.webContents
  if (!contenu || contenu.isDestroyed()) return
  rechercheView ??= creerRecherche()
  rechercheContenu = contenu
  rechercheVisible = true
  placerRechercheVue()
  mainWindow.contentView.addChildView(rechercheView)
  // La barre et ses overlays restent au-dessus de la recherche.
  if (barreView) mainWindow.contentView.addChildView(barreView)
  if (!rechercheView.webContents.isLoading()) focaliserRecherche(true)
}

// La sélection du résultat actif reste dans la page, comme Chrome. `rendreLeFocus` : fermeture voulue par l'utilisateur.
function fermerRecherche(rendreLeFocus = false) {
  if (rechercheContenu && !rechercheContenu.isDestroyed()) rechercheContenu.stopFindInPage('keepSelection')
  rechercheContenu = null
  if (!rechercheVisible) return
  rechercheVisible = false
  try {
    if (rechercheView) mainWindow?.contentView.removeChildView(rechercheView)
  } catch {
    // La vue peut déjà être détachée.
  }
  if (rendreLeFocus) activeRecord()?.view.webContents.focus()
}

// Peek (ARB-147) : aperçu d'un lien dans un panneau flottant au-dessus de la page, sans créer d'onglet. Deux vues natives,
// comme la recherche : la page du lien (session du profil de l'espace affiché, sandbox, aucune pop-up, web seulement) et sa
// barre d'actions (?vue=peek : onglet, vue partagée, fermer). Le panneau se ferme à l'activation d'un autre onglet, par Échap
// ou par la croix ; la page n'entre pas dans l'historique et n'est pas un onglet (ni veille, ni archive, ni session).
// shortcut: « Ouvrir dans un onglet » et « Vue partagée » rechargent le lien dans un onglet neuf (l'état de la page d'aperçu,
// défilement et formulaires, est perdu) ; à remplacer par le transfert de la vue si le rechargement gêne.
let peekPage: WebContentsView | null = null
let peekBarre: WebContentsView | null = null
// Onglet affiché à l'ouverture : en activer un autre ferme le panneau.
let peekOnglet: string | null = null

function placerPeekVues() {
  if (!peekPage || !peekBarre) return
  const { barre, page } = placerPeek(rectanglePage())
  peekBarre.setBounds(barre)
  peekPage.setBounds(page)
}

function envoyerInfoPeek() {
  if (!peekPage || !peekBarre || peekPage.webContents.isDestroyed() || peekBarre.webContents.isDestroyed()) return
  let hote = ''
  try {
    hote = new URL(peekPage.webContents.getURL()).hostname
  } catch {
    // Pas encore d'adresse : la barre garde son texte d'attente.
  }
  peekBarre.webContents.send('browser:peek-info', { titre: peekPage.webContents.getTitle(), hote })
}

function fermerPeek(rendreLeFocus = false) {
  const vues = [peekPage, peekBarre]
  peekPage = null
  peekBarre = null
  peekOnglet = null
  for (const vue of vues) {
    if (!vue) continue
    try {
      mainWindow?.contentView.removeChildView(vue)
    } catch {
      // La vue peut déjà être détachée.
    }
    if (!vue.webContents.isDestroyed()) vue.webContents.close()
  }
  if (rendreLeFocus && vues[0]) activeRecord()?.view.webContents.focus()
}

function ouvrirPeek(url: string) {
  if (!mainWindow || mainWindow.isDestroyed() || !adresseWeb(url) || !activeTabId) return
  fermerPeek()
  const page = nouvelleVue(espaceActif)
  const barre = new WebContentsView({ webPreferences: PREFERENCES_INTERFACE })
  barre.setBackgroundColor('#00000000')
  verrouillerInterface(barre.webContents)
  const contenu = page.webContents
  // La page du lien reste sur le web : ni pop-up, ni navigation ou redirection vers file:, data: ou autre schéma.
  contenu.setWindowOpenHandler(() => ({ action: 'deny' }))
  contenu.on('will-navigate', (event) => {
    if (!adresseWeb(event.url)) event.preventDefault()
  })
  contenu.on('will-redirect', (event) => {
    if (!adresseWeb(event.url)) event.preventDefault()
  })
  filtrerCadres(contenu) // ARB-139 : sous-cadres de la page d'aperçu
  // shortcut: seuls Échap et Ctrl+W agissent dans la page d'aperçu ; les raccourcis d'onglet (brancherRaccourcis) visent
  // l'onglet caché dessous et ne s'y branchent donc pas. À étendre si le besoin vient (Ctrl+L, Ctrl+K).
  contenu.on('before-input-event', (event, entree) => {
    if (entree.type !== 'keyDown' || entree.alt || entree.meta || entree.shift) return
    const echap = entree.key === 'Escape' && !entree.control
    const fermer = entree.key.toLowerCase() === 'w' && entree.control
    if (!echap && !fermer) return
    event.preventDefault()
    fermerPeek(true)
  })
  contenu.on('page-title-updated', envoyerInfoPeek)
  contenu.on('did-navigate', envoyerInfoPeek)
  // Un rendu planté ne se recharge pas : le panneau se ferme.
  // Un événement tardif d'un ancien panneau ne ferme pas le nouveau.
  contenu.on('render-process-gone', () => peekPage?.webContents === contenu && fermerPeek(true))
  barre.webContents.on('render-process-gone', () => peekBarre?.webContents === barre.webContents && fermerPeek(true))
  barre.webContents.on('did-finish-load', envoyerInfoPeek)
  chargerInterface(barre.webContents, 'peek')
  peekPage = page
  peekBarre = barre
  peekOnglet = activeTabId
  placerPeekVues()
  mainWindow.contentView.addChildView(page)
  mainWindow.contentView.addChildView(barre)
  // La barre latérale et ses overlays restent au-dessus du panneau.
  if (barreView) mainWindow.contentView.addChildView(barreView)
  // Un beforeunload qui annule laisserait la page vivante après la fermeture du panneau : on le passe outre.
  contenu.on('will-prevent-unload', (evenement) => evenement.preventDefault())
  // ERR_ABORTED (panneau fermé en cours de chargement, lien qui est un téléchargement) n'est pas une erreur à journaliser.
  contenu.loadURL(url).catch(() => undefined)
  contenu.focus()
}

function agirSurPeek(action: ActionPeek) {
  if (!peekPage || peekPage.webContents.isDestroyed()) return
  const url = peekPage.webContents.getURL()
  if (action === 'fermer') return fermerPeek(true)
  fermerPeek()
  if (!adresseWeb(url)) return
  const ancien = activeTabId
  const id = createTab(url)
  if (action === 'partage' && ancien) {
    // L'onglet neuf compte dans l'historique comme tout onglet ; on rend l'affichage à l'ancien puis on partage : l'actif à gauche.
    activerOnglet(ancien)
    actionOnglet(id, 'vue-partagee')
  }
  activeRecord()?.view.webContents.focus()
}

// Avis « pop-up bloquée » (ARB-108) : petite vue d'interface (?vue=popup) en bas à gauche de la page, comme la recherche et pour
// la même raison (elle ne couvre pas la page). Elle s'efface seule après AVIS_DUREE_MS ; l'icône de la barre d'adresse la rouvre.
let avisView: WebContentsView | null = null
let avisVisible = false
let avisOnglet: string | null = null
let avisMinuteur: NodeJS.Timeout | null = null

function creerAvis(): WebContentsView {
  const vue = new WebContentsView({ webPreferences: PREFERENCES_INTERFACE })
  vue.setBackgroundColor('#00000000')
  vue.setBorderRadius(RAYON_PAGE)
  verrouillerInterface(vue.webContents)
  // Un rendu planté ne se recharge pas : la vue est jetée, le prochain blocage en recrée une.
  vue.webContents.on('render-process-gone', () => {
    retirerAvis()
    avisView = null
    if (!vue.webContents.isDestroyed()) vue.webContents.close()
  })
  chargerInterface(vue.webContents, 'popup')
  return vue
}

function placerAvisVue() {
  if (avisView && avisVisible) avisView.setBounds(placerAvisPopup(rectanglePage()))
}

function retirerAvis() {
  if (avisMinuteur) clearTimeout(avisMinuteur)
  avisMinuteur = null
  avisOnglet = null
  if (!avisVisible) return
  avisVisible = false
  try {
    if (avisView) mainWindow?.contentView.removeChildView(avisView)
  } catch {
    // La vue peut déjà être détachée.
  }
}

function afficherAvis() {
  if (!mainWindow || mainWindow.isDestroyed() || !activeTabId || !activeRecord()?.popupsBloquees) return
  avisView ??= creerAvis()
  avisOnglet = activeTabId
  avisVisible = true
  placerAvisVue()
  mainWindow.contentView.addChildView(avisView)
  if (barreView) mainWindow.contentView.addChildView(barreView)
  if (avisMinuteur) clearTimeout(avisMinuteur)
  avisMinuteur = setTimeout(retirerAvis, AVIS_DUREE_MS)
}

// Une pop-up de la page de l'onglet `id` vient d'être refusée : l'icône s'allume (état) et l'avis s'affiche si l'onglet est affiché.
function signalerPopupBloquee(id: string) {
  const record = tabs.get(id)
  if (!record) return
  record.popupsBloquees++
  broadcastState()
  if (id === activeTabId) afficherAvis()
}

function updateTabFromView(id: string) {
  const record = tabs.get(id)
  if (!record) return
  const wc = record.view.webContents
  record.data = {
    ...record.data,
    title: wc.getTitle() || record.data.title || 'Nouvel onglet',
    url: wc.getURL() || record.data.url,
    isLoading: wc.isLoading(),
    audible: wc.isCurrentlyAudible(),
    muted: wc.audioMuted,
    canGoBack: wc.navigationHistory.canGoBack(),
    canGoForward: wc.navigationHistory.canGoForward()
  }
  broadcastState()
}

// Historique (ARB-51) : une navigation du cadre principal est une visite si elle mène à une autre adresse que la
// dernière visite de l'onglet. Un rechargement ou un changement de fragment n'en est pas une ; revenir en arrière vers
// une autre page, si.
function noterVisite(record: TabRecord, url: string) {
  if (estEspacePrive(record.espace)) return
  const adresse = adresseHistorique(url)
  if (adresse === record.adresseVisitee) return
  record.adresseVisitee = adresse
  if (!base || !adresse) return
  try {
    ajouterVisite(base, adresse)
  } catch (erreur) {
    console.error('Visite non enregistrée :', erreur)
  }
}

function nommerVisite(record: TabRecord, titre: string) {
  if (!base || !record.adresseVisitee) return
  try {
    nommerPage(base, record.adresseVisitee, titre)
  } catch (erreur) {
    console.error('Titre de la visite non enregistré :', erreur)
  }
}

// Ouvertures demandées par les pages (window.open, target=_blank) : seules les adresses web passent (ARB-102),
// sinon une page http ouvrirait file:// via loadURL depuis le processus principal, que Chromium ne bloque pas.
// Une page ne peut ouvrir que OUVERTURES_MAX onglets par fenêtre glissante, contre les rafales de window.open, et
// toutes les pages réunies OUVERTURES_MAX_TOTAL : chaque onglet ouvert ayant son propre quota, une page qui se
// rouvre en chaîne passerait sinon de 5 à 25 puis 125 onglets.
// Le rythme ne suffit pas : à 20 par 10 s, une page qui s'entretient remplirait la mémoire. Au-delà de
// ONGLETS_MAX_POUR_LES_PAGES onglets ouverts, les pages n'en ouvrent plus ; l'utilisateur, lui, le peut toujours.
const OUVERTURES_MAX = 5
const OUVERTURES_MAX_TOTAL = 20
const ONGLETS_MAX_POUR_LES_PAGES = 50
const FENETRE_OUVERTURES_MS = 10_000
const TOUTES_LES_PAGES = '*'
const ouvertures = new Map<string, number[]>()

function ouverturesRecentes(cle: string, maintenant: number): number[] {
  const recentes = (ouvertures.get(cle) ?? []).filter((instant) => maintenant - instant < FENETRE_OUVERTURES_MS)
  ouvertures.set(cle, recentes)
  return recentes
}

function ouvertureAutorisee(onglet: string, url: string): boolean {
  if (!/^https?:\/\//i.test(url) || tabs.size >= ONGLETS_MAX_POUR_LES_PAGES) return false
  const maintenant = Date.now()
  const parOnglet = ouverturesRecentes(onglet, maintenant)
  const total = ouverturesRecentes(TOUTES_LES_PAGES, maintenant)
  const autorisee = parOnglet.length < OUVERTURES_MAX && total.length < OUVERTURES_MAX_TOTAL
  if (autorisee) {
    parOnglet.push(maintenant)
    total.push(maintenant)
  }
  return autorisee
}

// Pop-up de connexion (ARB-16) : fenêtre fille de la fenêtre principale, même session (cookies de la page d'origine), sans
// accès Node ni preload, qui garde window.opener. Elle n'ouvre ni onglet ni fenêtre et ne navigue que vers le web.
// Le compteur monte à l'autorisation et redescend à la fermeture de la fenêtre.
// shortcut: si la création échoue après l'autorisation, la place reste prise ; l'utilisateur garde les onglets, relancer règle.
let popupsOuvertes = 0

function optionsPopup(features: string, sessionDeLaPage: Session): Electron.BrowserWindowConstructorOptions {
  const taille = tailleDePopup(features)
  const b = mainWindow?.getBounds()
  return {
    ...taille,
    // Electron fusionne les features de la page (x, y, frame, alwaysOnTop, modal…) : on impose les nôtres.
    ...(b
      ? { x: Math.round(b.x + (b.width - taille.width) / 2), y: Math.round(b.y + (b.height - taille.height) / 2) }
      : { center: true }),
    frame: true,
    alwaysOnTop: false,
    modal: false,
    fullscreen: false,
    fullscreenable: false,
    kiosk: false,
    transparent: false,
    parent: mainWindow ?? undefined,
    icon: CHEMIN_ICONE,
    autoHideMenuBar: true,
    backgroundColor: FOND_FENETRE[themeEffectif()],
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      // Celle de la page d'origine (ARB-65) : une connexion dans un espace isolé reste dans son espace.
      session: sessionDeLaPage
    }
  }
}

function suivrePopup(fenetre: BrowserWindow) {
  fenetre.removeMenu()
  fenetre.once('closed', () => {
    popupsOuvertes = Math.max(0, popupsOuvertes - 1)
  })
  const contenu = fenetre.webContents
  contenu.setWindowOpenHandler(() => ({ action: 'deny' }))
  contenu.on('will-navigate', (event, url) => {
    if (!/^https?:\/\//i.test(url)) event.preventDefault()
  })
  filtrerCadres(contenu) // ARB-139 : sous-cadres et redirections de la pop-up
  // Pas de barre d'adresse : l'hôte réel précède le titre, que la page contrôle, contre l'usurpation d'une fenêtre de connexion.
  contenu.on('page-title-updated', (event, titre) => {
    event.preventDefault()
    if (fenetre.isDestroyed()) return // un titre peut arriver après la fermeture de la pop-up
    let hote = ''
    try {
      hote = new URL(contenu.getURL()).host
    } catch {
      /* adresse pas encore connue */
    }
    fenetre.setTitle(hote ? `${hote} — ${titre}` : titre)
  })
}

// Sans menu d'application, F12 n'ouvre plus rien : on le garde en développement seulement. La touche arrive au
// webContents qui a le focus (l'interface ou la page d'un onglet) : on écoute les deux, et F12 ouvre toujours les
// DevTools de l'interface (règle 5). Tout F12 est consommé (relâchement et répétitions d'un appui long compris) ;
// seul le premier appui bascule les DevTools.
function brancherF12(contenu: WebContents) {
  if (!URL_DEV) return
  contenu.on('before-input-event', (event, input) => {
    if (input.key !== 'F12') return
    event.preventDefault()
    if (input.type === 'keyDown' && !input.isAutoRepeat) mainWindow?.webContents.toggleDevTools()
  })
}

function reculer() {
  const wc = activeRecord()?.view.webContents
  if (wc?.navigationHistory.canGoBack()) wc.navigationHistory.goBack()
}

function avancer() {
  const wc = activeRecord()?.view.webContents
  if (wc?.navigationHistory.canGoForward()) wc.navigationHistory.goForward()
}

function siteAutorisePopups(url: string, profil: number): boolean {
  const hote = hoteZoom(url)
  if (!base || !hote) return false
  try {
    return popupsAutorises(base, hotePourProfil(hote, profil))
  } catch (erreur) {
    console.error('Autorisation des pop-ups illisible, elles restent bloquées :', erreur)
    return false
  }
}

function toucher(id: string | null) {
  const record = id ? tabs.get(id) : undefined
  if (record) record.activite = Date.now()
}

function activerOnglet(id: string) {
  // Seul un onglet de l'espace affiché s'active ; un autre espace s'atteint par changerEspace (ARB-61).
  if (tabs.get(id)?.espace !== espaceActif) return
  // L'onglet qu'on quitte et celui qu'on prend viennent d'être utilisés (ARB-64).
  toucher(activeTabId)
  toucher(id)
  activeTabId = id
  setActiveView()
  updateTabFromView(id)
}

// Ctrl+Tab, Ctrl+1…9 : l'onglet visé devient actif et reprend le clavier, comme après Ctrl+W. Sans onglet visé, rien.
function activerAutreOnglet(id: string | null) {
  if (!id) return
  if (id !== activeTabId) activerOnglet(id)
  activeRecord()?.view.webContents.focus()
}

function recharger(sansCache: boolean) {
  const wc = activeRecord()?.view.webContents
  if (!wc || wc.isDestroyed()) return
  if (sansCache) wc.reloadIgnoringCache()
  else wc.reload()
}

// Ctrl+L depuis une page ou la barre latérale : le focus clavier passe à la fenêtre, puis l'interface sélectionne la
// barre d'adresse.
function focaliserAdresse() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.webContents.focus()
  mainWindow.webContents.send('browser:focus-address')
}

// Ctrl+=, Ctrl+- et Ctrl+0 zooment la page de l'onglet actif, jamais l'interface (le rôle zoom de l'ancien menu zoomait
// l'interface). Le facteur est mémorisé par site (ARB-71) et réappliqué à chaque navigation (`appliquerZoomSite`).
function zoomerPage(sens: SensZoom) {
  const contenu = activeRecord()?.view.webContents
  if (!contenu || contenu.isDestroyed()) return
  const facteur = palierZoom(contenu.getZoomFactor(), sens)
  contenu.setZoomFactor(facteur)
  const hote = hoteZoom(contenu.getURL())
  if (!base || !hote || estEspacePrive(activeRecord()?.espace)) return
  try {
    ecrireZoomSite(base, hotePourProfil(hote, profilDeEspace(activeRecord()?.espace ?? null)), facteur)
  } catch (erreur) {
    console.error('Zoom non enregistré :', erreur)
  }
}

// Zoom mémorisé du site que l'onglet vient d'atteindre, 100 % pour une page sans zoom ou hors web.
function appliquerZoomSite(contenu: Electron.WebContents, url: string, profil: number) {
  if (contenu.isDestroyed()) return
  const hote = hoteZoom(url)
  let facteur = 1
  if (base && hote) {
    try {
      facteur = lireZoomSite(base, hotePourProfil(hote, profil))
    } catch (erreur) {
      console.error('Zoom non relu :', erreur)
    }
  }
  contenu.setZoomFactor(facteur)
}

// F11 : plein écran de la fenêtre. La page et la barre suivent le redimensionnement qui en résulte.
function basculerPleinEcran() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.setFullScreen(!mainWindow.isFullScreen())
}

// Action du raccourci d'Arbalète que forme la touche, ou undefined. AltGr arrive comme Ctrl+Alt : il est écarté, sauf pour Ctrl+Alt+←/→ (espaces, ARB-66), qui ne produit aucun caractère.
function actionDuRaccourci(input: Electron.Input): (() => void) | undefined {
  // Disposition non latine (russe, grec…) : key est une lettre d'un autre alphabet, la touche physique (code) prend le
  // relais. Une lettre latine accentuée (é, è du BÉPO) garde son sens : Ctrl+é ne ferme pas l'onglet.
  const nonLatine = /^\p{L}$/u.test(input.key) && !/\p{Script=Latin}/u.test(input.key)
  const touche = nonLatine ? input.code.replace(/^Key/, '').toLowerCase() : input.key.toLowerCase()
  // Zoom de la page (ARB-107) : avant le test de Maj, qui permet Ctrl+Maj+= (le « + » du QWERTY) et Ctrl+Maj+0 (AZERTY).
  const zoom = sensDuZoom(input)
  if (zoom) return () => zoomerPage(zoom)
  if (input.key === 'F11' && !input.control && !input.alt && !input.shift && !input.meta) return basculerPleinEcran
  // Changement d'onglet et rechargement (ARB-19, ARB-21), avant le test de Maj : Ctrl+Maj+Tab et Ctrl+Maj+R en dépendent.
  const pas = pasDOnglet(input)
  if (pas) return () => activerAutreOnglet(ongletRelatif(ongletsVisibles(), activeTabId, pas))
  const pasEspace = pasDEspace(input)
  if (pasEspace)
    return () => {
      const cible = ongletRelatif(
        espaces.map((espace) => espace.id),
        espaceActif,
        pasEspace
      )
      if (cible !== null) changerEspace(cible)
    }
  const numero = numeroDOnglet(input)
  if (numero) return () => activerAutreOnglet(ongletNumero(ongletsVisibles(), numero))
  const recharge = rechargement(input, touche)
  if (recharge) return () => recharger(recharge === 'sans-cache')
  if (input.control && !input.alt && !input.meta) {
    if (input.shift) {
      if (touche === 'b') return () => agirSurBarre('toggle-pin')
      if (touche === 't')
        return () => {
          rouvrirOnglet()
          activeRecord()?.view.webContents.focus()
        }
      return undefined
    }
    // Comme Chrome : le nouvel onglet donne la main à la barre d'adresse, la fermeture à l'onglet qui devient actif.
    if (touche === 't')
      return () => {
        createTab()
        focaliserAdresse()
      }
    if (touche === 'w')
      return () => {
        if (activeTabId) closeTab(activeTabId)
        activeRecord()?.view.webContents.focus()
      }
    if (touche === 'l') return focaliserAdresse
    if (touche === 'f') return ouvrirRecherche
    if (touche === 'k') return ouvrirPalette
    if (touche === 'h') return ouvrirHistorique
  } else if (input.alt && !input.control && !input.shift && !input.meta) {
    if (input.key === 'ArrowLeft') return reculer
    if (input.key === 'ArrowRight') return avancer
  }
  return undefined
}

// Raccourcis d'Arbalète (ARB-18, ARB-107) : Ctrl+T, Ctrl+W, Ctrl+L, Alt+←/→, Ctrl+Maj+B, le zoom et F11 agissent quel que soit le
// webContents qui a le focus, la fenêtre, la barre latérale ou la page d'un onglet (règle 5). Le webContents ne reçoit
// pas la combinaison (relâchement et répétitions compris) ; seul le premier appui agit.
// Pendant un overlay, Échap le ferme où que soit le focus, et un raccourci le ferme avant d'agir (ARB-39).
function brancherRaccourcis(contenu: WebContents) {
  contenu.on('before-input-event', (event, input) => {
    if (input.key === 'Escape' && !input.control && !input.alt && !input.meta) {
      // Le relâchement de l'Échap qui a fermé l'overlay n'atteint pas non plus la page.
      if (input.type === 'keyUp' && echapAvale) {
        echapAvale = false
        event.preventDefault()
        return
      }
      if (overlayOuvert) {
        event.preventDefault()
        if (input.type === 'keyDown') {
          echapAvale = true
          fermerOverlay()
        }
        return
      }
    }
    const action = actionDuRaccourci(input)
    if (!action) return
    event.preventDefault()
    if (input.type === 'keyDown' && !input.isAutoRepeat) {
      fermerOverlay()
      action()
    }
  })
}

// Chargement paresseux (ARB-45) : la page d'un onglet n'est demandée qu'une fois, quand il est affiché.
function chargerOnglet(record: TabRecord) {
  if (record.chargee) return
  record.chargee = true
  void record.view.webContents.loadURL(record.data.url).catch((error) => {
    console.error('Navigation impossible:', error)
  })
}

// Un onglet restauré (ARB-45) s'ouvre en arrière-plan avec son titre enregistré ; sa page attend d'être affichée.
// Un onglet s'ouvre dans l'espace affiché ; un onglet restauré garde le sien (ARB-61).
function createTab(
  initialUrl = reglages.accueil,
  restaure?: { titre: string; espace?: number; epingle?: boolean; activite?: number; dossier?: number }
): string {
  const id = `tab-${nextTabNumber++}`
  const espaceDeLOnglet = restaure ? (restaure.espace ?? null) : espaceActif
  // Le dossier d'un onglet restauré doit exister dans l'espace de l'onglet (l'onglet a pu changer d'espace) ; jamais épinglé.
  const dossier = dossierAccepte(dossiersOnglets, restaure?.dossier, espaceDeLOnglet, !!restaure?.epingle)
    ? restaure?.dossier
    : undefined
  const view = nouvelleVue(espaceDeLOnglet)

  const record: TabRecord = {
    data: {
      id,
      title: restaure?.titre || 'Nouvel onglet',
      url: normalizeUrl(initialUrl),
      isLoading: !restaure,
      canGoBack: false,
      canGoForward: false,
      ...(restaure?.epingle ? { pinned: true } : {}),
      ...(dossier === undefined ? {} : { folder: dossier })
    },
    view,
    chargee: false,
    // Rouvrir un onglet restauré n'est pas une visite.
    adresseVisitee: restaure ? adresseHistorique(normalizeUrl(initialUrl)) : null,
    espace: espaceDeLOnglet,
    popupsBloquees: 0,
    permissionsUtilisees: new Set(),
    activite: restaure?.activite ?? Date.now()
  }
  tabs.set(id, record)
  brancherOnglet(id, record)

  if (!restaure) {
    toucher(activeTabId)
    activeTabId = id
    setActiveView()
  }
  broadcastState()
  return id
}

// Refus de permissions, téléchargements et périphériques d'une session (défaut ou partition d'un espace isolé, ARB-65).
function securiserSession(s: Session) {
  if (sessionsSecurisees.has(s)) return
  sessionsSecurisees.add(s)
  // ARB-15 : plein écran, caméra, micro, notifications et position se décident par site (hôte de la page de l'onglet, pas
  // celui d'un sous-cadre) ; tout le reste, et toute vue qui n'est pas la page de l'onglet actif, reste refusé.
  s.setPermissionRequestHandler((contenu, permission, callback, details) => {
    const permissions = permissionsDemandees(permission, details as { mediaTypes?: string[] })
    const hote = hoteZoom(contenu.getURL())
    if (!permissions || !hote) return callback(false)
    // Seule la page de l'onglet actif décide (ni vue d'interface, ni onglet masqué) ; un sous-cadre d'un autre site
    // n'hérite jamais du choix de la page, sauf le plein écran (vidéo intégrée), accordé d'office.
    if (contenu !== activeRecord()?.view.webContents) return callback(false)
    if (hoteZoom(details.requestingUrl ?? '') !== hote && permissions.some((p) => p !== 'plein-ecran'))
      return callback(false)
    const profil = profilDeEspace(activeRecord()?.espace ?? null)
    const decision = decisionSite(profil, hote, permissions)
    // Une permission accordée est notée sur l'onglet (indication d'usage, ARB-145) avant de répondre à la page.
    const record = activeRecord()
    const repondre = (accordee: boolean) => {
      if (accordee && record) noterUsage(record, permissions)
      callback(accordee)
    }
    if (decision !== 'demander') return repondre(decision === 'autoriser')
    // Mêmes hôte et permissions déjà en attente : une seule invite, qui répond aux deux demandes. File plafonnée.
    const cle = permissions.join()
    const existante = [invitePermission, ...invitesEnAttente].find(
      (i) => i && i.profil === profil && i.hote === hote && i.permissions.join() === cle
    )
    if (existante) {
      const premiere = existante.reponse
      existante.reponse = (accordee) => {
        premiere(accordee)
        repondre(accordee)
      }
      return
    }
    if (invitesEnAttente.length >= 5) return callback(false)
    invitesEnAttente.push({ hote, permissions, profil, reponse: repondre })
    afficherInvitePermission()
  })
  // Le refus vaut aussi pour les vérifications (navigator.permissions, accès sans demande) et les périphériques
  // (ARB-120) : sans ces gestionnaires, Electron les accorde et les pages se voient tout permis.
  // Téléchargements (ARB-55) : un échec (dossier illisible…) annule le téléchargement sans faire tomber le processus.
  s.on('will-download', (_event, item) => {
    try {
      telechargements.nouveau(item, s === sessionPrivee || s === sessionPriveeFermee)
    } catch (erreur) {
      console.error('Téléchargement refusé :', erreur)
      item.cancel()
    }
  })
  // Une vérification (navigator.permissions, Notification.permission) n'invite jamais : elle ne voit que le choix mémorisé.
  s.setPermissionCheckHandler((contenu, permission, origine, details) => {
    const permissions = permissionsDemandees(permission, details as { mediaType?: string })
    const hote = hoteZoom(contenu?.getURL() || origine)
    // Un sous-cadre d'un autre site ne lit pas le choix de la page.
    const demandeur = hoteZoom((details as { requestingUrl?: string }).requestingUrl || origine)
    if (permissions?.some((p) => p !== 'plein-ecran') && demandeur !== hote) return false
    return !!permissions && !!hote && decisionSite(profilDe(contenu, s), hote, permissions) === 'autoriser'
  })
  s.setDevicePermissionHandler(() => false)
  s.on('select-hid-device', (event, _details, callback) => {
    event.preventDefault()
    callback()
  })
  s.on('select-serial-port', (event, _portList, _webContents, callback) => {
    event.preventDefault()
    callback('')
  })
  s.on('select-usb-device', (event, _details, callback) => {
    event.preventDefault()
    callback()
  })
}

// Session des pages d'un espace (ARB-65, ARB-143) : la session du profil de l'espace. Chaque session
// reçoit les mêmes refus de permissions et la même prise en charge des téléchargements (`securiserSession`), une fois.
const sessionsSecurisees = new Set<Session>()

function profilDeEspace(espace: number | null): number {
  if (espace !== null && estEspacePrive(espace)) return PROFIL_PRIVE // aussi une fois l'espace fermé : jamais le principal
  return espaces.find((item) => item.id === espace)?.profil ?? PROFIL_PRINCIPAL
}

// Profil de la page d'un onglet ; sinon (pop-up de connexion, worker : `contenu` nul) celui de la session `s` qui pose la
// question, principal pour la session par défaut.
function profilDe(contenu: Electron.WebContents | null, s: Session): number {
  for (const record of tabs.values()) if (record.view.webContents === contenu) return profilDeEspace(record.espace)
  if (s === sessionPrivee || s === sessionPriveeFermee) return PROFIL_PRIVE
  for (const p of profils) if (p.partition && session.fromPartition(p.partition) === s) return p.id
  return PROFIL_PRINCIPAL
}

// Session d'un profil (ARB-143) : sa partition persistante, ou la session par défaut pour le profil principal et pour un
// profil inconnu (jamais une session vide qui perdrait les comptes).
function sessionProfil(profil: number): Session {
  if (profil === PROFIL_PRIVE && sessionPrivee) {
    securiserSession(sessionPrivee)
    return sessionPrivee
  }
  // Espace privé déjà fermé : jamais la session persistante, une partition en mémoire sans suite.
  if (profil === PROFIL_PRIVE) {
    sessionPriveeFermee ??= session.fromPartition('arbalete-prive-ferme')
    securiserSession(sessionPriveeFermee)
    return sessionPriveeFermee
  }
  const partition = profils.find((p) => p.id === profil)?.partition
  const s = partition ? session.fromPartition(partition) : session.defaultSession
  securiserSession(s)
  extensions?.preparer(profil, s).catch((erreur) => console.error('Extensions non préparées :', erreur))
  return s
}

function sessionEspace(espace: number | null): Session {
  return sessionProfil(profilDeEspace(espace))
}

function nouvelleVue(espace: number | null): WebContentsView {
  const view = new WebContentsView({
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      session: sessionEspace(espace)
    }
  })
  view.setBorderRadius(RAYON_PAGE)
  return view
}

// Câble les événements de la vue de l'onglet. Rappelé pour la vue neuve d'un onglet qui sort de veille (ARB-78) : l'état
// propre à une vue (`dernierGeste`, `blancDePage`…) vit dans cette fermeture et repart de zéro avec elle.
function brancherOnglet(id: string, record: TabRecord) {
  const view = record.view
  if (mainWindow) extensions?.ajouterOnglet(profilDeEspace(record.espace), view.webContents, mainWindow)
  view.webContents.on('enter-html-full-screen', () => entrerPleinEcranPage(view))
  view.webContents.on('leave-html-full-screen', () => sortirPleinEcranPage(view))
  view.webContents.on('page-title-updated', (_event, titre, explicite) => {
    // Sans <title>, Chromium donne l'adresse comme titre : l'historique garde alors le titre déjà connu.
    if (explicite) nommerVisite(record, titre)
    updateTabFromView(id)
  })
  view.webContents.on('did-navigate', (_event, url) => {
    noterVisite(record, url)
    appliquerZoomSite(view.webContents, url, profilDeEspace(record.espace))
    updateTabFromView(id)
  })
  view.webContents.on('did-navigate-in-page', (_event, url, cadrePrincipal) => {
    if (cadrePrincipal) noterVisite(record, url)
    updateTabFromView(id)
  })
  view.webContents.on('page-favicon-updated', (_event, favicons) => {
    record.data = { ...record.data, favicon: faviconAcceptable(favicons) }
    updateTabFromView(id)
  })
  view.webContents.on('audio-state-changed', () => updateTabFromView(id))
  // Résultat de la recherche (ARB-70) : seule la mise à jour finale compte, les autres arrivent avec un compte partiel.
  view.webContents.on('found-in-page', (_event, resultat) => {
    if (!resultat.finalUpdate || view.webContents !== rechercheContenu || !rechercheView) return
    rechercheView.webContents.send('browser:find-result', {
      active: resultat.activeMatchOrdinal,
      total: resultat.matches
    })
  })
  // État Error : le chargement de la page a échoué. -3 (ERR_ABORTED) est une navigation interrompue, pas une panne.
  view.webContents.on('did-fail-load', (_event, code, _desc, _url, cadrePrincipal) => {
    if (!cadrePrincipal || code === -3) return
    record.data = { ...record.data, error: true }
    updateTabFromView(id)
  })
  // ARB-97 : ni will-navigate ni will-frame-navigate ne sont émis pour about:blank, donc rien à annuler en amont.
  // Le chargement initial de l'onglet passe lui aussi par about:blank, mais sans cadre initiateur : seule une navigation
  // lancée par une page (initiator) est défaite, par un retour en arrière une fois validée (stop() ici plante Electron).
  // Chaque démarrage de navigation du cadre principal réécrit le drapeau : une navigation vers about:blank qui n'aboutit
  // pas ne laisse rien derrière elle.
  // shortcut: la page about:blank s'affiche un instant avant le retour ; une navigation de script vers about:blank remplace
  // la page dans l'historique, le retour va donc avant elle. Plafond des retours : aboutBlank.ts.
  let blancDePage = false
  let retoursBlanc: number[] = []
  view.webContents.on('did-start-navigation', (details) => {
    if (!details.isMainFrame || details.isSameDocument) return
    blancDePage = !!details.initiator && estAboutBlank(details.url)
    // Une autre page : les pop-ups bloquées sur la précédente ne la concernent plus (ARB-108).
    if (record.popupsBloquees || record.permissionsUtilisees.size) {
      record.popupsBloquees = 0
      record.permissionsUtilisees.clear()
      if (id === activeTabId) retirerAvis()
      broadcastState()
    }
  })
  view.webContents.on('did-navigate', (_event, url) => {
    const aDefaire = blancDePage && estAboutBlank(url)
    blancDePage = false
    if (!aDefaire || !view.webContents.navigationHistory.canGoBack()) return
    const suite = retourPermis(retoursBlanc, performance.now())
    if (!suite) return
    retoursBlanc = suite
    view.webContents.navigationHistory.goBack()
  })
  // Une navigation du cadre principal vers un autre document efface l'erreur ; un changement de fragment ne l'efface pas.
  view.webContents.on('did-start-navigation', (_event, _url, dansPage, cadrePrincipal) => {
    if (!cadrePrincipal || dansPage) return
    // Le favicon de l'ancien document ne suit pas : la nouvelle page en annonce un, ou l'icône générique revient.
    if (!record.data.error && !record.data.favicon) return
    record.data = { ...record.data, error: false, favicon: undefined }
    updateTabFromView(id)
  })
  view.webContents.on('update-target-url', (_event, url) => {
    if (id === activeTabId) afficherApercu(url)
  })
  // Le lien survolé disparaît avec la page qui le portait.
  view.webContents.on('did-start-navigation', (details) => {
    if (id === activeTabId && details.isMainFrame && !details.isSameDocument) retirerApercu()
  })
  view.webContents.on('did-start-loading', () => updateTabFromView(id))
  view.webContents.on('did-stop-loading', () => updateTabFromView(id))
  let dernierGeste: number | undefined
  view.webContents.on('input-event', (_event, entree) => {
    if (estGeste(entree.type)) dernierGeste = performance.now()
    // Vue partagée (ARB-72) : un clic dans l'autre page la rend active (elle a déjà le clavier).
    // shortcut: pas d'activation pendant le plein écran d'une page (elle quitterait le plein écran), l'autre moitié reste attachée, à revoir si la vidéo en vue partagée gêne.
    if (entree.type === 'mouseDown' && !pleinEcranPage && id !== activeTabId && dansPartage(partage, id))
      activerAutreOnglet(id)
  })
  view.webContents.setWindowOpenHandler(({ url, features, disposition }) => {
    // Une page d'un espace masqué n'ouvre rien : l'onglet surgirait dans l'espace affiché (ARB-61).
    if (record.espace !== espaceActif) return { action: 'deny' }
    // ARB-108 : sans geste récent de l'utilisateur, la page n'ouvre rien (refus tracé en console).
    // Un site que l'utilisateur a autorisé (avis de pop-up bloquée) ouvre sans geste.
    if (
      !gesteRecent(dernierGeste, performance.now()) &&
      !siteAutorisePopups(view.webContents.getURL(), profilDeEspace(record.espace))
    ) {
      console.warn(`Ouverture bloquée (aucun geste de l'utilisateur) : ${url}`)
      signalerPopupBloquee(id)
      return { action: 'deny' }
    }
    if (!ouvertureAutorisee(id, url)) return { action: 'deny' }
    // Seul l'onglet actif ouvre une pop-up : un onglet d'arrière-plan n'accapare pas les places d'une vraie connexion.
    if (estPopup(disposition) && id === activeTabId && popupsOuvertes < POPUPS_MAX) {
      popupsOuvertes++
      return { action: 'allow', overrideBrowserWindowOptions: optionsPopup(features, view.webContents.session) }
    }
    // Ctrl+clic : l'onglet s'ouvre en arrière-plan, l'onglet affiché garde le focus.
    const avant = activeTabId
    createTab(url)
    if (disposition === 'background-tab' && avant) activerOnglet(avant)
    return { action: 'deny' }
  })
  view.webContents.on('did-create-window', suivrePopup)
  view.webContents.on('will-navigate', (event, url) => {
    if (!navigationAutorisee(view.webContents.getURL(), url)) event.preventDefault()
  })
  filtrerCadres(view.webContents) // ARB-139
  view.webContents.on('context-menu', (_event, params) => ouvrirMenuPage(id, params))
  brancherF12(view.webContents)
  brancherRaccourcis(view.webContents)
  masquerAuClic(view.webContents)
}

function lireSessionSauvee(): OngletSauve[] {
  if (!base) return []
  try {
    return lireSession(base)
  } catch (erreur) {
    console.error('Session des onglets illisible, rien n’est restauré :', erreur)
    return []
  }
}

// Rouvre les onglets d'une session (ARB-45), dans leur ordre, après ceux déjà ouverts ; seul l'onglet actif de la
// session charge sa page. Renvoie false si rien n'a été rouvert.
function rouvrirSession(session: OngletSauve[]): boolean {
  const { onglets } = ongletsARestaurer(session)
  if (!onglets.length) return false
  // Chaque onglet retrouve son espace (ARB-61) ; l'onglet actif de chaque espace est celui que le changement d'espace
  // réactivera, celui de l'espace affiché l'est tout de suite.
  const rattaches = rattacherAuxEspaces(
    onglets,
    espaces.map((espace) => espace.id)
  )
  // L'activité écrite n'est pas rendue : le temps où Arbalète était fermée ne compte pas comme du temps laissé de côté.
  const ids = rattaches.map((onglet) =>
    createTab(onglet.url, {
      titre: onglet.titre,
      espace: onglet.espace,
      epingle: onglet.epingle,
      dossier: onglet.dossier
    })
  )
  for (const [espace, indice] of actifsParEspace(rattaches)) dernierActif.set(espace ?? null, ids[indice])
  const restaure = dernierActif.get(espaceActif)
  if (restaure && tabs.get(restaure)?.espace === espaceActif) activeTabId = restaure
  // Vue partagée (ARB-148) : rendue seulement si ses deux pages sont dans l'espace affiché et que l'une est l'onglet actif.
  const ancien = base ? lirePartage(lirePreference(base, 'partage'), ids) : null
  if (
    ancien &&
    !partage &&
    tabs.get(ancien.gauche)?.espace === espaceActif &&
    tabs.get(ancien.droite)?.espace === espaceActif &&
    dansPartage(ancien, activeTabId)
  )
    partage = ancien
  // Un espace affiché sans onglet restauré reçoit son onglet de l'appelant (démarrage), qui sait si une adresse de lancement
  // s'ouvre déjà dedans.
  if (ongletsVisibles().length) setActiveView()
  broadcastState()
  return true
}

// Au démarrage : rouvre la dernière session, ou la garde pour l'invite si Arbalète a été arrêté de force (ARB-46).
// Renvoie true si des onglets ont été rouverts.
function restaurerSession(): boolean {
  if (!base || tabs.size) return false
  const session = lireSessionSauvee()
  if (!precedenteInterrompue) return rouvrirSession(session)
  if (ongletsARestaurer(session).onglets.length) sessionProposee = session
  return false
}

function proposerRestauration() {
  envoyerAuxInterfaces('browser:restore-offer', sessionProposee !== null)
}

function repondreRestauration(reponse: RestoreAnswer) {
  const session = sessionProposee
  if (!session) return
  sessionProposee = null
  if (reponse === 'restore') {
    const demarrage = ongletDeDemarrage ? tabs.get(ongletDeDemarrage) : undefined
    const inutilise = demarrage && tabs.size === 1 && !demarrage.view.webContents.canGoBack()
    if (rouvrirSession(session) && inutilise) closeTab(demarrage.data.id, false)
  }
  proposerRestauration()
  // La session reprend son cours : celle qui est ouverte remplace l'interrompue, restaurée ou ignorée.
  sauvegardeSession.demander()
}

// Ctrl+Maj+T (ARB-20) : rouvre le dernier onglet fermé et l'active. Sans onglet fermé, ne fait rien.
let ongletsFermes: string[] = []
function rouvrirOnglet() {
  const dernier = depiler(ongletsFermes)
  if (!dernier) return
  ongletsFermes = dernier.reste
  createTab(dernier.url)
}

// `memoriser` : faux pour un onglet retiré par Arbalète (onglet de démarrage remplacé par la session), pas par l'utilisateur.
function closeTab(id: string, memoriser = true) {
  const record = tabs.get(id)
  if (!record) return
  if (memoriser && !estEspacePrive(record.espace)) ongletsFermes = empiler(ongletsFermes, record.data.url)
  if (mainWindow && !mainWindow.isDestroyed()) {
    try {
      mainWindow.contentView.removeChildView(record.view)
    } catch {}
  }
  extensions?.retirerOnglet(profilDeEspace(record.espace), record.view.webContents)
  record.view.webContents.close()
  const ordre = ongletsVisibles()
  tabs.delete(id)
  ouvertures.delete(id)
  // Fermer l'une des deux pages met fin à la vue partagée ; l'autre garde la place.
  const autrePage = partage?.gauche === id ? partage.droite : partage?.droite === id ? partage.gauche : null
  if (dansPartage(partage, id)) partage = null

  if (activeTabId === id) activeTabId = autrePage && tabs.has(autrePage) ? autrePage : ongletVoisin(ordre, id)
  // Le dernier onglet de l'espace affiché ferme : un nouvel onglet l'y remplace (les autres espaces gardent les leurs).
  if (!ongletsVisibles().length) createTab()
  else {
    setActiveView()
    broadcastState()
  }
}

// Menu d'un onglet (ARB-41). L'épinglage est écrit dans la session (ARB-64) : l'onglet épinglé garde sa place en tête de
// liste, n'est jamais archivé et se rouvre au démarrage.
function actionOnglet(id: string, action: ActionOnglet) {
  const record = tabs.get(id)
  if (!record) return
  if (action === 'dupliquer') {
    // Un onglet en erreur ou sur about:blank n'a pas d'adresse web : createTab en ferait une recherche.
    if (adresseWeb(record.data.url)) createTab(record.data.url)
  } else if (action === 'copier-adresse') {
    if (adresseWeb(record.data.url)) clipboard.writeText(record.data.url)
  } else if (action === 'epingler') {
    record.data.pinned = !record.data.pinned
    // Un onglet épinglé quitte son dossier : les épinglés ont leur propre groupe (ARB-69).
    if (record.data.pinned) delete record.data.folder
    broadcastState()
  } else if (action === 'vue-partagee') {
    // Seul un onglet de l'espace affiché (celui du menu) se partage ; l'actif est l'autre page.
    if (record.espace !== espaceActif) return
    const suivant = basculerPartage(partage, activeTabId, id)
    if (suivant === partage) return
    partage = suivant
    setActiveView()
    broadcastState()
  } else {
    for (const autre of ongletsAFermer(
      [...tabs.values()].filter((t) => t.espace === record.espace).map((t) => t.data),
      id
    ))
      closeTab(autre)
    activerOnglet(id)
  }
}

// Onglets du jour (ARB-64) : un onglet non épinglé, ni affiché ni sonore, laissé de côté plus longtemps que le délai choisi
// est rangé dans l'archive puis fermé. Rien n'est fermé si l'écriture de l'archive échoue, ni une page hors du web (elle ne
// se rouvrirait pas). Lancé peu après le démarrage, puis toutes les 10 minutes.
function archiverAnciens() {
  if (!base) return
  const maintenant = Date.now()
  const archivables = ongletsAArchiver(
    [...tabs.values()].map(({ data, espace, activite }) => ({
      id: data.id,
      epingle: !!data.pinned,
      affiche:
        data.id === (espace === espaceActif ? activeTabId : dernierActif.get(espace ?? null)) ||
        dansPartage(partage, data.id),
      sonore: !!data.audible,
      activite
    })),
    maintenant,
    reglages.archivageHeures
  )
    .filter((id) => adresseWeb(tabs.get(id)!.data.url) && !estEspacePrive(tabs.get(id)!.espace))
    // Au plus ce que l'archive garde : le surplus attend la passe suivante au lieu d'être fermé puis purgé.
    .slice(0, ARCHIVE_GARDEE_MAX)
  if (!archivables.length) return
  try {
    archiver(
      base,
      archivables.map((id) => {
        const { data, espace } = tabs.get(id)!
        return { url: data.url, titre: data.title, espace }
      }),
      maintenant
    )
  } catch (erreur) {
    console.error('Onglets non archivés :', erreur)
    return
  }
  for (const id of archivables) closeTab(id, false)
}

// Mise en veille (ARB-78) : la page d'un onglet non affiché, ni sonore, laissé de côté plus longtemps que le délai de
// Paramètres est fermée pour libérer son processus ; une vue neuve la remplace, dans l'état d'un onglet restauré (ARB-45) :
// titre, adresse et favicon restent, la page se recharge à l'affichage.
// shortcut: l'historique de navigation (Précédent / Suivant), le défilement et les formulaires non envoyés de la page sont
// perdus (la fermeture n'attend pas beforeunload) ; les garder demanderait de sérialiser l'historique, à faire si la mise en
// veille gêne en usage réel. Un appel micro / caméra sans son de sortie, un envoi en cours, un téléchargement blob: et une
// pop-up de connexion ouverte par la page sont coupés aussi : exclure les onglets qui capturent un média si cela arrive.
function endormir(id: string) {
  const record = tabs.get(id)
  if (!record || id === activeTabId || dansPartage(partage, id)) return
  renouvelerVue(id, record)
}

// Remplace la vue de l'onglet par une vue neuve, dans l'état d'un onglet restauré : mise en veille, ou changement de session
// de l'espace (ARB-65). La vue neuve prend la session que l'espace a à cet instant.
function renouvelerVue(id: string, record: TabRecord, profilAvant = profilDeEspace(record.espace)) {
  if (record.view === pleinEcranPage) sortirPleinEcranPage(record.view)
  if (peekOnglet === id) fermerPeek() // la page d'aperçu garderait l'ancienne session
  try {
    mainWindow?.contentView.removeChildView(record.view)
  } catch {
    // La vue peut déjà être détachée.
  }
  extensions?.retirerOnglet(profilAvant, record.view.webContents)
  record.view.webContents.close()
  record.view = nouvelleVue(record.espace)
  record.chargee = false
  record.popupsBloquees = 0
  record.permissionsUtilisees.clear()
  record.data = {
    ...record.data,
    isLoading: false,
    audible: false,
    muted: false,
    canGoBack: false,
    canGoForward: false,
    error: false
  }
  brancherOnglet(id, record)
  broadcastState()
}

async function endormirAnciens() {
  const aEndormir = ongletsAEndormir(
    [...tabs.values()].map(({ data, activite, chargee }) => ({
      id: data.id,
      affiche: data.id === activeTabId || dansPartage(partage, data.id),
      // Un onglet rendu muet par l'utilisateur joue peut-être encore : la vue neuve perdrait son réglage.
      sonore: !!data.audible || !!data.muted,
      enVeille: !chargee,
      activite
    })),
    Date.now(),
    reglages.veilleMinutes
  )
  // Une vidéo en image dans l'image (ARB-151) peut être muette : son onglet ne s'endort pas, sa fenêtre flottante se fermerait.
  const enPip = (id: string) => {
    const record = tabs.get(id)
    return record ? enImageDansImage(record.view.webContents) : Promise.resolve(true)
  }
  for (const id of await ongletsSansImageDansImage(aEndormir, enPip)) {
    try {
      endormir(id)
    } catch (erreur) {
      console.error('Onglet non mis en veille :', erreur)
    }
  }
}

// Mémoire des onglets (ARB-78), pour mesurer avant / après : processus des pages chargées, et nombre d'onglets sans page.
function mesurerMemoire(): MemoireOnglets {
  const enregistres = [...tabs.values()]
  const pids = enregistres.filter((r) => r.chargee).map((r) => r.view.webContents.getOSProcessId())
  const metriques = app.getAppMetrics().map((m) => ({ pid: m.pid, ko: m.memory.workingSetSize }))
  return { mo: memoireDesOnglets(pids, metriques), enVeille: enregistres.filter((r) => !r.chargee).length }
}

// Passe à un autre espace (ARB-61) : les onglets de l'espace choisi remplacent ceux affichés et son dernier onglet actif
// reprend la page ; faute d'onglet, un nouvel onglet s'y ouvre. Le choix est conservé au redémarrage.
function changerEspace(id: number) {
  if (id === espaceActif || !espaces.some((espace) => espace.id === id)) return
  if (activeTabId) dernierActif.set(espaceActif, activeTabId)
  toucher(activeTabId)
  // La vue partagée appartient à l'espace affiché : en changer la termine.
  partage = null
  espaceActif = id
  fermerSuggestions()
  if (base && !estEspacePrive(id)) {
    try {
      ecrireEspaceActif(base, id)
    } catch (erreur) {
      console.error('Espace actif non enregistré :', erreur)
    }
  }
  const memorise = dernierActif.get(id)
  const visibles = ongletsVisibles()
  const cible = memorise && tabs.get(memorise)?.espace === id ? memorise : visibles[visibles.length - 1]
  if (cible) {
    activerOnglet(cible)
    activeRecord()?.view.webContents.focus()
    broadcastState()
  } else {
    activeTabId = null
    createTab()
  }
}

// Gestion des espaces par l'utilisateur (ARB-62). Sans base (indisponible), il n'y a pas d'espaces à gérer : sans effet.
// Les erreurs de validation (nom vide ou trop long) remontent au renderer par le rejet de l'appel IPC.
function creerEspaceUtilisateur(nom: string) {
  if (!base) return
  const id = creerEspace(base, champsNouvelEspace(espaces, nom))
  espaces = relireEspaces(base)
  changerEspace(id)
}

function renommerEspace(id: number, nom: string) {
  if (estEspacePrive(id)) return
  const espace = espaces.find((item) => item.id === id)
  if (!base || !espace) return
  modifierEspace(base, id, { nom, couleur: espace.couleur, icone: espace.icone })
  espaces = relireEspaces(base)
  broadcastState()
}

// Couleur choisie par l'utilisateur (ARB-134) : le texte reçu n'est pas encore une couleur, `modifierEspace` refuse un nom hors de `COULEURS_ESPACE`.
function colorerEspace(id: number, couleur: string) {
  if (estEspacePrive(id)) return
  const espace = espaces.find((item) => item.id === id)
  if (!base || !espace) return
  modifierEspace(base, id, { nom: espace.nom, couleur: couleur as CouleurEspace, icone: espace.icone })
  espaces = relireEspaces(base)
  broadcastState()
}

// Efface cookies, cache et stockage d'une session de profil (ARB-143), sans toucher aux autres profils.
async function effacerSessionProfil(id: number) {
  // Un id inconnu ne doit jamais retomber sur la session par défaut (ce serait effacer le profil principal).
  if (!profils.some((p) => p.id === id)) throw new Error('Profil inconnu')
  const s = sessionProfil(id)
  // Attendu : l'erreur remonte à la modale plutôt que de laisser croire que les cookies sont effacés.
  await Promise.all([s.clearStorageData(), s.clearCache()])
}

// Sessions de travail nommées (ARB-154). Enregistrer garde les onglets web ouverts de tous les espaces (jamais ceux de l'espace
// privé, ARB-164) avec leur espace, leur dossier, leur épinglage et la vue partagée ; rouvrir ajoute ces onglets à ceux déjà
// ouverts, sans rien fermer ni écraser. shortcut: les onglets rouverts sont tous en chargement paresseux (seul l'actif de
// l'espace affiché charge sa page), sans choix « tout charger tout de suite » ; l'historique de chaque onglet n'est pas gardé.
function enregistrerSessionTravail(nom: unknown): number {
  if (!base) throw new Error('Base indisponible')
  const retenus = [...tabs.values()]
    .filter((r) => !estEspacePrive(r.espace) && adresseWeb(r.data.url) && r.data.url.length <= 2048)
    .slice(0, ONGLETS_SESSION_MAX)
  if (!retenus.length) throw new Error('Aucun onglet web à enregistrer')
  const nomsEspaces = new Map(espaces.map((e) => [e.id, e.nom]))
  const nomsDossiers = new Map(dossiersOnglets.map((d) => [d.id, d.nom]))
  const onglets = retenus.map(({ data, espace }): OngletSession => {
    const nomEspace = espace === null ? undefined : nomsEspaces.get(espace)
    const nomDossier = data.folder === undefined ? undefined : nomsDossiers.get(data.folder)
    return {
      url: sansIdentifiants(data.url),
      titre: data.title.slice(0, 300),
      ...(nomEspace ? { espace: nomEspace } : {}),
      ...(data.pinned ? { epingle: true } : {}),
      ...(nomDossier && !data.pinned ? { dossier: nomDossier } : {})
    }
  })
  const g = retenus.findIndex((r) => r.data.id === partage?.gauche)
  const d = retenus.findIndex((r) => r.data.id === partage?.droite)
  return creerSession(base, nom, {
    onglets,
    ...(partage && g >= 0 && d >= 0 ? { partage: { g, d, r: ratioBorne(partage.ratio) } } : {})
  })
}

function rouvrirSessionTravail(id: number) {
  if (!base) throw new Error('Base indisponible')
  if (estEspacePrive(espaceActif)) throw new Error('Une session ne se rouvre pas depuis un espace privé')
  const contenu = lireSessionTravail(base, id)
  if (!contenu) throw new Error('Session introuvable')
  if (!contenu.onglets.length) throw new Error('Session vide')
  // shortcut: plafond fixe ; chaque onglet crée une vue native tout de suite, au-delà le processus principal se fige.
  if (tabs.size + contenu.onglets.length > ONGLETS_ROUVRIR_MAX)
    throw new Error('Trop d’onglets ouverts pour rouvrir cette session')
  const ids = contenu.onglets.map((onglet) => {
    const espace = espaceCible(
      onglet.espace,
      espaces.filter((e) => !estEspacePrive(e.id)),
      espaceActif
    )
    // Le dossier du même nom de l'espace est réutilisé, sinon créé : un dossier existant n'est jamais remplacé.
    let dossier: number | undefined
    if (onglet.dossier && !onglet.epingle && espace !== null) {
      dossier = dossiersOnglets.find((d) => d.espace === espace && d.nom === onglet.dossier)?.id
      if (dossier === undefined) {
        // Un dossier impossible à créer ne doit pas laisser la réouverture à moitié faite : l'onglet va à la racine.
        try {
          dossier = creerDossierOnglet(base!, espace, onglet.dossier)
          dossiersOnglets = lireDossiersOnglets(base!)
        } catch {
          dossier = undefined
        }
      }
    }
    return createTab(onglet.url, { titre: onglet.titre, espace: espace ?? undefined, epingle: onglet.epingle, dossier })
  })
  fermerOverlay()
  const premier = ids.find((tabId) => tabs.get(tabId)?.espace === espaceActif)
  if (premier) activerOnglet(premier)
  const { partage: vue } = contenu
  if (vue && !partage && tabs.get(ids[vue.g])?.espace === espaceActif && tabs.get(ids[vue.d])?.espace === espaceActif) {
    partage = { gauche: ids[vue.g], droite: ids[vue.d], ratio: vue.r }
    activerOnglet(ids[vue.g])
  }
  broadcastState()
  activeRecord()?.view.webContents.focus()
}

// Cibles (ARB-158) : l'élément ajouté vient de la page de l'onglet actif, lue ici (adresse web sans identifiants, titre, capture
// réduite à 640 px en JPEG) ; l'interface ne fournit que le type et, pour une note, le texte. Rien n'est écrit depuis l'espace privé,
// pas même une note.
async function ajouterACible(id: number, type: unknown, texte: unknown): Promise<void> {
  if (!base) throw new Error('Base indisponible')
  if (!typeElementValide(type)) throw new Error("Type d'élément invalide")
  if (espaceActif !== null && estEspacePrive(espaceActif))
    throw new Error("Rien n'est ajouté depuis l'espace privé : il ne laisse rien sur le disque")
  if (type === 'note') {
    const note = noteValide(texte)
    if (!note) throw new Error('Note vide ou trop longue')
    ajouterElement(base, id, { type, titre: '', texte: note })
    return
  }
  const record = activeRecord()
  if (!record || estEspacePrive(record.espace)) throw new Error('Aucune page à ajouter')
  if (record.data.url.length > LONGUEUR_MAX_ADRESSE) throw new Error('Adresse de la page trop longue')
  const url = adresseSource(record.data.url)
  if (!url) throw new Error('Seule une page web peut être ajoutée')
  const titre = record.data.title.slice(0, LONGUEUR_MAX_TITRE) || new URL(url).hostname
  if (type === 'lien') {
    ajouterElement(base, id, { type, titre, url })
    return
  }
  // Une page tout juste affichée n'est pas toujours prête à être capturée : jusqu'à trois essais, 200 ms d'écart.
  let image = await record.view.webContents.capturePage().catch(() => null)
  for (let essai = 0; (!image || image.isEmpty()) && essai < 2; essai++) {
    await new Promise((resolve) => setTimeout(resolve, 200))
    image = await record.view.webContents.capturePage().catch(() => null)
  }
  if (!image || image.isEmpty()) throw new Error('Capture impossible pour cette page')
  // La page a pu changer pendant l'attente : la capture ne doit pas porter l'adresse d'une autre page.
  if (record.data.url !== url && adresseSource(record.data.url) !== url)
    throw new Error('La page a changé pendant la capture')
  if (image.getSize().width > LARGEUR_CAPTURE) image = image.resize({ width: LARGEUR_CAPTURE })
  let jpeg: Buffer | undefined
  for (const qualite of [70, 45]) {
    const essai = image.toJPEG(qualite)
    if (essai.length > 0 && essai.length <= OCTETS_CAPTURE_MAX) {
      jpeg = essai
      break
    }
  }
  if (!jpeg) throw new Error('Capture vide ou trop lourde')
  ajouterElement(base, id, { type, titre, url, image: jpeg })
}

// Routage des liens (ARB-149) : un lien venu d'une autre application (lancement, second lancement) s'ouvre dans l'espace de la
// première règle active qui lui correspond, sinon dans l'espace affiché. Seul un nouvel onglet est créé : aucune page déjà ouverte
// n'est déplacée ni rechargée. Depuis un espace privé, un lien n'en sort jamais. Comme tout changement d'espace, l'espace affiché
// est écrit (il revient au prochain démarrage).
// shortcut: seuls les liens d'autres applications sont routés, pas ceux que les pages ouvrent (target=_blank) ; à étendre si besoin.
function ouvrirAdresseLancee(adresse: string) {
  let regles: ReturnType<typeof lireRegles> = []
  try {
    regles = base ? lireRegles(base) : []
  } catch (erreur) {
    console.error('Règles de routage illisibles :', erreur)
  }
  const cible = espaceDeDestination(
    regles,
    adresse,
    espaceActif ?? 0,
    espaces.map((e) => e.id),
    espaceActif !== null && estEspacePrive(espaceActif)
  )
  if (cible === null) {
    createTab(adresse)
    return
  }
  // L'onglet naît dans l'espace visé et y devient l'onglet mémorisé : changerEspace l'affiche sans rouvrir ni charger un autre
  // onglet, ni en créer un vide. Contrairement à un onglet restauré, sa première page est une visite.
  const id = createTab(adresse, { titre: '', espace: cible })
  const record = tabs.get(id)
  if (record) record.adresseVisitee = null
  dernierActif.set(cible, id)
  changerEspace(cible)
}

// Profils (ARB-143, décision 0007). Écrits en base avant de changer l'état (une erreur remonte à l'appelant).
function creerProfilUtilisateur(nom: string): number {
  if (!base) throw new Error('Base indisponible')
  const id = creerProfil(base, nom)
  profils = lireProfils(base)
  broadcastState()
  return id
}

function renommerProfilUtilisateur(id: number, nom: string) {
  if (!base) throw new Error('Base indisponible')
  if (renommerProfil(base, id, nom)) profils = lireProfils(base)
  broadcastState()
}

// Refusée tant que le profil a des espaces (`supprimerProfil`) ; ses comptes connectés sont effacés avec lui.
async function supprimerProfilUtilisateur(id: number) {
  if (!base) throw new Error('Base indisponible')
  const session = sessionProfil(id)
  const copies = extensions?.copies(id) ?? []
  const supprime = supprimerProfil(base, id)
  if (supprime) {
    // La suppression est faite : un fichier d'extension verrouillé (Windows) ne doit pas bloquer la suite.
    try {
      extensions?.effacerProfil(id, copies)
    } catch (erreur) {
      console.error('Copies d’extensions non effacées :', erreur)
    }
  }
  profils = lireProfils(base)
  broadcastState()
  // Attendu : une partition non effacée ne se nettoierait plus jamais (l'id n'est pas réutilisé), l'erreur remonte à la modale.
  if (supprime?.partition) await Promise.all([session.clearStorageData(), session.clearCache()])
}

// Change le profil d'un espace (ARB-65 pour le principe, ARB-143). Les onglets de l'espace changent de session : leur page est
// fermée et rechargée dans la nouvelle (changer de profil déconnecte les comptes de l'ancien). Écrit en base avant l'état.
// shortcut: la page perd Précédent / Suivant, défilement et formulaires non envoyés (comme la mise en veille, ARB-78) ; une
// confirmation avant de basculer reste à faire si cela gêne en usage réel.
function profilerEspaceUtilisateur(id: number, profil: number) {
  if (estEspacePrive(id) || estProfilPrive(profil)) return
  const espace = espaces.find((item) => item.id === id)
  if (!base || !espace || espace.profil === profil) return
  const profilAvant = profilDeEspace(id)
  if (!definirProfilEspace(base, id, profil)) return
  espaces = relireEspaces(base)
  // La vue partagée tient deux pages de l'ancienne session : elle se termine si l'une est de l'espace.
  if ([partage?.gauche, partage?.droite].some((tabId) => tabId && tabs.get(tabId)?.espace === id)) partage = null
  for (const [ongletId, onglet] of tabs) {
    if (onglet.espace !== id) continue
    try {
      renouvelerVue(ongletId, onglet, profilAvant)
    } catch (erreur) {
      console.error('Onglet non basculé dans la nouvelle session :', erreur)
    }
  }
  setActiveView()
  broadcastState()
}

function deplacerEspace(id: number, sens: -1 | 1) {
  if (estEspacePrive(id)) return
  if (!base || !espaces.some((item) => item.id === id)) return
  ordonnerEspaces(
    base,
    ordreApresDeplacement(
      espaces.filter((item) => !estEspacePrive(item.id)).map((item) => item.id),
      id,
      sens
    )
  )
  espaces = relireEspaces(base)
  broadcastState()
}

// Les onglets de l'espace supprimé sont fermés (sans être mémorisés pour Ctrl+Maj+T : ils rouvriraient dans un autre espace).
// Le dernier espace ne se supprime pas : l'interface en a toujours un à afficher. Si l'espace supprimé est affiché, on passe
// d'abord à son voisin (celui de dessous, sinon celui de dessus).
// Espace privé (ARB-164) : ouvre la session en mémoire et affiche l'espace ; fermer ses onglets et l'efface.
function ouvrirEspacePrive() {
  if (!base) return
  if (!sessionPrivee) {
    numeroSessionPrivee += 1
    sessionPrivee = session.fromPartition(partitionPrivee(numeroSessionPrivee))
    espaces = relireEspaces(base)
  }
  if (espaceActif !== ESPACE_PRIVE) espaceAvantPrive = espaceActif
  changerEspace(ESPACE_PRIVE)
}

async function fermerEspacePrive() {
  const s = sessionPrivee
  if (!s) return
  if (espaceActif === ESPACE_PRIVE) {
    const autre =
      espaces.find((item) => item.id === espaceAvantPrive) ?? espaces.find((item) => item.id !== ESPACE_PRIVE)
    if (autre) changerEspace(autre.id)
  }
  for (const [ongletId, onglet] of [...tabs]) if (onglet.espace === ESPACE_PRIVE) closeTab(ongletId, false)
  dernierActif.delete(ESPACE_PRIVE)
  for (const fenetre of BrowserWindow.getAllWindows()) if (fenetre.webContents.session === s) fenetre.close() // pop-ups
  telechargements.retirerPrives()
  // L'aperçu d'un lien ouvert depuis l'espace privé partage sa session ; celui d'un autre espace reste.
  if (peekPage && !peekPage.webContents.isDestroyed() && peekPage.webContents.session === s) fermerPeek()
  sessionPrivee = null
  espaces = avecEspacePrive(espaces, false)
  broadcastState()
  // Cookies, stockage et cache de la session : en mémoire, ils partent avec elle ; on les vide aussi sans attendre.
  await s.clearStorageData().catch(() => undefined)
  await s.clearCache().catch(() => undefined)
}

function supprimerEspaceUtilisateur(id: number) {
  if (estEspacePrive(id)) {
    void fermerEspacePrive()
    return
  }
  // L'espace privé n'est pas en base : il ne compte ni pour le dernier espace ni comme voisin à afficher.
  const reels = espaces.filter((item) => !estEspacePrive(item.id))
  const index = reels.findIndex((item) => item.id === id)
  if (!base || index < 0 || reels.length < 2) return
  if (id === espaceActif) changerEspace((reels[index + 1] ?? reels[index - 1]).id)
  supprimerEspace(base, id)
  espaces = relireEspaces(base)
  dossiersOnglets = lireDossiersOnglets(base) // supprimés avec l'espace (ARB-69)
  dernierActif.delete(id)
  for (const [ongletId, onglet] of [...tabs]) if (onglet.espace === id) closeTab(ongletId, false)
  // Les comptes connectés restent au profil de l'espace (ARB-143) : seul « Effacer les données du profil » les retire.
  broadcastState()
}

// Dossiers d'onglets (ARB-69), dans l'espace affiché. Écrits en base avant de changer l'état (une erreur remonte à l'appelant) ;
// l'appartenance d'un onglet suit la session. Sans base ou sans espace, il n'y a pas de dossiers : sans effet.
const NOM_NOUVEAU_DOSSIER = 'Nouveau dossier'

function creerDossierOngletUtilisateur(): number | null {
  if (!base || espaceActif === null || estEspacePrive(espaceActif)) return null
  const id = creerDossierOnglet(base, espaceActif, NOM_NOUVEAU_DOSSIER)
  dossiersOnglets = lireDossiersOnglets(base)
  broadcastState()
  return id
}

function modifierDossierOnglet(id: number, agir: (db: DatabaseSync, dossier: DossierOngletEspace) => void) {
  const dossier = dossiersOnglets.find((item) => item.id === id && item.espace === espaceActif)
  if (!base || !dossier) return
  agir(base, dossier)
  dossiersOnglets = lireDossiersOnglets(base)
  broadcastState()
}

function supprimerDossierOngletUtilisateur(id: number) {
  modifierDossierOnglet(id, (db) => {
    supprimerDossierOnglet(db, id)
    for (const { data } of tabs.values()) if (data.folder === id) delete data.folder
  })
}

// Range un onglet non épinglé dans un dossier de son espace, ou le remet à la racine (null).
function rangerOnglet(tabId: string, dossier: number | null) {
  const record = tabs.get(tabId)
  if (!record) return
  if (dossier === null) delete record.data.folder
  else if (dossierAccepte(dossiersOnglets, dossier, record.espace, !!record.data.pinned)) record.data.folder = dossier
  else return
  broadcastState()
}

function activeRecord(): TabRecord | undefined {
  return activeTabId ? tabs.get(activeTabId) : undefined
}

// L'interface est servie par Vite en développement (ELECTRON_RENDERER_URL) et depuis out/renderer en build.
// Lue une seule fois (ARB-105) ; une app empaquetée ignore la variable.
const URL_DEV = lireUrlDev(process.env.ELECTRON_RENDERER_URL, app.isPackaged)

function estUrlInterface(url: string): boolean {
  let adresse: URL
  try {
    adresse = new URL(url)
  } catch {
    return false
  }
  if (URL_DEV) return adresse.origin === URL_DEV.origin
  return estAdresseInterface(url)
}

// Seul le cadre principal des vues de l'interface (fenêtre et barre latérale) pilote le processus principal (ARB-14) :
// une autre page qui obtiendrait le preload, un iframe ou une fenêtre intruse est refusé.
function emetteurAutorise(event: IpcMainEvent | IpcMainInvokeEvent): boolean {
  const cadre = event.senderFrame
  const autorise =
    contenusInterface().includes(event.sender) && cadre !== null && cadre.parent === null && estUrlInterface(cadre.url)
  if (!autorise) console.warn(`IPC refusé : émetteur non autorisé (${cadre?.url ?? 'cadre détruit'})`)
  return autorise
}

function traiter(canal: string, gestionnaire: (...args: unknown[]) => unknown) {
  ipcMain.handle(canal, (event, ...args) => {
    if (!emetteurAutorise(event)) throw new Error('Émetteur IPC non autorisé')
    return gestionnaire(...args)
  })
}

function exigerTexte(valeur: unknown): string {
  if (typeof valeur !== 'string') throw new Error('Argument IPC invalide : texte attendu')
  return valeur
}

function exigerEntier(valeur: unknown): number {
  if (typeof valeur !== 'number' || !Number.isSafeInteger(valeur))
    throw new Error('Argument IPC invalide : entier attendu')
  return valeur
}

function exigerSens(valeur: unknown): -1 | 1 {
  if (valeur !== -1 && valeur !== 1) throw new Error('Argument IPC invalide : -1 ou 1 attendu')
  return valeur
}

const PREFERENCES_INTERFACE = {
  preload: join(__dirname, '../preload/index.js'),
  contextIsolation: true,
  nodeIntegration: false,
  sandbox: true
}

// L'interface ne navigue jamais et n'ouvre aucune fenêtre (ARB-12) : un lien glissé sur la barre
// latérale ou un script injecté ne peut pas remplacer l'interface, qui garde l'accès au preload.
function verrouillerInterface(contenu: WebContents) {
  contenu.on('will-navigate', (event) => event.preventDefault())
  contenu.setWindowOpenHandler(() => ({ action: 'deny' }))
  contenu.on('will-attach-webview', (event) => event.preventDefault())
  brancherF12(contenu)
  brancherRaccourcis(contenu)
}

// Même page que la fenêtre, avec ?vue=barre : le renderer n'y affiche que la barre latérale.
function chargerInterface(contenu: WebContents, vue?: string) {
  if (URL_DEV) {
    const url = new URL(URL_DEV)
    if (vue) url.searchParams.set('vue', vue)
    void contenu.loadURL(url.href)
  } else {
    const url = new URL(PAGE_INTERFACE)
    if (vue) url.searchParams.set('vue', vue)
    void contenu.loadURL(url.href)
  }
}

function createWindow(adresses: readonly string[] = []) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: FOND_FENETRE[themeEffectif()],
    title: 'Arbalète',
    // Fenêtre sans cadre (ARB-30) : 'hidden' garde le bord redimensionnable et les dispositions d'accrochage de Windows,
    // que frame: false perdrait ; les boutons natifs sont ceux de titleBarOverlay. La barre de contrôle sert de zone de
    // déplacement (styles.css).
    titleBarStyle: 'hidden',
    titleBarOverlay: overlayBoutons(),
    icon: CHEMIN_ICONE,
    autoHideMenuBar: true,
    webPreferences: PREFERENCES_INTERFACE
  })
  verrouillerInterface(mainWindow.webContents)
  masquerAuClic(mainWindow.webContents)
  chargerInterface(mainWindow.webContents)

  barreView = new WebContentsView({ webPreferences: PREFERENCES_INTERFACE })
  barreView.setBackgroundColor('#00000000')
  verrouillerInterface(barreView.webContents)
  chargerInterface(barreView.webContents, 'barre')
  // Au démarrage, le focus clavier revient sinon à la dernière vue chargée, parfois la barre masquée (ARB-110) : on
  // le rend à la page de l'onglet actif. À chaque chargement, pas seulement le premier : une vue rechargée (plantage,
  // HMR) reprend sinon le clavier masquée (ARB-113). Si la fenêtre n'a pas le focus (l'utilisateur est passé à une
  // autre application), focus() la ramènerait au premier plan sous Windows : on attend qu'elle le reprenne d'elle-même
  // (ARB-112).
  const rendreLeFocusALaPage = () => {
    if (!barre.open) activeRecord()?.view.webContents.focus()
  }
  barreView.webContents.on('did-finish-load', () => {
    if (!mainWindow) return
    if (mainWindow.isFocused()) rendreLeFocusALaPage()
    else {
      // Un seul écouteur en attente, même si la barre se recharge plusieurs fois en arrière-plan.
      mainWindow.off('focus', rendreLeFocusALaPage)
      mainWindow.once('focus', rendreLeFocusALaPage)
    }
  })
  // Une vue de la barre rechargée ou plantée n'affiche plus l'overlay : il se ferme, sinon une vue transparente couvrirait
  // la fenêtre et prendrait tous les clics.
  barreView.webContents.on('did-start-loading', fermerOverlay)
  barreView.webContents.on('render-process-gone', fermerOverlay)
  mainWindow.contentView.addChildView(barreView)
  placerBarre()

  mainWindow.on('resize', () => {
    placerPage()
    placerBarre()
    placerRechercheVue()
    placerAvisVue()
    placerPeekVues()
  })
  // Comme un menu, un overlay se ferme quand la fenêtre perd le focus (Alt+Tab, clic dans une autre application).
  // F11 (ou tout autre retour de la fenêtre à la normale) pendant un plein écran de la page : la page en sort aussi.
  mainWindow.on('leave-full-screen', () => {
    if (pleinEcranPage) sortirPleinEcranPage(pleinEcranPage)
  })
  mainWindow.on('blur', () => {
    if (!boiteFichierOuverte) fermerOverlay()
  })
  // Avant que les vues des onglets disparaissent : la session écrite est celle que l'utilisateur ferme.
  mainWindow.on('close', () => sauvegardeSession.vider())
  mainWindow.on('closed', () => {
    fermerPeek()
    mainWindow = null
    barreView = null
    apercuView = null
    apercuCharge = false
    apercuVisible = false
    rechercheView = null
    rechercheVisible = false
    rechercheContenu = null
    if (avisMinuteur) clearTimeout(avisMinuteur)
    avisMinuteur = null
    avisView = null
    avisVisible = false
    avisOnglet = null
    overlayOuvert = false
    // Les pages en attente d'une réponse sont refusées, sans quoi leur callback reste ouvert et la file bloquée.
    const attente = [invitePermission, ...invitesEnAttente.splice(0)]
    invitePermission = null
    for (const invite of attente) invite?.reponse(false)
  })
  // Les adresses du lancement s'ouvrent après la session restaurée, la dernière au premier plan (ARB-117, ARB-45).
  const restauree = restaurerSession()
  if (adresses.length) adresses.forEach(ouvrirAdresseLancee)
  else if (!restauree || !ongletsVisibles().length) ongletDeDemarrage = createTab()
}

function versIncident(incident: IncidentBase): DataIncident {
  switch (incident.type) {
    case 'corrompue':
      return { kind: 'corrupted', backup: incident.copie, restored: incident.restauree }
    case 'plus-recente':
      return { kind: 'newer' }
    case 'indisponible':
      return { kind: 'unavailable' }
  }
}

function copieDeSecours(options: { seulementSiAncienne?: boolean } = {}) {
  if (!base || !cheminBase || copiesSuspendues) return
  try {
    sauvegarderBase(base, cheminBase, options)
  } catch (erreur) {
    console.error('Copie de secours de la base non écrite :', erreur)
  }
}

function exigerChoix<T extends string>(valeur: unknown, choix: readonly T[]): T {
  if (!choix.includes(valeur as T)) throw new Error(`Argument IPC invalide : ${choix.join(', ')} attendu`)
  return valeur as T
}

// ARB-140 : refus par défaut pour tout contenu web créé (garde-fou en profondeur) ; les gestionnaires propres
// à chaque vue (onglets, pop-ups, aperçus) s'y substituent ensuite, `setWindowOpenHandler` gardant le dernier posé.
app.on('web-contents-created', (_event, contenu) => {
  contenu.setWindowOpenHandler(() => ({ action: 'deny' }))
  contenu.on('will-attach-webview', (event) => event.preventDefault())
})

app.whenReady().then(() => {
  if (!instancePrincipale) return
  // Pas de menu d'application (ARB-101) : celui d'Electron, même masqué par autoHideMenuBar, ouvre les DevTools de
  // l'interface (Ctrl+Maj+I, avec window.arbalete dans la console) et la recharge (Ctrl+R). Les raccourcis
  // d'Arbalète passent par l'interface ou le processus principal, pas par ce menu.
  Menu.setApplicationMenu(null)
  servirInterface(protocol, RACINE_INTERFACE, (url) => net.fetch(url))

  cheminBase = join(app.getPath('userData'), 'arbalete.db')
  const ouverture = ouvrirBaseOuRecuperer(cheminBase)
  base = ouverture.db
  incidentBase = ouverture.incident && versIncident(ouverture.incident)
  if (base) {
    try {
      precedenteInterrompue = noterOuverture(base)
    } catch (erreur) {
      console.error('Ouverture de la session non notée :', erreur)
    }
    // Thème choisi (ARB-59), lu avant la création de la fenêtre pour que son fond natif soit le bon dès le départ.
    try {
      choixTheme = lireTheme(base)
    } catch (erreur) {
      console.error('Thème non relu :', erreur)
    }
    try {
      moteur = lireMoteur(base)
    } catch (erreur) {
      console.error('Moteur de recherche non relu :', erreur)
    }
    try {
      reglages = lireReglages(base)
    } catch (erreur) {
      console.error('Réglages non relus :', erreur)
    }
    // Extensions Chrome (ARB-144) : réglage maître et gestionnaire (la bibliothèque n'est chargée qu'au besoin, par require).
    try {
      // Figé au démarrage : un changement du réglage ne s'applique qu'au redémarrage.
      const actifAuDemarrage = lirePreference(base, 'extensions.actif') === '1'
      extensionsActif = actifAuDemarrage
      const db = base
      extensions = creerGestionnaireExtensions<Session, WebContents, BrowserWindow>({
        db,
        racine: join(app.getPath('userData'), 'extensions'),
        actif: () => actifAuDemarrage,
        creerBibliotheque: (s) => {
          const { ElectronChromeExtensions } = require('electron-chrome-extensions') as {
            ElectronChromeExtensions: typeof ElectronChromeExtensionsType
          }
          // Icônes de <browser-action-list> (ARB-160) : crx:// se traite sur la session de l'interface, celle de la fenêtre.
          ElectronChromeExtensions.handleCRXProtocol(session.defaultSession)
          return new ElectronChromeExtensions({ session: s })
        },
        charger: async (s, chemin) => (await s.extensions.loadExtension(chemin)).id,
        decharger: (s, id) => s.extensions.removeExtension(id),
        telecharger: (idStore) =>
          telechargerCrx(idStore, {
            requete: creerRequeteNet(net as unknown as FabriqueNet),
            versionChromium: process.versions.chrome
          })
      })
    } catch (erreur) {
      console.error('Extensions indisponibles :', erreur)
    }
    // Espaces (ARB-61) : créés au premier lancement, espace affiché relu avant la restauration de la session.
    try {
      profils = lireProfils(base)
      semerEspaces(base)
      espaces = relireEspaces(base)
      espaceActif = lireEspaceActif(base, espaces)
      dossiersOnglets = lireDossiersOnglets(base)
    } catch (erreur) {
      console.error('Espaces non relus :', erreur)
    }
    // Mode et largeur de la barre latérale (ARB-123), lus avant la création de la fenêtre.
    try {
      barre = lireBarre(base)
    } catch (erreur) {
      console.error('Barre latérale non relue :', erreur)
    }
    // Historique des téléchargements (ARB-55) : ceux restés actifs à l'arrêt précédent deviennent interrompus.
    telechargements.charger()
    // Une base neuve mise à la place d'une base corrompue sans copie utilisable ne doit pas écraser les copies qui
    // existent encore : aucune copie pendant cette session.
    copiesSuspendues = ouverture.incident?.type === 'corrompue' && !ouverture.incident.restauree
    // Copie de secours peu après le démarrage, si la dernière a plus de 24 h : une session qui ne se ferme jamais
    // normalement en a une, et la première fenêtre n'attend pas la copie.
    setTimeout(() => copieDeSecours({ seulementSiAncienne: true }), 30_000)
    setTimeout(archiverAnciens, 30_000)
    setInterval(archiverAnciens, 600_000).unref()
  }
  // Mise en veille (ARB-78) : ne dépend pas de la base, les onglets se rechargent depuis leur adresse.
  setInterval(endormirAnciens, 60_000).unref()
  // Mises à jour (ARB-77) : ne dépendent pas de la base.
  miseAJour.planifier()

  securiserSession(session.defaultSession)

  traiter('browser:get-state', () => stateSnapshot())
  traiter('browser:get-system-theme', () => (nativeTheme.shouldUseDarkColors ? 'dark' : 'light'))
  nativeTheme.on('updated', () => {
    envoyerAuxInterfaces('browser:system-theme', nativeTheme.shouldUseDarkColors ? 'dark' : 'light')
    appliquerThemeFenetre()
  })
  // Le thème choisi est tenu ici pour que la fenêtre et la barre latérale l'affichent ensemble.
  traiter('browser:get-theme', () => choixTheme)
  traiter('browser:set-theme', (valeur) => appliquerTheme(exigerChoix(valeur, THEMES)))
  traiter('browser:get-search-engine', () => ({ ...moteur }))
  traiter('browser:set-search-engine', (valeur) => appliquerMoteur(choixMoteurValide(valeur)))
  // Page Paramètres (ARB-57) : chaque réglage est validé ici ; le dossier se choisit dans une boîte système, jamais par un chemin
  // venu de l'interface.
  traiter('browser:get-settings', () => ({ ...reglages }))
  traiter('browser:set-home-page', (valeur) => {
    const accueil = accueilValide(valeur)
    if (!accueil) throw new Error('Argument IPC invalide : adresse http(s) attendue')
    appliquerReglages({ ...reglages, accueil })
  })
  traiter('browser:set-reduced-motion', (valeur) => {
    if (typeof valeur !== 'boolean') throw new Error('Argument IPC invalide : booléen attendu')
    appliquerReglages({ ...reglages, animationsReduites: valeur })
  })
  traiter('browser:set-archive-delay', (valeur) => {
    if (!delaiArchivageValide(valeur)) throw new Error('Argument IPC invalide : délai inconnu')
    appliquerReglages({ ...reglages, archivageHeures: valeur })
  })
  traiter('browser:set-sleep-delay', (valeur) => {
    if (!delaiVeilleValide(valeur)) throw new Error('Argument IPC invalide : délai inconnu')
    appliquerReglages({ ...reglages, veilleMinutes: valeur })
  })
  traiter('browser:get-memory', () => mesurerMemoire())
  ipcMain.handle('browser:set-download-folder', async (event, action) => {
    exigerBarre(event)
    if (exigerChoix(action, ['choisir', 'defaut'] as const) === 'defaut')
      return appliquerReglages({ ...reglages, dossierTelechargements: null })
    if (boiteFichierOuverte) return
    boiteFichierOuverte = true // la boîte prend le focus : sans ce drapeau, le blur de la fenêtre fermerait la modale sous elle
    let choix
    try {
      const options = {
        title: 'Dossier de téléchargement',
        defaultPath: reglages.dossierTelechargements ?? app.getPath('downloads'),
        properties: ['openDirectory' as const, 'createDirectory' as const]
      }
      choix = await (mainWindow ? dialog.showOpenDialog(mainWindow, options) : dialog.showOpenDialog(options))
    } finally {
      boiteFichierOuverte = false
    }
    const dossier = choix.filePaths[0]
    if (choix.canceled || !dossier) return
    if (dossier.length > CHEMIN_LONGUEUR_MAX) throw new Error('Chemin trop long')
    appliquerReglages({ ...reglages, dossierTelechargements: dossier })
  })
  traiter('browser:get-sidebar', () => ({ ...barre }))
  traiter('browser:set-sidebar', (valeur) =>
    agirSurBarre(exigerChoix(valeur, ['open', 'hide', 'toggle-pin', 'toggle-compact'] as const))
  )
  traiter('browser:set-sidebar-width', (valeur) => {
    if (typeof valeur !== 'number' || !Number.isFinite(valeur))
      throw new Error('Argument IPC invalide : nombre attendu')
    appliquerBarre({ ...barre, width: borneLargeurBarre(valeur) })
  })
  traiter('browser:get-overlay', () => overlayOuvert)
  traiter(
    'browser:get-permission-request',
    () => invitePermission && { hote: invitePermission.hote, permissions: invitePermission.permissions }
  )
  // Seule la vue de la barre, qui affiche l'invite, y répond.
  ipcMain.handle('browser:answer-permission', (event, valeur) => {
    if (!emetteurAutorise(event) || event.sender !== barreView?.webContents)
      throw new Error('Émetteur IPC non autorisé')
    repondreInvitePermission(exigerChoix(valeur, REPONSES_PERMISSION))
  })
  // Seule la vue de la barre rend les overlays : elle seule peut en ouvrir ou en fermer un (décision 0002).
  ipcMain.handle('browser:set-overlay', (event, valeur) => {
    if (!emetteurAutorise(event) || event.sender !== barreView?.webContents)
      throw new Error('Émetteur IPC non autorisé')
    if (typeof valeur !== 'boolean') throw new Error('Argument IPC invalide : booléen attendu')
    if (valeur) ouvrirOverlay()
    else {
      const liste = suggestions !== null
      fermerOverlay()
      // Un clic hors de la liste a donné le focus à la vue de la barre : le clavier revient à la fenêtre et à son champ.
      if (liste && mainWindow && !mainWindow.isDestroyed() && mainWindow.isFocused()) mainWindow.webContents.focus()
    }
  })
  traiter('browser:create-tab', (url) => createTab(url === undefined ? undefined : exigerTexte(url)))
  traiter('browser:close-tab', (id) => closeTab(exigerTexte(id)))
  traiter('browser:tab-action', (id, action) => {
    if (!estActionOnglet(action)) throw new Error('Argument IPC invalide : action inconnue')
    actionOnglet(exigerTexte(id), action)
  })
  // Réordonner (ARB-68) : l'index vise la liste de l'espace affiché ; la Map, et donc la session écrite, suit l'ordre.
  traiter('browser:move-tab', (id, index) => {
    const nouveau = reordonnerOnglets(tabs, ongletsVisibles(), exigerTexte(id), exigerEntier(index))
    tabs.clear()
    for (const [cle, record] of nouveau) tabs.set(cle, record)
    broadcastState()
  })
  // Dossiers d'onglets (ARB-69).
  traiter('browser:create-tab-folder', creerDossierOngletUtilisateur)
  traiter('browser:rename-tab-folder', (id, valeur) => {
    const nom = exigerTexte(valeur)
    modifierDossierOnglet(exigerEntier(id), (db, dossier) => renommerDossierOnglet(db, dossier.id, nom))
  })
  traiter('browser:toggle-tab-folder', (id) =>
    modifierDossierOnglet(exigerEntier(id), (db, dossier) => replierDossierOnglet(db, dossier.id, !dossier.replie))
  )
  traiter('browser:delete-tab-folder', (id) => supprimerDossierOngletUtilisateur(exigerEntier(id)))
  traiter('browser:set-tab-folder', (tabId, dossier) =>
    rangerOnglet(exigerTexte(tabId), dossier === null ? null : exigerEntier(dossier))
  )
  traiter('browser:activate-tab', (valeur) => {
    const id = exigerTexte(valeur)
    activerOnglet(id)
  })
  traiter('browser:navigate', (valeur) => {
    naviguer(exigerTexte(valeur))
    fermerSuggestions()
  })
  // Suggestions de la barre d'adresse (ARB-53). Le texte et les flèches viennent du champ, donc de la fenêtre seule ; la
  // vue de la barre n'affiche et ne fait que choisir une ligne (clic).
  const exigerFenetre = (event: IpcMainInvokeEvent) => {
    if (!emetteurAutorise(event) || event.sender !== mainWindow?.webContents)
      throw new Error('Émetteur IPC non autorisé')
  }
  ipcMain.handle('browser:suggest', (event, texte, ancre) => {
    exigerFenetre(event)
    const recherche = texteSuggestion(texte)
    const { width, height } = mainWindow!.getContentBounds()
    const zone = borner(ancre, width, height)
    if (!zone) throw new Error('Argument IPC invalide : rectangle attendu')
    proposerSuggestions(recherche, zone)
  })
  ipcMain.handle('browser:suggest-move', (event, pas) => {
    exigerFenetre(event)
    if (pas !== 1 && pas !== -1) throw new Error('Argument IPC invalide : 1 ou -1 attendu')
    if (!suggestions) return
    suggestions = { ...suggestions, selection: deplacerSelection(suggestions.selection, suggestions.items.length, pas) }
    envoyerAuxInterfaces('browser:suggestions', suggestions)
  })
  ipcMain.handle('browser:suggest-close', (event) => {
    exigerFenetre(event)
    fermerSuggestions()
  })
  // Un clic dans la vue de la barre (ligne donnée) ou Entrée dans le champ (ligne choisie aux flèches, sinon rien à faire).
  // Rend vrai si une ligne a été ouverte : sinon (liste déjà remplacée, aucune ligne choisie), le champ navigue lui-même.
  traiter('browser:suggest-choose', (valeur) => {
    if (!suggestions) return false
    const index =
      valeur === undefined
        ? indexValide(suggestions.selection, suggestions.items.length)
        : indexValide(valeur, suggestions.items.length)
    if (index === undefined) return false
    const url = suggestions.items[index].url
    fermerSuggestions()
    naviguer(url)
    activeRecord()?.view.webContents.focus()
    return true
  })
  traiter('browser:get-suggestions', () => suggestions)
  // Palette de commandes (ARB-67) : seule la vue de la barre, qui l'affiche et porte son champ, l'ouvre, cherche et choisit.
  const exigerBarre = (event: IpcMainInvokeEvent) => {
    if (!emetteurAutorise(event) || event.sender !== barreView?.webContents)
      throw new Error('Émetteur IPC non autorisé')
  }
  // Infobulle (ARB-126) : texte nettoyé et rectangle borné par le processus principal.
  // La barre de contrôle (fenêtre) et la barre latérale ont des boutons-icônes : les deux émettent, les autres vues non.
  const exigerBoutons = (event: IpcMainInvokeEvent) => {
    if (
      !emetteurAutorise(event) ||
      (event.sender !== barreView?.webContents && event.sender !== mainWindow?.webContents)
    )
      throw new Error('Émetteur IPC non autorisé')
    return event.sender === barreView?.webContents ? barreView.getBounds() : { x: 0, y: 0 }
  }
  ipcMain.handle('browser:show-tooltip', (event, texte, ancre) => afficherInfobulle(texte, ancre, exigerBoutons(event)))
  ipcMain.handle('browser:hide-tooltip', (event) => {
    exigerBoutons(event)
    retirerInfobulle()
  })
  traiter('browser:get-palette', () => palette)
  traiter('browser:get-history-panel', () => panneauHistorique)
  // Panneau des permissions par site (ARB-145) : l'ouverture vient de la fenêtre (icône d'usage) ou de la barre ; la liste et
  // les réglages, de la barre seule, pour le profil de l'espace affiché.
  traiter('browser:get-permissions-panel', () => panneauPermissions)
  traiter('browser:open-site-permissions', () => ouvrirPanneauPermissions())
  ipcMain.handle('browser:list-site-permissions', (event) => {
    exigerBarre(event)
    try {
      return base ? listerPermissionsSites(base, profilDeEspace(espaceActif)) : []
    } catch (erreur) {
      console.error('Permissions de site non lues :', erreur)
      return []
    }
  })
  ipcMain.handle('browser:set-site-permission', (event, hote, permission, choix) => {
    exigerBarre(event)
    const cle = hotePourProfil(exigerHoteSite(hote), profilDeEspace(espaceActif))
    if (!permissionSiteValide(permission)) throw new Error('Argument IPC invalide : permission inconnue')
    if (!choixSiteValide(choix)) throw new Error('Argument IPC invalide : choix inconnu')
    if (!base) throw new Error('Base indisponible')
    if (estEspacePrive(espaceActif)) return // navigation privée : aucun choix mémorisé (ARB-164)
    definirPermissionSite(base, cle, permission, choix)
  })
  ipcMain.handle('browser:reset-site-permissions', (event, hote) => {
    exigerBarre(event)
    const cle = hotePourProfil(exigerHoteSite(hote), profilDeEspace(espaceActif))
    if (!base) throw new Error('Base indisponible')
    if (estEspacePrive(espaceActif)) return
    reinitialiserSite(base, cle)
  })
  // Sites autorisés à ouvrir des pop-ups sans geste (ARB-169), pour le profil de l'espace affiché ; rien dans l'espace privé.
  ipcMain.handle('browser:list-popup-sites', (event) => {
    exigerBarre(event)
    try {
      return base && !estEspacePrive(espaceActif) ? listerPopupsAutorises(base, profilDeEspace(espaceActif)) : []
    } catch (erreur) {
      console.error('Pop-ups autorisées non lues :', erreur)
      return []
    }
  })
  ipcMain.handle('browser:remove-popup-site', (event, hote) => {
    exigerBarre(event)
    const cle = hotePourProfil(exigerHoteSite(hote), profilDeEspace(espaceActif))
    if (!base) throw new Error('Base indisponible')
    if (estEspacePrive(espaceActif)) return
    retirerPopups(base, cle)
  })
  ipcMain.handle('browser:open-palette', (event) => {
    exigerBarre(event)
    ouvrirPalette()
  })
  ipcMain.handle('browser:palette-search', (event, texte) => {
    exigerBarre(event)
    const recherche = texteSuggestion(texte)
    if (!palette) return
    palette = entreesPalette(recherche)
    envoyerAuxInterfaces('browser:palette', palette)
  })
  ipcMain.handle('browser:palette-choose', (event, index, cle) => {
    exigerBarre(event)
    const rang = indexValide(index, palette?.length ?? 0)
    if (rang !== undefined && typeof cle === 'string') choisirPalette(rang, cle)
  })
  // Panneau Historique (ARB-52) : lu à la demande de la vue de la barre, qui l'affiche ; ouvrir une page ne vaut que pour une
  // page déjà visitée (son adresse web d'historique), jamais pour une adresse que l'interface inventerait.
  ipcMain.handle('browser:search-history', (event, texte) => {
    exigerBarre(event)
    const recherche = texteSuggestion(texte)
    if (!recherche && texte.trim()) return [] // texte trop long : rien, pas tout l'historique
    try {
      return base ? listerHistorique(base, recherche) : []
    } catch (erreur) {
      console.error('Historique non lu :', erreur)
      return []
    }
  })
  // Supprime une ligne du panneau (ARB-166) : les visites de cette page ce jour-là ; la page, si elle n'en a plus, quitte aussi
  // les suggestions et la palette.
  ipcMain.handle('browser:delete-history-entry', (event, url, date) => {
    exigerBarre(event)
    const adresse = exigerTexte(url)
    const jour = exigerEntier(date)
    if (!base) throw new Error('Base indisponible')
    supprimerVisitesJour(base, adresse, jour)
  })
  ipcMain.handle('browser:open-history-page', (event, url) => {
    exigerBarre(event)
    if (typeof url !== 'string' || !adresseWeb(url) || !base || !lirePage(base, url)) return
    fermerOverlay()
    createTab(url)
    activeRecord()?.view.webContents.focus()
  })
  // Archive des onglets (ARB-64) : lue par la vue de la barre seule, qui rouvre un onglet dans l'espace affiché ; un id absent
  // (déjà rouvert) ne fait rien.
  ipcMain.handle('browser:list-archive', (event) => {
    exigerBarre(event)
    try {
      return base ? listerArchive(base) : []
    } catch (erreur) {
      console.error('Archive non lue :', erreur)
      return []
    }
  })
  ipcMain.handle('browser:clear-archive', (event) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    viderArchive(base)
  })
  ipcMain.handle('browser:restore-archived', (event, id) => {
    exigerBarre(event)
    const entier = exigerEntier(id)
    if (!base) return
    const element = retirerDeLArchive(base, entier)
    if (!element || !adresseWeb(element.url)) return
    fermerOverlay()
    createTab(element.url)
    activeRecord()?.view.webContents.focus()
  })
  // Panneau des favoris (ARB-48) : lu et modifié par la vue de la barre seule ; les arguments sont validés ici, une
  // écriture qui échoue remonte à la modale, et la grille de la barre latérale suit (broadcastState).
  const favorisBase = <T>(travail: (db: NonNullable<typeof base>) => T): T => {
    if (!base) throw new Error('Base indisponible')
    return travail(base)
  }
  ipcMain.handle('browser:list-favorites', (event) => {
    exigerBarre(event)
    try {
      return base ? listerFavoris(base) : { dossiers: [], favoris: [] }
    } catch (erreur) {
      console.error('Favoris non lus :', erreur)
      return { dossiers: [], favoris: [] }
    }
  })
  const ecritureFavoris = (canal: string, ecrire: (db: NonNullable<typeof base>, ...args: unknown[]) => unknown) =>
    ipcMain.handle(canal, (event, ...args) => {
      exigerBarre(event)
      favorisBase((db) => ecrire(db, ...args))
      broadcastState()
    })
  ecritureFavoris('browser:create-favorite-folder', (db, nom) => creerDossier(db, nom))
  ecritureFavoris('browser:rename-favorite-folder', (db, id, nom) => renommerDossier(db, exigerEntier(id), nom))
  ecritureFavoris('browser:delete-favorite-folder', (db, id) => supprimerDossier(db, exigerEntier(id)))
  ecritureFavoris('browser:move-favorite', (db, id, dossier) =>
    deplacerFavori(db, exigerEntier(id), dossier === null ? null : exigerEntier(dossier))
  )
  ecritureFavoris('browser:remove-favorite', (db, id) => retirerFavori(db, exigerEntier(id)))
  // Import des favoris (ARB-50) : le fichier HTML exporté par Chrome ou Edge, choisi dans une boîte système ; renvoie le
  // nombre de favoris ajoutés, null si l'utilisateur annule. Le chemin vient de la boîte, jamais de l'interface.
  ipcMain.handle('browser:import-favorites', async (event) => {
    exigerBarre(event)
    if (boiteFichierOuverte) return null
    // La boîte prend le focus : sans ce drapeau, le blur de la fenêtre fermerait le panneau sous elle.
    boiteFichierOuverte = true
    let choix
    try {
      choix = await (mainWindow
        ? dialog.showOpenDialog(mainWindow, {
            title: 'Importer des favoris',
            properties: ['openFile'],
            filters: [{ name: 'Favoris HTML', extensions: ['html', 'htm'] }]
          })
        : dialog.showOpenDialog({ properties: ['openFile'] }))
    } finally {
      boiteFichierOuverte = false
    }
    if (choix.canceled || choix.filePaths.length === 0) return null
    const chemin = choix.filePaths[0]
    if (statSync(chemin).size > TAILLE_MAX_IMPORT) throw new Error('Fichier trop volumineux')
    const ajoutes = favorisBase((db) => importerFavoris(db, lireFavorisHtml(readFileSync(chemin, 'utf8'))))
    broadcastState()
    return ajoutes
  })
  // Sauvegarde des données (ARB-79) : fichier JSON choisi dans une boîte système (le chemin ne vient jamais de l'interface).
  // L'export est écrit puis relu avant de remplacer le fichier ; l'import valide tout le fichier avant d'écrire et tient
  // dans une transaction. Après un import, l'état mémorisé (réglages, moteur, thème, espaces) est relu depuis la base.
  const boiteDonnees = async <T>(ouvrir: () => Promise<T>): Promise<T | null> => {
    if (boiteFichierOuverte) return null
    boiteFichierOuverte = true // la boîte prend le focus : sans ce drapeau, le blur fermerait le panneau sous elle
    try {
      return await ouvrir()
    } finally {
      boiteFichierOuverte = false
    }
  }
  ipcMain.handle('browser:export-data', async (event, complet: unknown) => {
    exigerBarre(event)
    if (typeof complet !== 'boolean') throw new Error('Argument IPC invalide : complet')
    const db = base
    if (!db) throw new Error('Base indisponible')
    const options = {
      title: complet ? 'Sauvegarde complète' : 'Exporter mes données',
      defaultPath: join(
        app.getPath('documents'),
        `arbalete-${complet ? 'sauvegarde' : 'donnees'}-${new Date().toISOString().slice(0, 10)}.json`
      ),
      filters: [{ name: 'Données Arbalète', extensions: ['json'] }]
    }
    const choix = await boiteDonnees(() =>
      mainWindow ? dialog.showSaveDialog(mainWindow, options) : dialog.showSaveDialog(options)
    )
    if (!choix || choix.canceled || !choix.filePath) return null
    return ecrireExport(choix.filePath, construireExport(db, Date.now(), complet))
  })
  // Import en deux temps (ARB-146) : `preview-import` choisit et valide le fichier, le garde en mémoire et rend ce qu'il
  // ajouterait (essai annulé) ; `confirm-import` applique ce fichier-là, jamais un chemin ni des données venus de l'interface.
  let importEnAttente: DonneesExportees | null = null
  ipcMain.handle('browser:preview-import', async (event): Promise<ApercuImport | null> => {
    exigerBarre(event)
    const db = base
    if (!db) throw new Error('Base indisponible')
    importEnAttente = null
    const options = {
      title: 'Importer mes données',
      properties: ['openFile' as const],
      filters: [{ name: 'Données Arbalète', extensions: ['json'] }]
    }
    const choix = await boiteDonnees(() =>
      mainWindow ? dialog.showOpenDialog(mainWindow, options) : dialog.showOpenDialog(options)
    )
    if (!choix || choix.canceled || choix.filePaths.length === 0) return null
    const chemin = choix.filePaths[0]
    if (statSync(chemin).size > TAILLE_MAX_FICHIER) throw new Error('Fichier trop volumineux')
    const donnees = lireExport(readFileSync(chemin, 'utf8'))
    const ajouts = importerExport(db, donnees, true)
    importEnAttente = donnees
    return { ajouts, complet: donnees.profils !== undefined, exporteLe: donnees.exporteLe }
  })
  ipcMain.handle('browser:cancel-import', (event) => {
    exigerBarre(event)
    importEnAttente = null
  })
  ipcMain.handle('browser:confirm-import', (event): BilanImport => {
    exigerBarre(event)
    const db = base
    if (!db) throw new Error('Base indisponible')
    const donnees = importEnAttente
    if (!donnees) throw new Error('Aucun import en attente')
    importEnAttente = null
    const bilan = importerExport(db, donnees)
    if (bilan.reglages) {
      reglages = lireReglages(db)
      envoyerAuxInterfaces('browser:settings', { ...reglages })
      moteur = lireMoteur(db)
      appliquerTheme(lireTheme(db))
    }
    profils = lireProfils(db)
    espaces = relireEspaces(db)
    broadcastState()
    return bilan
  })
  // Navigateur par défaut (ARB-80) : l'installeur déclare Arbalète à Windows (build/installer.nsh), mais Windows 10 et 11
  // réservent le choix à l'utilisateur. `get-default-browser` rend le nom du navigateur actuel pour https ; `open-default-apps`
  // ouvre la page « Applications par défaut » des paramètres Windows (constante, rien ne vient de l'interface).
  ipcMain.handle('browser:get-default-browser', (event) => {
    exigerBarre(event)
    return app.getApplicationNameForProtocol('https://') || null
  })
  ipcMain.handle('browser:open-default-apps', async (event) => {
    exigerBarre(event)
    await shell.openExternal('ms-settings:defaultapps?registeredAppUser=Arbalete')
  })
  // Mises à jour automatiques (ARB-77) : aucun argument venu de l'interface, seule la vue de la barre agit.
  ipcMain.handle('browser:get-update-state', (event) => {
    exigerBarre(event)
    return miseAJour.etat()
  })
  ipcMain.handle('browser:check-updates', (event) => {
    exigerBarre(event)
    return miseAJour.verifier()
  })
  ipcMain.handle('browser:install-update', (event) => {
    exigerBarre(event)
    miseAJour.installer()
  })
  // Effacer les données de navigation (ARB-54) : période et types viennent de listes fermées, validés ici.
  // shortcut: Electron ne date pas les cookies ni le cache, ils sont effacés en entier quelle que soit la période ; à revoir
  // avec un filtre par date si l'API le permet.
  // shortcut: l'historique effacé reste lisible dans les copies de secours de la base (jusqu'à leur réécriture, 24 h) et le
  // WAL ; les onglets fermés, la session, les téléchargements et le stockage des sites (localStorage, IndexedDB) ne sont pas
  // touchés ; à traiter dans un ticket de suivi avant toute promesse de confidentialité.
  ipcMain.handle('browser:clear-browsing-data', async (event, periode, types) => {
    exigerBarre(event)
    if (
      !PERIODES_EFFACEMENT.includes(periode) ||
      !Array.isArray(types) ||
      types.length > TYPES_EFFACEMENT.length ||
      !types.every((type) => TYPES_EFFACEMENT.includes(type))
    )
      throw new Error('Argument IPC invalide : période et types attendus')
    const choisis = new Set<TypeEffacement>(types)
    if (choisis.has('historique') && base) effacerHistorique(base, debutEffacement(periode as PeriodeEffacement))
    // Chaque type est tenté même si un autre échoue ; l'échec est rendu à l'interface, qui relit la liste.
    // Toutes les sessions : celle de chaque profil (ARB-143), la session par défaut si la base est indisponible.
    const sessions = profils.length > 0 ? profils.map((p) => sessionProfil(p.id)) : [session.defaultSession]
    if (sessionPrivee) sessions.push(sessionPrivee) // l'espace privé ouvert est effacé aussi (ARB-164)
    if (sessionPriveeFermee) sessions.push(sessionPriveeFermee)
    const echecs = (
      await Promise.allSettled(
        sessions.flatMap((s) => [
          choisis.has('cookies') ? s.clearStorageData({ storages: ['cookies'] }) : undefined,
          choisis.has('cache') ? s.clearCache() : undefined
        ])
      )
    ).filter((r) => r.status === 'rejected')
    if (echecs.length) throw new Error('Effacement incomplet : cookies ou cache')
  })
  // Menu contextuel d'une page (ARB-40) : seule la vue de la barre, qui l'affiche, choisit une entrée.
  traiter('browser:get-page-menu', () => menuPage && { x: menuPage.x, y: menuPage.y, entrees: menuPage.entrees })
  ipcMain.handle('browser:page-menu-action', (event, valeur) => {
    if (!emetteurAutorise(event) || event.sender !== barreView?.webContents)
      throw new Error('Émetteur IPC non autorisé')
    if (!entreeMenuPageValide(valeur)) throw new Error('Argument IPC invalide : entrée de menu attendue')
    agirSurMenuPage(valeur)
  })
  traiter('browser:back', reculer)
  traiter('browser:forward', avancer)
  traiter('browser:reload', () => recharger(false))
  traiter('browser:toggle-favorite', basculerFavoriActif)
  traiter('browser:open-favorite', (url) => ouvrirFavori(exigerTexte(url)))
  traiter('browser:set-workspace', (id) => changerEspace(exigerEntier(id)))
  ipcMain.handle('browser:open-private-space', (event) => {
    exigerBarre(event)
    ouvrirEspacePrive()
  })
  traiter('browser:create-workspace', (nom) => creerEspaceUtilisateur(exigerTexte(nom)))
  traiter('browser:rename-workspace', (id, nom) => renommerEspace(exigerEntier(id), exigerTexte(nom)))
  traiter('browser:set-workspace-color', (id, couleur) => colorerEspace(exigerEntier(id), exigerTexte(couleur)))
  // Profils (ARB-143), vue de la barre seule : changer le profil d'un espace change la session (cookies) de ses pages.
  ipcMain.handle('browser:set-workspace-profile', (event, id, profil) => {
    exigerBarre(event)
    profilerEspaceUtilisateur(exigerEntier(id), exigerEntier(profil))
  })
  // Sessions de travail (ARB-154), vue de la barre seule ; les arguments sont validés ici, une erreur remonte à la modale.
  ipcMain.handle('browser:list-work-sessions', (event) => {
    exigerBarre(event)
    return base ? listerSessions(base) : []
  })
  ipcMain.handle('browser:save-work-session', (event, nom) => {
    exigerBarre(event)
    return enregistrerSessionTravail(exigerTexte(nom))
  })
  ipcMain.handle('browser:rename-work-session', (event, id, nom) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    renommerSession(base, exigerEntier(id), exigerTexte(nom))
  })
  ipcMain.handle('browser:duplicate-work-session', (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    dupliquerSession(base, exigerEntier(id))
  })
  ipcMain.handle('browser:delete-work-session', (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    supprimerSession(base, exigerEntier(id))
  })
  ipcMain.handle('browser:restore-work-session', (event, id) => {
    exigerBarre(event)
    rouvrirSessionTravail(exigerEntier(id))
  })
  // Cibles (ARB-158), vue de la barre seule ; les arguments sont validés ici, une erreur remonte au panneau.
  ipcMain.handle('browser:list-targets', (event) => {
    exigerBarre(event)
    return base ? listerCibles(base) : []
  })
  ipcMain.handle('browser:create-target', (event, nom) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    return creerCible(base, exigerTexte(nom))
  })
  ipcMain.handle('browser:rename-target', (event, id, nom) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    renommerCible(base, exigerEntier(id), exigerTexte(nom))
  })
  ipcMain.handle('browser:delete-target', (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    supprimerCible(base, exigerEntier(id))
  })
  ipcMain.handle('browser:list-target-items', (event, id) => {
    exigerBarre(event)
    return base ? listerElements(base, exigerEntier(id)) : []
  })
  ipcMain.handle('browser:add-target-item', async (event, id, type, texte) => {
    exigerBarre(event)
    await ajouterACible(exigerEntier(id), type, texte)
  })
  ipcMain.handle('browser:update-target-note', (event, id, texte) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    if (!modifierNote(base, exigerEntier(id), texte)) throw new Error("Cet élément n'est pas une note")
  })
  ipcMain.handle('browser:remove-target-item', (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    retirerElement(base, exigerEntier(id))
  })
  ipcMain.handle('browser:open-target-item', (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    const adresse = adresseElement(base, exigerEntier(id))
    if (!adresse || !adresseSource(adresse)) throw new Error("Cet élément n'a pas de page source")
    createTab(adresse)
  })
  ipcMain.handle('browser:export-target', async (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    const cible = exporterCible(base, exigerEntier(id))
    if (!cible) throw new Error('Cible introuvable')
    const options = {
      title: 'Exporter la cible',
      defaultPath: join(
        app.getPath('documents'),
        'arbalete-cible-' + cible.nom.replace(/[^\p{L}\p{N}]+/gu, '-') + '.json'
      ),
      filters: [{ name: 'Cible Arbalète', extensions: ['json'] }]
    }
    const choix = await boiteDonnees(() =>
      mainWindow ? dialog.showSaveDialog(mainWindow, options) : dialog.showSaveDialog(options)
    )
    if (!choix || choix.canceled || !choix.filePath) return false
    ecrireExportCible(choix.filePath, cible)
    return true
  })
  // Routage des liens (ARB-149), vue de la barre seule ; les arguments sont validés ici, une erreur remonte à la section.
  ipcMain.handle('browser:list-routing-rules', (event) => {
    exigerBarre(event)
    return base ? lireRegles(base) : []
  })
  ipcMain.handle('browser:add-routing-rule', (event, motif, espace) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    return ajouterRegle(base, exigerTexte(motif), exigerEntier(espace))
  })
  ipcMain.handle('browser:set-routing-rule-enabled', (event, id, actif) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    if (typeof actif !== 'boolean') throw new Error('Argument IPC invalide : actif')
    activerRegle(base, exigerEntier(id), actif)
  })
  ipcMain.handle('browser:move-routing-rule', (event, id, sens) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    deplacerRegle(base, exigerEntier(id), exigerSens(sens))
  })
  ipcMain.handle('browser:delete-routing-rule', (event, id) => {
    exigerBarre(event)
    if (!base) throw new Error('Base indisponible')
    supprimerRegle(base, exigerEntier(id))
  })
  ipcMain.handle('browser:create-profile', (event, nom) => {
    exigerBarre(event)
    return creerProfilUtilisateur(exigerTexte(nom))
  })
  ipcMain.handle('browser:rename-profile', (event, id, nom) => {
    exigerBarre(event)
    renommerProfilUtilisateur(exigerEntier(id), exigerTexte(nom))
  })
  ipcMain.handle('browser:delete-profile', async (event, id) => {
    exigerBarre(event)
    await supprimerProfilUtilisateur(exigerEntier(id))
  })
  ipcMain.handle('browser:clear-profile-data', async (event, id) => {
    exigerBarre(event)
    await effacerSessionProfil(exigerEntier(id))
  })
  // Extensions Chrome (ARB-144) : vue de la barre seule. Le dossier décompressé vient d'une boîte système, jamais de l'interface ;
  // le profil est celui de l'espace affiché.
  ipcMain.handle('browser:add-extension-folder', async (event) => {
    exigerBarre(event)
    if (!extensions || boiteFichierOuverte) return null
    boiteFichierOuverte = true
    let choix
    try {
      const options = { title: 'Ajouter une extension (dossier décompressé)', properties: ['openDirectory' as const] }
      choix = await (mainWindow ? dialog.showOpenDialog(mainWindow, options) : dialog.showOpenDialog(options))
    } finally {
      boiteFichierOuverte = false
    }
    if (choix.canceled || choix.filePaths.length === 0) return null
    const id = extensions.installer(profilDeEspace(espaceActif), choix.filePaths[0])
    broadcastState()
    return id
  })
  // ARB-161 : extension du Chrome Web Store (identifiant ou lien de la fiche, texte borné), inactive à l'installation ; la mise à
  // jour se fait à la demande. Le téléchargement et la signature sont vérifiés dans le processus principal.
  ipcMain.handle('browser:add-extension-store', async (event, entree) => {
    exigerBarre(event)
    const texte = exigerTexte(entree)
    if (texte.length > 512) throw new Error('Argument IPC invalide : texte trop long')
    if (!extensions) throw new Error('Extensions indisponibles')
    const id = await extensions.installerDepuisStore(profilDeEspace(espaceActif), texte)
    broadcastState()
    return id
  })
  ipcMain.handle('browser:update-extension', async (event, id) => {
    exigerBarre(event)
    if (!extensions) throw new Error('Extensions indisponibles')
    const resultat = await extensions.mettreAJour(profilDeEspace(espaceActif), exigerEntier(id))
    broadcastState()
    return resultat
  })
  ipcMain.handle('browser:set-extension-enabled', async (event, id, actif) => {
    exigerBarre(event)
    if (typeof actif !== 'boolean') throw new Error('Argument IPC invalide : booléen attendu')
    await extensions?.definirActive(profilDeEspace(espaceActif), exigerEntier(id), actif)
    broadcastState()
  })
  ipcMain.handle('browser:remove-extension', (event, id) => {
    exigerBarre(event)
    extensions?.supprimer(profilDeEspace(espaceActif), exigerEntier(id))
    broadcastState()
  })
  ipcMain.handle('browser:set-extensions-enabled', (event, actif) => {
    exigerBarre(event)
    if (typeof actif !== 'boolean' || !base) throw new Error('Argument IPC invalide : booléen attendu')
    ecrirePreference(base, 'extensions.actif', actif ? '1' : '0')
    extensionsActif = actif
    broadcastState()
  })
  traiter('browser:move-workspace', (id, sens) => deplacerEspace(exigerEntier(id), exigerSens(sens)))
  traiter('browser:delete-workspace', (id) => supprimerEspaceUtilisateur(exigerEntier(id)))
  traiter('browser:get-downloads', () => telechargements.liste())
  traiter('browser:pause-download', (id) => telechargements.pause(exigerEntier(id)))
  traiter('browser:resume-download', (id) => telechargements.reprendre(exigerEntier(id)))
  traiter('browser:cancel-download', (id) => telechargements.annuler(exigerEntier(id)))
  traiter('browser:open-download', (id) => telechargements.ouvrir(exigerEntier(id)))
  traiter('browser:reveal-download', (id) => telechargements.reveler(exigerEntier(id)))
  traiter('browser:remove-download', (id) => telechargements.retirer(exigerEntier(id)))
  traiter('browser:get-restore-offer', () => sessionProposee !== null)
  traiter('browser:get-data-incident', () => incidentBase)
  traiter('browser:dismiss-data-incident', () => {
    incidentBase = null
    envoyerAuxInterfaces('browser:data-incident', null)
  })
  traiter('browser:answer-restore-offer', (valeur) =>
    repondreRestauration(exigerChoix(valeur, ['restore', 'dismiss'] as const))
  )
  ipcMain.on('browser:set-content-bounds', (event, bounds) => {
    if (!emetteurAutorise(event)) return
    if (!mainWindow || mainWindow.isDestroyed()) return
    const { width, height } = mainWindow.getContentBounds()
    const borne = borner(bounds, width, height)
    if (!borne) return
    contentBounds = borne
    placerPage()
    placerApercuVue()
    placerRechercheVue()
    placerAvisVue()
    placerPeekVues()
  })
  // Poignée de la vue partagée (ARB-148) : l'interface (fenêtre ou barre) règle la part de la page de gauche, bornée ici.
  ipcMain.on('browser:set-split-ratio', (event, ratio) => {
    if (!emetteurAutorise(event) || !partage || typeof ratio !== 'number' || !Number.isFinite(ratio)) return
    partage = { ...partage, ratio: ratioBorne(ratio) }
    placerPage()
    placerApercuVue()
    placerRechercheVue()
    placerAvisVue()
    placerPeekVues()
    broadcastState()
  })
  // Pop-ups bloquées (ARB-108) : l'icône (vue de la fenêtre ou de la barre) rouvre l'avis, sa vue seule autorise ou le ferme.
  const exigerAvis = (event: IpcMainInvokeEvent) => {
    if (!emetteurAutorise(event) || event.sender !== avisView?.webContents) throw new Error('Émetteur IPC non autorisé')
  }
  traiter('browser:popup-show', afficherAvis)
  ipcMain.handle('browser:popup-allow', (event) => {
    exigerAvis(event)
    const record = activeRecord()
    const hote = record ? hoteZoom(record.view.webContents.getURL()) : undefined
    if (!base || !record || !hote || estEspacePrive(record.espace)) return
    autoriserPopups(base, hotePourProfil(hote, profilDeEspace(record.espace)))
    record.popupsBloquees = 0
    retirerAvis()
    broadcastState()
  })
  ipcMain.handle('browser:popup-close', (event) => {
    exigerAvis(event)
    retirerAvis()
  })
  // Recherche dans la page (ARB-70) : seule sa vue la pilote, comme seule la vue de la barre pilote les overlays.
  const exigerRecherche = (event: IpcMainInvokeEvent) => {
    if (!emetteurAutorise(event) || event.sender !== rechercheView?.webContents)
      throw new Error('Émetteur IPC non autorisé')
  }
  ipcMain.handle('browser:find', (event, texte, avant, suivant) => {
    exigerRecherche(event)
    const recherche = texteRecherche(texte)
    if (typeof avant !== 'boolean' || typeof suivant !== 'boolean')
      throw new Error('Argument IPC invalide : booléen attendu')
    if (!rechercheContenu || rechercheContenu.isDestroyed()) return
    if (recherche) rechercheContenu.findInPage(recherche, { forward: avant, findNext: suivant })
    else rechercheContenu.stopFindInPage('clearSelection')
  })
  ipcMain.handle('browser:find-close', (event) => {
    exigerRecherche(event)
    fermerRecherche(true)
  })

  // Peek (ARB-147) : seule la vue de sa barre agit.
  ipcMain.handle('browser:peek-action', (event, action) => {
    if (!emetteurAutorise(event) || event.sender !== peekBarre?.webContents)
      throw new Error('Émetteur IPC non autorisé')
    if (!actionPeekValide(action)) throw new Error('Argument IPC invalide : action de Peek')
    agirSurPeek(action)
  })

  createWindow(adressesAuLancement)
  app.on('second-instance', (_event, _argv, _dossier, donnees) => {
    if (!mainWindow) return
    adressesLancees((donnees as { adresses?: unknown } | null)?.adresses).forEach(ouvrirAdresseLancee)
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.show()
    mainWindow.focus()
  })
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  sauvegardeSession.vider()
  sauvegardeBarre.vider()
  // Après la dernière écriture : la note d'ouverture effacée, le prochain démarrage sait la fermeture normale (ARB-46).
  try {
    if (base) noterFermetureNormale(base)
  } catch (erreur) {
    console.error('Fermeture de la session non notée :', erreur)
  }
  telechargements.apresFermeture()
  copieDeSecours()
  base?.close()
  base = null
})
