# Arbalète — application desktop

Navigateur Windows inspiré d'Arc, construit avec Electron, React, TypeScript et Vite.

## Prérequis

- Windows 10/11
- Node.js LTS (20.19 ou 22.12 et plus, déclaré dans `engines` de `package.json`)
- npm

## Démarrer

Dans PowerShell, à la racine du projet :

```powershell
npm install
npm run dev
```

Le binaire d'Electron est téléchargé par `npm install` / `npm ci` (crochet `postinstall`, sans effet en CI). Si le
téléchargement a échoué (hors ligne), lancer `npx install-electron` : sans le binaire, `npm run dev` échoue.

Aperçu de l'interface dans un navigateur, sans Electron (API simulée), pour les tests `/qa` et `/design-review` de gstack :

```powershell
npm run dev:web   # http://localhost:5180
```

## Interactions incluses

- Barre latérale masquée à l'ouverture : elle apparaît par-dessus la page au survol du bord gauche ; `Ctrl+Shift+B` ou le bouton d'épingle la garde ouverte, étendue (largeur réglable de 200 à 400 px en glissant son bord droit, ou au clavier avec les flèches, Début et Fin) ou compacte (68 px, icônes seules, bouton de la barre de contrôle) ; le mode et la largeur sont conservés au redémarrage
- Nouvel onglet : `Ctrl+T`
- Fermer l'onglet actif : `Ctrl+W` ; rouvrir le dernier onglet fermé : `Ctrl+Maj+T` (jusqu'à 10, en fin de liste, sans son historique de navigation)
- Focus sur la barre d'adresse : `Ctrl+L`
- Précédent / suivant : `Alt+←` / `Alt+→`
- Zoom de la page de l'onglet actif : `Ctrl+=` (plus), `Ctrl+-` (moins), `Ctrl+0` (100 %) ; plein écran : `F11`
- Changer d'onglet : `Ctrl+Tab` / `Ctrl+Maj+Tab` (ou `Ctrl+PageDown` / `Ctrl+PageUp`), en boucle ; `Ctrl+1` à `Ctrl+8` visent le n-ième onglet, `Ctrl+9` le dernier
- Changer d'espace : `Ctrl+Alt+→` (suivant) / `Ctrl+Alt+←` (précédent), en boucle
- Recharger la page de l'onglet actif : `F5` ou `Ctrl+R` ; sans le cache : `Ctrl+F5`, `Maj+F5` ou `Ctrl+Maj+R`
- Rechercher dans la page : `Ctrl+F` ; compteur « 3/12 », `Entrée` / `Maj+Entrée` pour le résultat suivant / précédent, `Échap` ou la croix pour fermer (absent de l'aperçu navigateur)
- Suggestions de la barre d'adresse : en tapant, une liste propose de chercher ou d'aller à l'adresse, puis les pages déjà visitées ; `↑` / `↓` choisissent une ligne, `Entrée` ou un clic l'ouvre, `Échap` la ferme (absentes de l'aperçu navigateur)
- Ces raccourcis agissent aussi depuis une page web ou la barre latérale (interceptés par le processus principal)
- Navigation Chromium réelle via `WebContentsView`
- Onglets créés, sélectionnés et fermés
- Espaces de travail : le sélecteur de la barre latérale liste les espaces (Développement, Personnel et Recherche au premier lancement) ; son menu crée, renomme, réordonne et supprime un espace (le dernier ne se supprime pas ; supprimer un espace ferme ses onglets) ; un clic droit sur le nom de l'espace ouvre « Changer la couleur… » (14 couleurs) ; changer d'espace affiche les onglets de cet espace (les autres restent ouverts, masqués), chaque espace garde son dernier onglet actif, et l'espace affiché revient au redémarrage ; l'entrée « Profil… » du menu de l'espace ouvre une modale de profils de navigation (Principal = session par défaut) : rattacher l'espace à un profil recharge ses onglets dans la partition du profil (cookies, cache, stockage, permissions, zoom et pop-ups autorisées par site propres), et l'on y crée, renomme, supprime (refusé pour le principal et tant que des espaces y sont rattachés) et efface les données d'un profil ; historique, favoris, archive, téléchargements et réglages restent communs (un téléchargement, une pop-up ou une page en cours à la bascule sont perdus)
- Espace privé : l'entrée « Nouvel espace privé » du sélecteur ouvre un espace éphémère (icône œil barré) dont les pages vivent dans une session en mémoire : rien n'est écrit (session des onglets, historique, favoris, archive, réglages par site, téléchargements en base) et les extensions y sont coupées ; supprimer l'espace ferme ses onglets et efface cookies et cache ; il ne se renomme, ne se déplace ni ne change de couleur ou de profil
- Thème manuel sombre / clair / système (le mode système est le défaut initial ; le thème choisi est conservé au redémarrage)
- Session des onglets restaurée au redémarrage, avec un bandeau pour reprendre une session interrompue
- Historique enregistré à chaque navigation vers une autre page
- Panneau Historique (bouton « Historique » de la barre latérale) : visites les plus récentes d'abord, regroupées par jour, une page une fois par jour ; la saisie filtre par titre ou adresse, un clic ou Entrée (première ligne) ouvre la page dans un nouvel onglet, `Échap` ferme ; le pied du panneau efface par période (dernière heure, 24 h, 7 jours, tout) l'historique, les cookies et le cache, après un second clic de confirmation (cookies et cache toujours en entier) ; `Ctrl+H` l'ouvre depuis la page, la barre ou la fenêtre (200 lignes au plus ; une corbeille supprime une ligne, c'est-à-dire les visites de cette page ce jour-là, sans confirmation ; absent de l'aperçu navigateur)
- Favicon du site dans chaque onglet de la barre latérale (adresses `https:` et images `data:` seulement ; icône générique sinon)
- Étoile de la barre d'adresse : ajoute la page de l'onglet actif aux favoris, ou l'en retire (pages web seulement)
- Grille de favoris en haut de la barre latérale : les 8 premiers favoris ajoutés, en tuiles (initiale du site, titre en infobulle) ; un clic active l'onglet déjà ouvert sur cette adresse, sinon l'ouvre dans un nouvel onglet
- Panneau Favoris (bouton « Favoris » de la barre latérale) : tous les favoris, rangés par dossier puis « Sans dossier » ; on y crée, renomme et supprime un dossier (un niveau ; supprimer un dossier garde ses favoris), on range un favori par sa liste « Dossier » ou on le retire, un clic l'ouvre ; le bouton « Importer depuis Chrome ou Edge (fichier HTML) » ajoute les favoris d'un fichier exporté par l'un de ces navigateurs (20 Mo au plus, pages web seulement, adresses déjà présentes ignorées, dossiers du même nom réutilisés, sous-dossiers aplatis dans le dossier nommé le plus proche) ; la grille de la barre latérale ne tient pas compte des dossiers (absent de l'aperçu navigateur)
- Téléchargements : un fichier proposé par une page (adresses web et `blob:`) s'enregistre sans invite dans le dossier Téléchargements, sans écraser un fichier existant ; progression, pause, reprise, annulation et retrait depuis le panneau de la barre latérale, puis, une fois terminé, « Ouvrir le fichier » (application par défaut de Windows, refusé pour un fichier exécutable) et « Afficher dans le dossier » (Explorateur) ; l'historique (200 derniers) est conservé en base, et un téléchargement resté actif à l'arrêt apparaît interrompu au redémarrage ; 20 actifs au plus
- Clic droit dans une page : menu dans la couche d'overlays, au point du clic ; « Précédent », « Suivant » (si possible) et « Recharger » sur la page, « Ouvrir le lien dans un nouvel onglet » et « Copier l'adresse du lien » sur un lien web, « Enregistrer l'image », « Copier » sur une sélection, « Inspecter » hors de l'app empaquetée ; `Échap`, un clic ailleurs ou une entrée le ferme (ni correcteur orthographique ni menu dans les champs de saisie ; absent de l'aperçu navigateur)
- Clic droit sur un onglet : menu « Nouvel onglet », « Dupliquer » (même adresse web), « Épingler » / « Désépingler » (l'onglet épinglé perd son bouton de fermeture), « Copier l'adresse » (pages web seulement), « Fermer les autres onglets » (ceux de l'espace, sauf l'onglet visé et les épinglés ; rouvrables par `Ctrl+Maj+T`) et « Fermer l'onglet » ; l'épinglage est conservé au redémarrage
- Onglets du jour et archive : la barre latérale range les onglets épinglés sous « Épinglés », en tête, et les autres sous « Aujourd’hui » ; un onglet non épinglé, ni affiché dans son espace ni sonore, laissé de côté plus longtemps que le délai de Paramètres (12 h par défaut, ou 24 h, 7 jours, 30 jours, jamais) est rangé dans l'archive puis fermé (pages web seulement, 200 gardées) ; le bouton « Archive » les liste, un clic rouvre la page dans l'espace affiché et « Vider l'archive » supprime tout après un second clic de confirmation
- Dossiers d'onglets : le bouton « Nouveau dossier » du titre « Aujourd’hui » crée un dossier dans l'espace affiché (nom saisi aussitôt) ; glisser un onglet sur l'en-tête d'un dossier l'y range, sur un autre onglet il prend son dossier, sur le titre « Aujourd’hui » il en sort ; l'en-tête replie ou déplie (l'onglet actif reste visible), le crayon ou le double-clic renomme, la croix supprime le dossier sans fermer ses onglets ; épingler un onglet le sort de son dossier ; dossiers et appartenance reviennent au redémarrage (ni dossiers imbriqués, ni menu contextuel du dossier, ni dossiers en mode compact ; absent des tests Playwright)
- Routage des liens : la section « Routage des liens » de Paramètres envoie les liens ouverts depuis une autre application vers un espace selon des règles (domaine, sous-domaines ou chemin ; la première règle active l'emporte, sinon l'espace affiché) ; aucune page déjà ouverte n'est déplacée.
- Sessions de travail : le bouton « Sessions » de la barre latérale enregistre les onglets web ouverts (espaces, dossiers, épinglés et vue partagée compris, jamais l'espace privé) sous un nom ; on renomme, duplique, supprime ou rouvre une session, ses onglets s'ajoutant à ceux déjà ouverts sans rien fermer. Seul l'onglet actif charge sa page, les autres à leur affichage ; rouvrir est refusé au-delà de 300 onglets ouverts ; les sessions ne sont pas dans la sauvegarde exportée
- Sauvegarde des données : la section « Sauvegarde des données » de Paramètres exporte favoris (avec leurs dossiers), historique (50 dates par page, 20 000 pages au plus), espaces et réglages (sauf le dossier de téléchargement) dans un fichier JSON non chiffré, via une boîte système ; l'import ajoute ce que le fichier contient sans rien supprimer (favoris, pages, visites et espaces déjà présents gardés, rejouer un import ne change rien), seuls les réglages du fichier remplacent les actuels ; le fichier est validé en entier avant toute écriture (50 Mo au plus, version plus récente refusée) ; la case « Sauvegarde complète » y ajoute les profils, les permissions de site, l'archive et les onglets ouverts (versés dans l'archive à la restauration, dans la limite de la place restante : l'archive existante n'est jamais évincée) ; à l'import, seuls les refus de permission sont appliqués, une autorisation du fichier ne l'est jamais ; l'import s'affiche d'abord en aperçu (ajouts, réglages remplacés, permissions en conflit gardées) et n'écrit qu'après « Restaurer » ; cookies, mots de passe et données des sites n'y figurent jamais ; téléchargements non plus (aperçu navigateur : simulé)
- Navigateur par défaut : l'installeur déclare Arbalète à Windows pour les liens http et https (clés sous HKCU, retirées à la désinstallation) ; elle apparaît dans « Applications par défaut », que la section « Navigateur par défaut » de Paramètres ouvre (nom du navigateur actuel affiché) ; Windows réserve le choix à l'utilisateur, aucun code ne peut l'imposer, et un lien cliqué dans une autre application s'ouvre ensuite dans un onglet (absent de l'aperçu navigateur ; pas d'association des fichiers .html)
- Mises à jour automatiques : l'application installée cherche une nouvelle version dans la dernière Release GitHub 30 s après le démarrage puis toutes les 6 h, la télécharge en arrière-plan (sha512 de `latest.yml` vérifié) et l'installe à la fermeture, ou tout de suite par « Redémarrer et installer » ; la section « Mises à jour » de Paramètres montre l'état et la progression (rien ne se vérifie dans `npm run dev` ; installeur publié signé par SignPath, mais un build local reste non signé et ne se met pas à jour ; absent de l'aperçu navigateur)
- Permissions de site : le plein écran de la page est accordé ; caméra, micro, notifications et position ouvrent une invite modale « Autoriser / Refuser » dont le choix est mémorisé pour le site (`Échap` ou un clic à côté refuse cette fois seulement) ; la lecture du presse-papiers demande aussi l'autorisation (l'écriture, HID, USB, série et le reste restent refusés) ; le bouton « Permissions » de la barre latérale ouvre un panneau qui liste les sites au choix mémorisé et règle chaque permission sur Demander, Autoriser ou Bloquer (« Réinitialiser » efface le site), et une icône à droite de la barre d'adresse signale les permissions accordées à la page de l'onglet actif et ouvre ce panneau, qui liste aussi les sites autorisés à ouvrir des pop-ups sans geste (profil de l'espace affiché) et permet de retirer chaque autorisation (absent de l'aperçu navigateur : panneau simulé)
- Adresse d'un lien survolé dans une petite bulle au bas de la page, comme dans Arc (pas de barre d'état) ; elle passe de l'autre côté sous la souris et n'apparaît pas dans l'aperçu navigateur (`npm run dev:web`)

## État actuel et limites

Arbalète est en développement, pas encore un navigateur prêt à être utilisé quotidiennement.

- Les téléchargements s'enregistrent sans invite dans le dossier Téléchargements (sans choix du dossier ni confirmation, quel que soit le type de fichier) ; l'historique et les favoris sont enregistrés ; le panneau Historique n'a pas de pagination, et les favoris n'ont ni glisser-déposer, ni ordre au choix, ni dossiers imbriqués.
- Le sélecteur d'espaces change les onglets affichés et la session les rattache à leur espace ; le rendu du sélecteur n'a été essayé que dans l'aperçu navigateur.
- Le thème suit `nativeTheme` : en mode système, il s'adapte au thème clair/sombre de Windows.
- Les permissions de site sont restrictives : seuls le plein écran, la caméra, le micro, les notifications, la position et la lecture du presse-papiers se décident (invite par site), tout le reste est refusé ; le panneau « Permissions » permet de revenir sur un choix mémorisé (retirer une permission ne coupe pas un flux déjà ouvert).
- Les extensions Chrome (Manifest V3) sont éteintes par défaut : une fois activées dans Paramètres, on les installe depuis un dossier ou depuis le Chrome Web Store (signature du `.crx` vérifiée, mise à jour à la demande). Pas de barre d'actions ni de popups d'extension, et Electron ne garantit pas la compatibilité avec toutes les extensions du Store.
- Les onglets d'un espace sans profil particulier utilisent la session par défaut commune ; seuls les profils (et l'espace privé) en changent.
- L'interface React se superpose au contenu Chromium via `WebContentsView`; le processus principal synchronise la zone visible à partir de la géométrie envoyée par le renderer. La barre latérale est une seconde vue native de la même interface (`?vue=barre`), posée au-dessus de la page.

## Architecture

- `src/main/index.ts` : fenêtre, gestion des vues web, navigation, IPC et raccourcis clavier.
- `src/main/favicon.ts` : choix du favicon transmis à l'interface, dont la CSP n'autorise que `'self'`, `data:` et `https:` pour les images.
- `src/main/telechargements.ts` et `src/main/gestionnaireTelechargements.ts` : nom de fichier sûr et chemin libre, liste des téléchargements (`will-download`), progression, pause, reprise, annulation, ouverture du fichier terminé (hors exécutables) et affichage dans l'Explorateur ; persistés par `donnees/telechargements.ts` (migration 6) et affichés par `components/DownloadsOverlay.tsx`.
- `src/main/navigationClavier.ts` : reconnaissance des raccourcis de changement d'onglet (Ctrl+Tab, Ctrl+1…9), d'espace (Ctrl+Alt+←/→) et de rechargement (F5, Ctrl+R), et onglet ou espace visé.
- `src/main/ongletsFermes.ts` : pile des 10 derniers onglets fermés (adresses web et `file:`), pour `Ctrl+Maj+T`.
- `src/main/apercuUrl.ts` : texte, placement et document de la bulle d'adresse du lien survolé, vue native dédiée (décision 0003).
- `src/main/recherche.ts` : placement de la petite vue native de recherche (coin haut-droit de la page) et texte accepté ; sa vue est `?vue=recherche` (`views/FindView.tsx`).
- `src/main/menuPage.ts` : choix des entrées du menu contextuel d'une page selon le clic (lien, image, sélection) et filtre des adresses web ; liste fermée d'entrées dans `src/shared/menuPage.ts` ; le menu est affiché par la vue de la barre latérale, qui seule choisit une entrée.
- `src/shared/menuOnglet.ts` : actions du menu d'un onglet (liste fermée validée par le processus principal, canal `browser:tab-action`) et onglets à fermer par « Fermer les autres » (épinglés gardés).
- `src/shared/ordreOnglets.ts` : nouvel ordre des onglets après un glisser-déposer (canal `browser:move-tab`) ; les onglets des autres espaces gardent leur place.
- `src/shared/dossiersOnglets.ts` : validation du nom d'un dossier d'onglets (1 à 60 caractères) et découpage de la liste en sections par dossier ; dépôt `src/main/donnees/dossiersOnglets.ts` (table `dossier_onglet`, migration 9) ; canaux `browser:create-tab-folder`, `rename-tab-folder`, `toggle-tab-folder`, `delete-tab-folder` et `set-tab-folder`.
- `src/shared/historique.ts` : regroupement des visites par jour et libellés (« Aujourd’hui », « Hier ») du panneau Historique (`components/HistoryPanel.tsx`, modale de la couche d'overlays), et périodes d'effacement (`debutEffacement`) ; lecture filtrée et `effacerHistorique` dans `src/main/donnees/historique.ts`, canal `browser:clear-browsing-data` dans `src/main/index.ts`.
- `src/shared/permissions.ts` : permissions de site (correspondance avec celles d'Electron, décision refus > accord > invite, phrase de l'invite) ; choix mémorisés par `src/main/donnees/permissionsSites.ts` ; l'invite est affichée par la vue de la barre latérale (`components/PermissionModal.tsx`, modale de la couche d'overlays), canal `browser:answer-permission`. Panneau de gestion par site : `components/PermissionsPanel.tsx`, canaux `browser:list-site-permissions`, `set-site-permission`, `reset-site-permissions` et `open-site-permissions`.
- `src/main/miseAJour.ts` et `src/shared/miseAJour.ts` : mises à jour automatiques (electron-updater, Releases GitHub, publiées à la main par `.github/workflows/release.yml`) et leur état ; `src/shared/version.ts` replie la version à 4 segments de `VERSION` en semver (0.12.44.22 -> 0.12.44022).
- `scripts/apres-signature.mjs` et `src/shared/signature.ts` : après la signature de l'installeur par SignPath (`release.yml`, configurations d'artefact dans `.signpath/`, décision 0006), remise d'accord de `latest.yml` (sha512, taille) et suppression du blockmap périmé.
- `scripts/smoke-exe.mjs` : démarre l'exe empaqueté (profil jetable, fenêtre ouverte, processus stable 5 s, pas de mode Node ni d'inspecteur) ; lancé par `ci.yml` sur un build `dist.mjs --dir` et par `release.yml` sur l'exe signé. Le contenu de la page n'est pas contrôlé.
- `src/main/suggestions.ts` : construction de la liste des suggestions, flèches et validation des entrées ; la liste est affichée par la vue de la barre latérale (`components/SuggestionsOverlay.tsx`).
- `src/main/donnees/` : base SQLite `arbalete.db` (dossier de données de l'utilisateur), migrations, dépôts (session, historique, favoris, espaces, téléchargements), export et import JSON des données (`exportDonnees.ts`) et préférences (thème choisi, mode et largeur de la barre latérale).
- `src/shared/barre.ts` : largeurs et transitions de la barre latérale (étendue, compacte, masquée), partagées par le processus principal et l'aperçu web.
- `src/preload/index.ts` : API IPC minimale exposée à l'interface.
- `src/renderer/src/App.tsx` : aiguillage entre la fenêtre et la vue de la barre latérale (`?vue=barre`).
- `src/renderer/src/views/` et `src/renderer/src/components/` : interface et interactions.
- `src/renderer/src/state.ts` et `src/renderer/src/shortcuts.ts` : état suivi depuis le processus principal et raccourcis d'onglets de l'aperçu web.
- `resources/icone.ico` : icône de la fenêtre et de la barre des tâches (16, 32, 48 et 256 px) ; sources dans `branding/`.
- `src/renderer/src/styles.css` : identité visuelle.
- `src/renderer/src/design-system/tokens.css` : design tokens et palettes sombre / claire de `DESIGN.md`, seules couleurs de l'interface.
- `src/renderer/src/components/ui/` : `Button`, `IconButton` et `Input`, composants de base de l'interface (styles dans `design-system/controls.css`).
- `src/renderer/src/design-system/fonts.css` : polices Inter, Manrope et JetBrains Mono (paquets `@fontsource-variable`, licence OFL, textes dans `licences-polices/`), servies localement.

## Prochaines étapes recommandées

1. Tester le démarrage sur Windows et corriger les éventuels écarts de configuration.
2. Réaliser un prototype de compatibilité des extensions avant de figer l'architecture.
3. Mettre en service la signature de l'installeur (ARB-76) : le workflow est câblé, il reste le compte SignPath, la variable `SIGNPATH_ORGANIZATION_ID` et le secret `SIGNPATH_API_TOKEN` du dépôt (voir `docs/decisions/0006-signature-code.md`).
