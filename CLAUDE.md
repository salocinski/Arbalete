# Arbalète — instructions pour Claude

Navigateur Web pour **Windows**, inspiré de l'ergonomie d'**Arc** : barre latérale, espaces de travail,
organisation des onglets, compatibilité visée avec les extensions Chrome. Ce n'est pas une maquette :
l'objectif est un navigateur utilisable au quotidien.

Langue de travail : **français** (code, commentaires, commits et documentation).

## Référence détaillée (skill `reference-arbalete`)

Charger `.claude/skills/reference-arbalete/` avant de modifier un module, d'ajouter un canal IPC ou de
toucher aux tests : `modules.md` (inventaire de `arbalete-browser/src` : rôle, canaux, tables, tests),
`contrat-regression.md` (contrat C1 à C117, profils de test, aperçu web), `workflow.md` (gstack, CI,
audits). Mettre ces fichiers à jour dans la PR qui ajoute un module, un canal, une table ou un test.

## Sources de vérité

| Sujet | Où |
|---|---|
| Vision et stratégie | Document « Synthèse du projet » du projet Claude *Arbalete* |
| Backlog, epics, statuts | **`kanban.html`** (racine) : cartes `ARB-n`, jalons, epics `EP-nn` |
| Design | `DESIGN.md` : référentiel Atmospheric Minimalism |
| Décisions techniques | `docs/decisions/` (une fiche numérotée par choix structurant) |
| Sécurité, extensions, maquettes | `docs/securite/`, `docs/extensions/`, `docs/maquettes/` |
| Versions, identité, licence | `VERSION`, `CHANGELOG.md`, `branding/`, **GPL-3.0-or-later** (aucune dépendance incompatible) |
| Contribution externe | `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, `.github/CODEOWNERS` |

Miroir public (ARB-90) : issues #169 à #181 et GitHub Project « Arbalète : backlog »
(https://github.com/users/salocinski/projects/1) ; les cartes internes (ARB-90, 91, 141) n'y sont pas.
Signalement de conduite : avis privé GitHub (ARB-89, `CODE_OF_CONDUCT.md`).
Un ticket démarré passe à `doing`, un ticket fini à `done` dans `kanban.html`,
dans la PR du ticket. Si un skill gstack (`/ship`, `/review`…) propose `TODOS.md`, répondre **Skip** et
signaler l'élément pour le tableau.

## Structure (résumé)

`arbalete-browser/` : `src/main` (fenêtre, onglets WebContentsView, IPC, `donnees/` SQLite), `src/preload`
(`window.arbalete`), `src/shared` (types et logique pure testée), `src/renderer` (React : fenêtre et barre
latérale), `tests/` (Playwright), `scripts/`, `electron-builder.yml`, `vite-csp.ts`.

## Commandes (dans `arbalete-browser/`)

| Commande | Rôle |
|---|---|
| `npm install` / `npx install-electron` | Dépendances ; binaire Electron (crochet `postinstall`, sauf en CI) |
| `npm run dev` | Application Electron en développement |
| `npm run dev:web` | Aperçu navigateur de l'interface, http://localhost:5180 (API simulée) |
| `npm run typecheck` | `tsc -b` des trois cibles (node, web, test) |
| `npm run lint` / `npm run format` / `npm run format:check` | Oxlint / Prettier (120 colonnes, sans point-virgule) |
| `npm run test:unit` | Tests `node:test` sous le Node d'Electron, sans build |
| `npm run test:smoke` | Build puis Playwright (app construite et mode développement) |
| `npm run build` / `npm run build:web` | Build Electron dans `out/` / aperçu dans `out/web/` |
| `npm run dist` | Installeur NSIS non signé dans `release/` ; ne publie jamais |

## Règles d'architecture (non négociables)

1. **Sécurité Electron** : `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` partout ;
   le renderer ne parle au main que par `window.arbalete` (preload).
2. **IPC** : canal typé dans `src/shared/types.ts`, exposé dans le preload, arguments validés côté main ;
   tout nouveau canal vérifie l'émetteur (`event.senderFrame`).
3. **Pages web** : jamais d'accès Node, jamais le preload de l'interface ; permissions refusées par défaut.
4. **WebContentsView est une couche native au-dessus du HTML** : tout menu, palette ou dialogue qui déborde
   sur la zone de contenu passe par la couche d'overlays (EP-06), jamais par du CSS.
5. **Raccourcis clavier** : côté processus principal (`before-input-event` / menu), sinon inertes quand le
   focus est dans une page.
6. **Windows d'abord** : chemins, LF, polices embarquées de `DESIGN.md` (repli Segoe UI), barre de titre.
7. **Fonctionnel avant visuel** : pas de bouton sans comportement réel ; chaque epic finit par un livrable
   testable.

## Référentiel graphique obligatoire

Consulter `DESIGN.md` avant toute création ou modification d'interface (direction **Atmospheric
Minimalism**). En cas de conflit, signaler le conflit et son impact, proposer une solution compatible, et ne
modifier `DESIGN.md` qu'après validation.

- Design tokens uniquement ; aucune valeur hexadécimale dans les composants.
- Thèmes Dark, Light et System ; Amber réservé aux interactions et états actifs ; densité minimale.
- Réutiliser les composants existants ; documenter toute évolution dans `DESIGN.md`.

## Conventions

- Branches : `arb-<n>-<description-courte>` (tickets), `<issue>-<description>` (contributeurs).
- Commits : `<type>: <résumé>` (`feat`, `fix`, `chore`, `refactor`, `docs`, `test`), ticket dans le corps
  (`Ticket: ARB-12`). Une PR = un ticket ou une petite grappe d'une même epic.
- `VERSION` à 4 segments, gérée par `/ship`.
- Dépendances : `electron` épinglé en exact ; les autres en `^` (le lock fige) ; `@types/node` suit la
  majeure de Node embarquée par Electron.
- CI `windows-latest` : `verifier` (typecheck, lint, format, tests unitaires, build) puis `smoke`
  (Playwright). Le ruleset `PR-Rule` exige les deux contrôles : renommer un job casse le ruleset et la
  reprise `/ship` (`.gstack/pregate.json`, commandes et noms figés). PR Dependabot : fusionner si vert.

## Barrière avant une PR (`/ship` compris)

```bash
cd arbalete-browser && npm run typecheck && npm run lint && npm run format:check && npm run test:unit
```

`npm run test:smoke` en local seulement si la PR clôt la dernière carte d'une epic, si le diff touche
`src/main`, `src/preload` ou l'IPC, ou sur demande ; sinon la CI le fait. Ne pas relancer typecheck ni
test:unit si le dernier commit les a passés ; préférer les `*.test.ts` du module modifié.

Les tests lancent l'app avec `ARBALETE_PROFIL_TEST` (profil jetable, ignoré une fois empaquetée) : ils
tournent même si Arbalète est ouvert. L'app des tests démarre sur une page locale (`/demarrage.html`), sauf
`developpement.spec.ts` (google.com). Interface : `npm run dev:web` ; navigation réelle, WebContentsView et
IPC : `npm run dev` sous Windows.

## Deploy

Aucun déploiement (application de bureau) : `/land-and-deploy`, `/canary` et `/setup-deploy` ne s'appliquent
pas. La distribution relève d'EP-14 (installeur NSIS, signature SignPath, Releases GitHub, mises à jour) :
reste à ouvrir le compte SignPath et à régler la variable et le secret du dépôt avant la première Release
signée.

## Cycle de travail et sécurité

Réfléchir (`/office-hours`, `/spec`) → Planifier (`/plan-eng-review`, design : `/plan-design-review`) →
Construire (branche `arb-<n>`) → Revoir (`/review`) → Tester (`/qa` sur l'aperçu) → Sécurité (`/cso`) →
Livrer (`/ship`) → Rétro (`/retro`). Garde-fous : `/careful` avant une action destructive,
`/freeze <dossier>` pour limiter le périmètre.

- Audits : `/cso` souvent ; skill `security-audit` (Cloudflare) aux jalons (fin d'EP-02, passage en public,
  activation des extensions, version distribuée), sur demande « audit de sécurité complet ».
- Jamais de rapport dans le dépôt (sortie `~/security-audit-skill/arbalete/run-<N>`, dépôt public à venir) :
  une faille confirmée devient un avis de sécurité privé GitHub plus un ticket sans détail exploitable ;
  `needs_validation` se vérifie sous Windows dans `npm run dev` ; audits cumulatifs.
- Non pertinents : `/land-and-deploy`, `/canary`, `/setup-deploy`, `/benchmark`, `ios-*`, `/supabase`.
