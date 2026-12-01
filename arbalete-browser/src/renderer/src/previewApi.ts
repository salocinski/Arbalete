import { ETAT_BARRE_INITIAL, borneLargeurBarre, transitionBarre } from '../../shared/barre'
import {
  COULEURS_ESPACE,
  ESPACES_INITIAUX,
  LONGUEUR_MAX_NOM_ESPACE,
  champsNouvelEspace,
  ordreApresDeplacement,
  type CouleurEspace,
  type Espace
} from '../../shared/espaces'
import { ESPACE_PRIVE, espacePrive } from '../../shared/espacePrive'
import { PROFIL_PRINCIPAL, nomProfilValide, type Profil } from '../../shared/profils'
import { MOTEUR_DEFAUT, modeleDe, urlRecherche, type ChoixMoteur } from '../../shared/moteurs'
import { REGLAGES_DEFAUT, accueilValide, type Reglages } from '../../shared/reglages'
import { delaiArchivageValide, type ElementArchive } from '../../shared/archivage'
import { nomCibleValide, noteValide, type ElementCible } from '../../shared/cibles'
import { nomDeCopie, nomSessionValide, type SessionTravail } from '../../shared/sessionsTravail'
import { REGLES_MAX, motifValide, type RegleRoutage } from '../../shared/routage'
import { delaiVeilleValide } from '../../shared/veille'
import { basculerPartage, dansPartage, ratioBorne, type Partage } from '../../shared/vuePartagee'
import { estActif, type Telechargement } from '../../shared/telechargements'
import type { SitePermissions } from '../../shared/permissions'
import type { BrowserAPI, BrowserState, BrowserTab, SidebarState, ThemeChoice } from '../../shared/types'

/**
 * Mode aperçu navigateur.
 *
 * Hors d'Electron (npm run dev:web), le preload n'existe pas et `window.arbalete`
 * est absent. On installe alors une API simulée, en mémoire, pour que l'interface
 * soit utilisable dans un navigateur classique : c'est ce qui permet aux skills
 * gstack (/qa, /design-review, /browse, /benchmark) de tester l'UI.
 *
 * Aucune page web n'est réellement chargée : la zone de contenu affiche un
 * cadre de remplacement. Ce module n'est jamais actif dans l'application Electron.
 */

import { ongletsAFermer } from '../../shared/menuOnglet'
import { fusionnerOrdre, ordreApresDeplacementOnglet } from '../../shared/ordreOnglets'
import { nomDossierOngletValide, type DossierOnglet } from '../../shared/dossiersOnglets'
type PreviewTab = BrowserTab & { history: string[]; index: number }

let previewMode = false

export function isPreviewMode(): boolean {
  return previewMode
}

function titleFor(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    return host.charAt(0).toUpperCase() + host.slice(1)
  } catch {
    return 'Nouvel onglet'
  }
}

let moteur: ChoixMoteur = MOTEUR_DEFAUT

function normalizeUrl(input: string): string {
  const value = input.trim()
  if (!value) return 'https://www.google.com'
  if (/^https?:\/\//i.test(value)) return value
  if (!value.includes(' ') && value.includes('.')) return `https://${value}`
  return urlRecherche(modeleDe(moteur), value)
}

export function installPreviewApi(): boolean {
  if (typeof window === 'undefined' || window.arbalete) return false
  previewMode = true

  const tabs: PreviewTab[] = []
  let activeTabId: string | null = null
  let next = 1
  const stateListeners = new Set<(state: BrowserState) => void>()
  const themeListeners = new Set<(theme: 'dark' | 'light') => void>()
  let sidebar: SidebarState = { ...ETAT_BARRE_INITIAL }
  const sidebarListeners = new Set<(state: SidebarState) => void>()
  const setSidebarState = (next: SidebarState) => {
    if (
      next.open === sidebar.open &&
      next.pinned === sidebar.pinned &&
      next.compact === sidebar.compact &&
      next.width === sidebar.width
    )
      return
    sidebar = next
    sidebarListeners.forEach((fn) => fn({ ...sidebar }))
  }
  // Dans l'aperçu, la barre est dans le même document que la page simulée : l'overlay n'a rien à agrandir.
  let overlay = false
  const overlayListeners = new Set<(open: boolean) => void>()
  // Téléchargements de l'aperçu (ARB-55) : un en cours qui avance seul, un terminé et un interrompu, en mémoire.
  const MO = 1024 * 1024
  let downloads: Telechargement[] = [
    {
      id: 3,
      url: 'https://example.com/archive-100-mo.zip',
      nom: 'archive-100-mo.zip',
      chemin: 'C:\\Téléchargements\\archive-100-mo.zip',
      total: 100 * MO,
      recu: 12 * MO,
      etat: 'en-cours',
      date: Date.now()
    },
    {
      id: 2,
      url: 'https://example.com/rapport.pdf',
      nom: 'rapport.pdf',
      chemin: 'C:\\Téléchargements\\rapport.pdf',
      total: 2 * MO,
      recu: 2 * MO,
      etat: 'termine',
      date: Date.now() - 60_000
    },
    {
      id: 1,
      url: 'https://example.com/video.mp4',
      nom: 'video.mp4',
      chemin: 'C:\\Téléchargements\\video.mp4',
      total: 0,
      recu: 30 * MO,
      etat: 'interrompu',
      date: Date.now() - 120_000
    }
  ]
  const downloadListeners = new Set<(list: Telechargement[]) => void>()
  const setDownload = (id: number, champs: Partial<Telechargement>) => {
    downloads = downloads.map((item) => (item.id === id ? { ...item, ...champs } : item))
    downloadListeners.forEach((fn) => fn(downloads))
  }
  setInterval(() => {
    const item = downloads.find((candidate) => candidate.etat === 'en-cours')
    if (!item) return
    const recu = Math.min(item.total, item.recu + 2 * MO)
    setDownload(item.id, { recu, etat: recu >= item.total ? 'termine' : 'en-cours' })
  }, 500)
  let theme: ThemeChoice = 'system'
  let reglages: Reglages = { ...REGLAGES_DEFAUT }
  const reglagesListeners = new Set<(reglages: Reglages) => void>()
  const changerReglages = (suivants: Reglages) => {
    reglages = suivants
    reglagesListeners.forEach((fn) => fn({ ...reglages }))
  }
  const themeChoiceListeners = new Set<(choice: ThemeChoice) => void>()
  const media = window.matchMedia('(prefers-color-scheme: dark)')
  const systemTheme = (): 'dark' | 'light' => (media.matches ? 'dark' : 'light')
  media.addEventListener('change', () => themeListeners.forEach((fn) => fn(systemTheme())))

  // Espaces de l'aperçu (ARB-61) : les trois d'origine, en mémoire ; chaque onglet appartient à l'un d'eux et chaque espace
  // garde son onglet actif.
  const workspaces: Espace[] = ESPACES_INITIAUX.map((champs, index) => ({
    id: index + 1,
    profil: PROFIL_PRINCIPAL,
    ...champs
  }))
  // Profils de l'aperçu (ARB-143) : en mémoire, le principal d'abord.
  const profiles: Profil[] = [{ id: PROFIL_PRINCIPAL, nom: 'Principal' }]
  let nextProfileId = 2
  // Règles de routage de l'aperçu (ARB-149) : en mémoire, sans effet sur les onglets.
  let reglesRoutage: RegleRoutage[] = []
  let prochaineRegle = 1
  let nextWorkspaceId = workspaces.length + 1
  let activeWorkspaceId = workspaces[0].id
  const lastActive = new Map<number, string>()
  const spaceOf = new Map<string, number>()
  // Les épinglés d'abord (ARB-64), comme dans le processus principal.
  const visible = () => {
    const ici = tabs.filter((tab) => spaceOf.get(tab.id) === activeWorkspaceId)
    return [...ici.filter((tab) => tab.pinned), ...ici.filter((tab) => !tab.pinned)]
  }
  // Permissions de l'aperçu (ARB-145) : deux sites d'exemple.
  let panneauPermissions = false
  const ecouteursPermissions = new Set<(ouvert: boolean) => void>()
  let sitesPermissions: SitePermissions[] = [
    { hote: 'meet.example.com', choix: { camera: 'autoriser', micro: 'autoriser' } },
    { hote: 'news.example.org', choix: { notifications: 'refuser', geolocalisation: 'refuser' } }
  ]
  // Sessions de travail de l'aperçu (ARB-154) : gardées en mémoire (adresses seulement, sans espaces ni dossiers).
  let sessionsTravail: (SessionTravail & { urls: string[] })[] = []
  let prochaineSession = 1
  const sessionDe = (id: number) => {
    const session = sessionsTravail.find((s) => s.id === id)
    if (!session) throw new Error('Session introuvable')
    return session
  }
  const nomSessionLibre = (nom: string, sauf?: number) => {
    const propre = nomSessionValide(nom)
    if (!propre) throw new Error('Nom de session invalide')
    if (sessionsTravail.some((s) => s.id !== sauf && s.nom.toLowerCase() === propre.toLowerCase()))
      throw new Error('Une session porte déjà ce nom')
    return propre
  }
  // Cibles de l'aperçu (ARB-158).
  let cibles: { id: number; nom: string; creee: number; elements: ElementCible[] }[] = []
  let prochaineCible = 1
  let prochainElement = 1
  // Archive de l'aperçu (ARB-64) : deux éléments d'exemple, sans archivage automatique (pas de minuterie d'onglets).
  let archive: ElementArchive[] = [
    { id: 1, url: 'https://example.com/', titre: 'Exemple', date: Date.now() - 3_600_000 },
    { id: 2, url: 'https://fr.wikipedia.org/', titre: 'Wikipédia', date: Date.now() - 86_400_000 }
  ]
  // Dossiers d'onglets de l'aperçu (ARB-69) : en mémoire, chacun dans l'espace où il a été créé.
  const folders: (DossierOnglet & { espace: number })[] = []
  let nextFolderId = 1
  // Vue partagée de l'aperçu (ARB-72) : seule la liste de la barre la reflète, la zone de page reste un cadre unique.
  let split: Partage | null = null
  // Favoris de l'aperçu (ARB-47) : en mémoire, perdus au rechargement de la page.
  const favorites = new Set<string>()
  const snapshot = (): BrowserState => ({
    tabs: visible().map(({ history: _h, index: _i, ...tab }) => ({ ...tab })),
    activeTabId,
    workspaces: [...workspaces],
    profiles: [...profiles],
    activeWorkspaceId,
    extensions: [],
    extensionsActif: false,
    extensionsPartition: '_self',
    favorite: favorites.has(active()?.url ?? ''),
    favorites: [...favorites].slice(0, 8).map((url) => ({ url, title: titleFor(url) })),
    popupsBloquees: 0,
    permissionsUtilisees: ['camera', 'micro'],
    folders: folders
      .filter((dossier) => dossier.espace === activeWorkspaceId)
      .map(({ id, nom, replie }) => ({ id, nom, replie })),
    // Un onglet actif hors des deux pages met fin à la vue partagée, comme dans le processus principal.
    split: split && dansPartage(split, activeTabId) ? [split.gauche, split.droite] : null,
    splitRatio: split?.ratio ?? 0.5
  })
  const emit = () => {
    const state = snapshot()
    stateListeners.forEach((fn) => fn(state))
  }
  const active = () => tabs.find((tab) => tab.id === activeTabId)
  const sync = (tab: PreviewTab) => {
    tab.url = tab.history[tab.index]
    tab.title = titleFor(tab.url)
    tab.canGoBack = tab.index > 0
    tab.canGoForward = tab.index < tab.history.length - 1
    tab.isLoading = true
    emit()
    window.setTimeout(() => {
      tab.isLoading = false
      emit()
    }, 350)
  }

  const createTab = (url = 'https://www.google.com') => {
    const id = `tab-${next++}`
    const normalized = normalizeUrl(url)
    tabs.push({
      id,
      title: titleFor(normalized),
      url: normalized,
      isLoading: false,
      canGoBack: false,
      canGoForward: false,
      history: [normalized],
      index: 0
    })
    spaceOf.set(id, activeWorkspaceId)
    activeTabId = id
    sync(tabs[tabs.length - 1])
    return id
  }

  const api: BrowserAPI = {
    getState: async () => snapshot(),
    toggleFavorite: async () => {
      const url = active()?.url
      if (!url || !/^https?:/i.test(url)) return
      if (!favorites.delete(url)) favorites.add(url)
      emit()
    },
    openFavorite: async (url) => {
      if (!favorites.has(url)) return
      const ouvert = visible().find((tab) => tab.url === url)
      if (ouvert) {
        activeTabId = ouvert.id
        emit()
      } else createTab(url)
    },
    setWorkspace: async (id) => {
      if (id === activeWorkspaceId || !workspaces.some((space) => space.id === id)) return
      if (activeTabId) lastActive.set(activeWorkspaceId, activeTabId)
      activeWorkspaceId = id
      const remembered = lastActive.get(id)
      const target = remembered && spaceOf.get(remembered) === id ? remembered : visible().at(-1)?.id
      if (target) {
        activeTabId = target
        emit()
      } else createTab()
    },
    openPrivateSpace: async () => {
      if (!workspaces.some((item) => item.id === ESPACE_PRIVE)) workspaces.push(espacePrive())
      await api.setWorkspace(ESPACE_PRIVE)
    },
    createWorkspace: async (name) => {
      const nom = name.trim()
      if (!nom || nom.length > LONGUEUR_MAX_NOM_ESPACE) throw new Error('Nom d’espace invalide')
      const space = { id: nextWorkspaceId++, profil: PROFIL_PRINCIPAL, ...champsNouvelEspace(workspaces, nom) }
      workspaces.push(space)
      await api.setWorkspace(space.id)
    },
    renameWorkspace: async (id, name) => {
      const nom = name.trim()
      if (!nom || nom.length > LONGUEUR_MAX_NOM_ESPACE) throw new Error('Nom d’espace invalide')
      const space = workspaces.find((item) => item.id === id)
      if (!space) return
      space.nom = nom
      emit()
    },
    setWorkspaceColor: async (id, color) => {
      if (!(COULEURS_ESPACE as readonly string[]).includes(color)) throw new Error('Couleur d’espace inconnue')
      const space = workspaces.find((item) => item.id === id)
      if (!space) return
      space.couleur = color as CouleurEspace
      emit()
    },
    setWorkspaceProfile: async (id, profileId) => {
      const space = workspaces.find((item) => item.id === id)
      if (!space || !profiles.some((p) => p.id === profileId)) return
      space.profil = profileId
      emit()
    },
    createProfile: async (name) => {
      const nom = nomProfilValide(name)
      if (!nom) throw new Error('Nom de profil invalide')
      const id = nextProfileId++
      profiles.push({ id, nom })
      emit()
      return id
    },
    renameProfile: async (id, name) => {
      const nom = nomProfilValide(name)
      if (!nom) throw new Error('Nom de profil invalide')
      const profil = profiles.find((p) => p.id === id)
      if (profil) profil.nom = nom
      emit()
    },
    deleteProfile: async (id) => {
      if (id === PROFIL_PRINCIPAL) throw new Error('Le profil principal ne se supprime pas')
      if (workspaces.some((w) => w.profil === id)) throw new Error('Ce profil a encore des espaces')
      const index = profiles.findIndex((p) => p.id === id)
      if (index >= 0) profiles.splice(index, 1)
      emit()
    },
    clearProfileData: async () => {},
    addExtensionFolder: async () => null,
    setExtensionEnabled: async () => {},
    removeExtension: async () => {},
    setExtensionsEnabled: async () => {},
    addExtensionStore: async () => 0,
    updateExtension: async () => 'a-jour',
    moveWorkspace: async (id, direction) => {
      const ordre = ordreApresDeplacement(
        workspaces.map((item) => item.id),
        id,
        direction
      )
      workspaces.sort((a, b) => ordre.indexOf(a.id) - ordre.indexOf(b.id))
      emit()
    },
    deleteWorkspace: async (id) => {
      const index = workspaces.findIndex((item) => item.id === id)
      if (index < 0 || workspaces.length < 2) return
      if (id === activeWorkspaceId) await api.setWorkspace((workspaces[index + 1] ?? workspaces[index - 1]).id)
      workspaces.splice(index, 1)
      lastActive.delete(id)
      for (const tab of tabs.filter((item) => spaceOf.get(item.id) === id)) {
        tabs.splice(tabs.indexOf(tab), 1)
        spaceOf.delete(tab.id)
      }
      emit()
    },
    createTab: async (url) => createTab(url),
    closeTab: async (id) => {
      const index = tabs.findIndex((tab) => tab.id === id)
      if (index === -1) return
      const before = visible().map((tab) => tab.id)
      tabs.splice(index, 1)
      spaceOf.delete(id)
      if (activeTabId === id) {
        const left = before.filter((other) => other !== id)
        activeTabId = left[Math.min(before.indexOf(id), left.length - 1)] ?? null
      }
      if (!visible().length) createTab()
      else emit()
    },
    tabAction: async (id, action) => {
      const tab = tabs.find((item) => item.id === id)
      if (!tab) return
      if (action === 'dupliquer') createTab(tab.url)
      else if (action === 'copier-adresse') await navigator.clipboard?.writeText(tab.url).catch(() => {})
      else if (action === 'epingler') {
        tab.pinned = !tab.pinned
        if (tab.pinned) delete tab.folder
        emit()
      } else if (action === 'vue-partagee') {
        const suivant = basculerPartage(split, activeTabId, id)
        if (suivant !== split) {
          split = suivant
          emit()
        }
      } else {
        for (const autre of ongletsAFermer(visible(), id)) {
          tabs.splice(
            tabs.findIndex((item) => item.id === autre),
            1
          )
          spaceOf.delete(autre)
        }
        activeTabId = id
        emit()
      }
    },
    moveTab: async (id, index) => {
      const ordre = ordreApresDeplacementOnglet(
        visible().map((tab) => tab.id),
        id,
        index
      )
      const nouveaux = fusionnerOrdre(
        tabs.map((tab) => tab.id),
        visible().map((tab) => tab.id),
        ordre
      )
      tabs.sort((a, b) => nouveaux.indexOf(a.id) - nouveaux.indexOf(b.id))
      emit()
    },
    createTabFolder: async () => {
      const dossier = { id: nextFolderId++, nom: 'Nouveau dossier', replie: false, espace: activeWorkspaceId }
      folders.push(dossier)
      emit()
      return dossier.id
    },
    renameTabFolder: async (id, nom) => {
      const propre = nomDossierOngletValide(nom)
      const dossier = folders.find((item) => item.id === id && item.espace === activeWorkspaceId)
      if (propre === null) throw new Error('Nom de dossier invalide')
      if (dossier) {
        dossier.nom = propre
        emit()
      }
    },
    toggleTabFolder: async (id) => {
      const dossier = folders.find((item) => item.id === id && item.espace === activeWorkspaceId)
      if (dossier) {
        dossier.replie = !dossier.replie
        emit()
      }
    },
    deleteTabFolder: async (id) => {
      const index = folders.findIndex((item) => item.id === id && item.espace === activeWorkspaceId)
      if (index < 0) return
      folders.splice(index, 1)
      for (const tab of tabs) if (tab.folder === id) delete tab.folder
      emit()
    },
    setTabFolder: async (tabId, dossier) => {
      const tab = tabs.find((item) => item.id === tabId)
      if (!tab) return
      if (dossier === null) delete tab.folder
      else if (!tab.pinned && folders.some((item) => item.id === dossier && item.espace === spaceOf.get(tabId)))
        tab.folder = dossier
      else return
      emit()
    },
    activateTab: async (id) => {
      if (!visible().some((tab) => tab.id === id)) return
      activeTabId = id
      emit()
    },
    navigate: async (url) => {
      const tab = active()
      if (!tab) return
      tab.history = tab.history.slice(0, tab.index + 1)
      tab.history.push(normalizeUrl(url))
      tab.index = tab.history.length - 1
      sync(tab)
    },
    goBack: async () => {
      const tab = active()
      if (tab && tab.index > 0) {
        tab.index--
        sync(tab)
      }
    },
    goForward: async () => {
      const tab = active()
      if (tab && tab.index < tab.history.length - 1) {
        tab.index++
        sync(tab)
      }
    },
    reload: async () => {
      const tab = active()
      if (tab) sync(tab)
    },
    setContentBounds: () => {},
    setSplitRatio: (ratio) => {
      if (!split) return
      split = { ...split, ratio: ratioBorne(ratio) }
      emit()
    },
    getSystemTheme: async () => systemTheme(),
    onSystemTheme: (callback) => {
      themeListeners.add(callback)
      return () => themeListeners.delete(callback)
    },
    onState: (callback) => {
      stateListeners.add(callback)
      return () => stateListeners.delete(callback)
    },
    // Mêmes transitions que agirSurBarre dans le processus principal (shared/barre.ts).
    getSidebar: async () => ({ ...sidebar }),
    setSidebar: async (action) => setSidebarState(transitionBarre(sidebar, action)),
    setSidebarWidth: async (width) => setSidebarState({ ...sidebar, width: borneLargeurBarre(width) }),
    onSidebar: (callback) => {
      sidebarListeners.add(callback)
      return () => sidebarListeners.delete(callback)
    },
    getOverlay: async () => overlay,
    setOverlay: async (open) => {
      if (open === overlay) return
      overlay = open
      if (!open && panneauPermissions) {
        panneauPermissions = false
        ecouteursPermissions.forEach((callback) => callback(false))
      }
      overlayListeners.forEach((fn) => fn(overlay))
    },
    onOverlay: (callback) => {
      overlayListeners.add(callback)
      return () => overlayListeners.delete(callback)
    },
    // Pas de suggestions dans l'aperçu : elles s'affichent dans la vue de la barre, absente ici (ARB-53).
    suggest: async () => undefined,
    moveSuggestion: async () => undefined,
    chooseSuggestion: async () => false,
    closeSuggestions: async () => undefined,
    getSuggestions: async () => null,
    onSuggestions: () => () => undefined,
    // Pas d'invite de permission dans l'aperçu : les pages n'y sont pas réelles (ARB-15).
    getPermissionRequest: async () => null,
    onPermissionRequest: () => () => undefined,
    answerPermission: async () => undefined,
    // Pas de palette dans l'aperçu : elle suit la couche d'overlays du processus principal (ARB-67).
    getPalette: async () => null,
    onPalette: () => () => undefined,
    getHistoryPanel: async () => false,
    onHistoryPanel: () => () => undefined,
    openPalette: async () => undefined,
    searchPalette: async () => undefined,
    choosePalette: async () => undefined,
    // Pas d'historique dans l'aperçu : il vit dans la base du processus principal (ARB-52).
    searchHistory: async () => [],
    deleteHistoryEntry: async () => undefined,
    // Pas de dossiers dans l'aperçu : la liste des favoris vit dans la base du processus principal (ARB-48).
    listFavorites: async () => ({ dossiers: [], favoris: [] }),
    createFavoriteFolder: async () => undefined,
    renameFavoriteFolder: async () => undefined,
    deleteFavoriteFolder: async () => undefined,
    moveFavorite: async () => undefined,
    removeFavorite: async () => undefined,
    importFavorites: async () => null,
    getDefaultBrowser: async () => 'Google Chrome',
    openDefaultApps: async () => {},
    getUpdateState: async () => ({ etat: 'a-jour', version: '0.12.44.22' }),
    checkForUpdates: async () => {},
    installUpdate: async () => {},
    onUpdateState: () => () => {},
    exportData: async (complet) => ({
      favoris: 3,
      pages: 12,
      profils: complet ? 1 : 0,
      permissions: complet ? 4 : 0,
      archive: complet ? 5 : 0
    }),
    previewImport: async () => ({
      ajouts: {
        favoris: 3,
        pages: 12,
        espaces: 1,
        profils: 1,
        permissions: 4,
        archive: 5,
        conflits: 2,
        reglages: true
      },
      complet: true,
      exporteLe: Date.now() - 86_400_000
    }),
    confirmImport: async () => ({
      favoris: 3,
      pages: 12,
      espaces: 1,
      profils: 1,
      permissions: 4,
      archive: 5,
      conflits: 2,
      reglages: true
    }),
    cancelImport: async () => {},
    openHistoryPage: async () => undefined,
    clearBrowsingData: async () => undefined,
    // Pas de menu contextuel dans l'aperçu : les pages y sont un cadre, sans clic droit de Chromium (ARB-40).
    getPageMenu: async () => null,
    onPageMenu: () => () => undefined,
    pageMenuAction: async () => undefined,
    // Pas de recherche dans l'aperçu : la page y est simulée, Ctrl+F est celui du navigateur.
    findInPage: async () => undefined,
    closeFind: async () => undefined,
    onFindResult: () => () => undefined,
    onFindFocus: () => () => undefined,
    peekAction: async () => undefined,
    onPeekInfo: () => () => undefined,
    showBlockedPopups: async () => undefined,
    // Panneau des permissions (ARB-145) : deux sites d'exemple, réglages en mémoire.
    getPermissionsPanel: async () => panneauPermissions,
    onPermissionsPanel: (callback) => {
      ecouteursPermissions.add(callback)
      return () => ecouteursPermissions.delete(callback)
    },
    openSitePermissions: async () => {
      if (overlay) return
      panneauPermissions = true
      ecouteursPermissions.forEach((callback) => callback(true))
      overlay = true
      overlayListeners.forEach((fn) => fn(overlay))
    },
    listSitePermissions: async () => sitesPermissions.map((site) => ({ hote: site.hote, choix: { ...site.choix } })),
    setSitePermission: async (hote, permission, choix) => {
      const site = sitesPermissions.find((autre) => autre.hote === hote)
      if (!site) return
      if (choix === 'demander') delete site.choix[permission]
      else site.choix[permission] = choix
    },
    resetSitePermissions: async (hote) => {
      sitesPermissions = sitesPermissions.filter((site) => site.hote !== hote)
    },
    listPopupSites: async () => ['exemple.fr'],
    removePopupSite: async () => undefined,
    allowPopups: async () => undefined,
    closePopupNotice: async () => undefined,
    showTooltip: async () => undefined,
    hideTooltip: async () => undefined,
    getDownloads: async () => downloads,
    onDownloads: (callback) => {
      downloadListeners.add(callback)
      return () => downloadListeners.delete(callback)
    },
    pauseDownload: async (id) => {
      if (downloads.find((item) => item.id === id)?.etat === 'en-cours') setDownload(id, { etat: 'en-pause' })
    },
    resumeDownload: async (id) => {
      if (downloads.find((item) => item.id === id)?.etat === 'en-pause') setDownload(id, { etat: 'en-cours' })
    },
    cancelDownload: async (id) => {
      if (estActif(downloads.find((item) => item.id === id)?.etat ?? 'annule')) setDownload(id, { etat: 'annule' })
    },
    // Pas d'Explorateur dans l'aperçu (ARB-56).
    openDownload: async () => undefined,
    revealDownload: async () => undefined,
    removeDownload: async (id) => {
      const item = downloads.find((candidate) => candidate.id === id)
      if (!item || estActif(item.etat)) return
      downloads = downloads.filter((candidate) => candidate.id !== id)
      downloadListeners.forEach((fn) => fn(downloads))
    },
    // Paramètres (ARB-57) : gardés en mémoire ; pas de boîte système dans l'aperçu, « Choisir » pose un dossier fictif.
    getSettings: async () => ({ ...reglages }),
    setHomePage: async (url) => {
      const accueil = accueilValide(url)
      if (!accueil) throw new Error('Adresse http(s) attendue')
      changerReglages({ ...reglages, accueil })
    },
    setReducedMotion: async (animationsReduites) => changerReglages({ ...reglages, animationsReduites }),
    setArchiveDelay: async (heures) => {
      if (!delaiArchivageValide(heures)) throw new Error('Délai inconnu')
      changerReglages({ ...reglages, archivageHeures: heures })
    },
    setSleepDelay: async (minutes) => {
      if (!delaiVeilleValide(minutes)) throw new Error('Délai inconnu')
      changerReglages({ ...reglages, veilleMinutes: minutes })
    },
    getMemory: async () => ({ mo: 0, enVeille: 0 }),
    listWorkSessions: async () => sessionsTravail.map(({ urls: _urls, ...session }) => session).reverse(),
    saveWorkSession: async (nom) => {
      const propre = nomSessionLibre(nom)
      const urls = tabs.map((tab) => tab.url)
      const id = prochaineSession++
      sessionsTravail.push({ id, nom: propre, creee: Date.now(), onglets: urls.length, urls })
      return id
    },
    renameWorkSession: async (id, nom) => {
      sessionDe(id).nom = nomSessionLibre(nom, id)
    },
    duplicateWorkSession: async (id) => {
      const source = sessionDe(id)
      const nom = nomDeCopie(
        source.nom,
        sessionsTravail.map((s) => s.nom)
      )
      sessionsTravail.push({ ...source, id: prochaineSession++, nom, creee: Date.now() })
    },
    deleteWorkSession: async (id) => {
      sessionsTravail = sessionsTravail.filter((s) => s.id !== id)
    },
    restoreWorkSession: async (id) => {
      for (const url of sessionDe(id).urls) createTab(url)
    },
    // Cibles de l'aperçu (ARB-158) : en mémoire, la page ajoutée est un exemple (pas d'onglet réel ni de capture).
    listTargets: async () => cibles.map((c) => ({ id: c.id, nom: c.nom, creee: c.creee, elements: c.elements.length })),
    createTarget: async (nom) => {
      const propre = nomCibleValide(nom)
      if (!propre) throw new Error('Nom de cible invalide')
      if (cibles.some((c) => c.nom.toLowerCase() === propre.toLowerCase()))
        throw new Error('Une cible porte déjà ce nom')
      const id = prochaineCible++
      cibles.push({ id, nom: propre, creee: Date.now(), elements: [] })
      return id
    },
    renameTarget: async (id, nom) => {
      const propre = nomCibleValide(nom)
      if (!propre) throw new Error('Nom de cible invalide')
      if (cibles.some((c) => c.id !== id && c.nom.toLowerCase() === propre.toLowerCase()))
        throw new Error('Une cible porte déjà ce nom')
      const cible = cibles.find((c) => c.id === id)
      if (cible) cible.nom = propre
    },
    deleteTarget: async (id) => {
      cibles = cibles.filter((c) => c.id !== id)
    },
    listTargetItems: async (id) => [...(cibles.find((c) => c.id === id)?.elements ?? [])],
    addTargetItem: async (id, type, texte) => {
      const cible = cibles.find((c) => c.id === id)
      if (!cible) throw new Error('Cible introuvable')
      if (type === 'note') {
        const note = noteValide(texte)
        if (!note) throw new Error('Note vide ou trop longue')
        cible.elements.push({ id: prochainElement++, type, titre: '', texte: note, cree: Date.now() })
      } else {
        cible.elements.push({
          id: prochainElement++,
          type,
          titre: 'Exemple',
          url: 'https://example.com/',
          cree: Date.now()
        })
      }
    },
    updateTargetNote: async (id, texte) => {
      const note = noteValide(texte)
      if (!note) throw new Error('Note vide ou trop longue')
      const element = cibles.flatMap((c) => c.elements).find((e) => e.id === id && e.type === 'note')
      if (!element) throw new Error("Cet élément n'est pas une note")
      element.texte = note
    },
    removeTargetItem: async (id) => {
      for (const c of cibles) c.elements = c.elements.filter((e) => e.id !== id)
    },
    openTargetItem: async (id) => {
      const url = cibles.flatMap((c) => c.elements).find((e) => e.id === id)?.url
      if (url) createTab(url)
    },
    exportTarget: async () => false,
    listRoutingRules: async () => reglesRoutage.map((regle) => ({ ...regle })),
    addRoutingRule: async (motif, espace) => {
      const propre = motifValide(motif)
      if (!propre) throw new Error('Motif invalide')
      if (!workspaces.some((w) => w.id === espace)) throw new Error('Espace inconnu')
      if (reglesRoutage.some((r) => r.motif === propre)) throw new Error('Une règle porte déjà ce motif')
      if (reglesRoutage.length >= REGLES_MAX) throw new Error(`${REGLES_MAX} règles au plus`)
      const id = prochaineRegle++
      reglesRoutage.push({ id, motif: propre, espace, actif: true })
      return id
    },
    setRoutingRuleEnabled: async (id, actif) => {
      const regle = reglesRoutage.find((r) => r.id === id)
      if (regle) regle.actif = actif
    },
    moveRoutingRule: async (id, sens) => {
      const index = reglesRoutage.findIndex((r) => r.id === id)
      const voisin = reglesRoutage[index + sens]
      if (index === -1 || !voisin) return
      reglesRoutage[index + sens] = reglesRoutage[index]
      reglesRoutage[index] = voisin
    },
    deleteRoutingRule: async (id) => {
      reglesRoutage = reglesRoutage.filter((r) => r.id !== id)
    },
    listArchive: async () => archive.map((element) => ({ ...element })),
    clearArchive: async () => {
      archive = []
    },
    restoreArchived: async (id) => {
      const element = archive.find((autre) => autre.id === id)
      if (!element) return
      archive = archive.filter((autre) => autre !== element)
      createTab(element.url)
    },
    setDownloadFolder: async (action) =>
      changerReglages({
        ...reglages,
        dossierTelechargements: action === 'choisir' ? 'C:/Users/Aperçu/Téléchargements' : null
      }),
    onSettings: (callback) => {
      reglagesListeners.add(callback)
      return () => reglagesListeners.delete(callback)
    },
    getSearchEngine: async () => ({ ...moteur }),
    setSearchEngine: async (choix) => {
      moteur = choix
    },
    getTheme: async () => theme,
    setTheme: async (choice) => {
      theme = choice
      themeChoiceListeners.forEach((fn) => fn(theme))
    },
    onTheme: (callback) => {
      themeChoiceListeners.add(callback)
      return () => themeChoiceListeners.delete(callback)
    },
    // Dans l'aperçu, Ctrl+L est traité par la page elle-même (MainView) : rien ne l'émet.
    onFocusAddress: () => () => undefined,
    // L'aperçu ne garde pas de session : jamais d'invite de restauration.
    getRestoreOffer: async () => false,
    onRestoreOffer: () => () => undefined,
    answerRestoreOffer: async () => undefined,
    // Ni base ni incident dans l'aperçu.
    getDataIncident: async () => null,
    onDataIncident: () => () => undefined,
    dismissDataIncident: async () => undefined
  }

  createTab('https://www.google.com')
  createTab('https://github.com')
  createTab('https://react.dev')
  activeTabId = tabs[0].id
  window.arbalete = api
  return true
}
