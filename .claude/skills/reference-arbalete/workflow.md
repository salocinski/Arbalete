# Arbalète — workflow gstack, CI et audits

Déplacé de `CLAUDE.md` (ARB-171). À charger avant un `/ship`, une revue de sécurité ou en cas de doute
sur la CI. L'essentiel reste dans `CLAUDE.md` (barrière avant PR, règles, conventions).

## CI et reprise par /ship

- CI (`.github/workflows/ci.yml`, ARB-8) : à chaque push sur `main` et chaque PR, sur `windows-latest`, deux jobs.
  `verifier` (phase 1) : `npm ci`, cache du binaire d'Electron (`actions/cache`, clé `CLE_CACHE_ELECTRON` = `electron-windows-<version>`, vérifiée par `src/ci.test.ts`), `npx install-electron`, `npm run typecheck`, `npm run lint`, `npm run format:check`, `npm run test:unit` et `npm run build`.
  `smoke` (phase 2) : `npm ci`, même cache, `npx install-electron` et `npm run test:smoke`, sans nouvel essai automatique ; en cas
  d'échec, `arbalete-browser/test-results/` est gardé 7 jours dans l'artefact `smoke-test-results` (simple avertissement
  si le dossier est absent ou vide). Droits en lecture seule, actions épinglées par empreinte (Dependabot les met à jour), `continue-on-error` et les nouveaux essais
  interdits par `src/ci.test.ts`.
  Phase 3 : le badge CI du `README.md` suit `main`, et le ruleset GitHub `PR-Rule` (réglage du dépôt, hors Git) exige les deux
  contrôles « Typecheck, tests unitaires, build » et « Smoke test (Electron) » avant fusion. Renommer un job du workflow
  oblige à mettre à jour ce ruleset, sinon plus aucune PR ne fusionne.
- Reprise de la CI par `/ship` (ARB-133) : `.gstack/pregate.json` (lu depuis `main`, donc effectif seulement après la fusion de la PR qui l'ajoute) associe aux deux lanes de `/ship`, dont la commande doit rester **exacte** (`cd arbalete-browser && npm run typecheck && npm run lint && npm run format:check && npm run test:unit` et `cd arbalete-browser && npm run test:smoke`), les jobs « Typecheck, tests unitaires, build » et « Smoke test (Electron) » ; chaque job écrit `tree.json` (`scripts/ci-tree-json.mjs`) et le publie (artefacts `tested-tree-verifier` et `tested-tree-smoke`). Renommer un job ou changer une de ces commandes casse la reprise (et le ruleset `PR-Rule`) ; `.gstack/ship-policy.json` fixe la version minimale de gstack. Preuve avant PR : `gstack-ci-carry find --base main --policy-from head --simulate --command '<commande>' --allow-repo-commands`.
- PR Dependabot : la CI couvre typecheck, tests unitaires, build et smoke ; fusionner une PR dont les deux jobs sont verts.

## Cycle de travail avec gstack

## Cycle de travail avec gstack

gstack enchaîne Réfléchir → Planifier → Construire → Revoir → Tester → Livrer → Rétro. Correspondance
avec le tableau `kanban.html` :

| Étape | Skill gstack | Quand l'utiliser sur Arbalète | Statut du ticket |
|---|---|---|---|
| Réfléchir | `/office-hours`, `/spec` | Début d'une epic floue (espaces, extensions) | À faire |
| Planifier | `/plan-eng-review` | Toute epic qui touche main/IPC/données (EP-02, 04, 06, 07, 12) | À faire |
| Planifier | `/plan-design-review`, `/design-consultation` | EP-05 (refonte Atmospheric Minimalism), faire évoluer `DESIGN.md` | À faire |
| Construire | — | Implémentation sur une branche `arb-<n>` | En cours |
| Revoir | `/review` | Avant chaque PR | En revue |
| Tester | `/qa` sur http://localhost:5180 | Tout changement d'interface | En revue |
| Sécurité (rapide) | `/cso` | Contrôle de routine : fin de chaque epic qui touche main, preload, IPC ou permissions | En revue |
| Sécurité (audit complet) | skill `security-audit` (Cloudflare) | Jalons : fin d'EP-02, avant le passage en public (ARB-91), avant d'activer les extensions (EP-04), avant chaque version distribuée (EP-14) | En revue |
| Déboguer | `/investigate` | Bug dont la cause n'est pas évidente | En cours |
| Livrer | `/ship` | Ticket terminé : sync main, vérifs, VERSION, CHANGELOG, PR | Terminé |
| Rétro | `/retro` | Fin de chaque epic | — |

Garde-fous utiles : `/careful` avant une opération destructive, `/freeze <dossier>` pour limiter les
modifications à une zone (ex. `arbalete-browser/src/renderer` pendant EP-05).


## Audits de sécurité

### Audits de sécurité

Deux niveaux complémentaires :

- **`/cso` (gstack)** : revue rapide de la posture de sécurité, à lancer souvent.
- **`security-audit` (Cloudflare, https://github.com/cloudflare/security-audit-skill)** : audit approfondi en six
  phases (reconnaissance, chasse guidée par la couverture, validation adverse par un agent indépendant,
  rapport). Coûteux en temps et en jetons : réservé aux jalons du tableau ci-dessus. Le lancer explicitement :
  « audit de sécurité complet de ce dépôt ». Fichiers de référence les plus utiles pour Arbalète :
  `DESKTOP-MOBILE-AND-LOCAL-IPC.md` (pont webview, IPC, preload), `CLIENT-SIDE.md`,
  `SUPPLY-CHAIN-AND-RELEASE.md` (dépendances, mises à jour, extensions).

Règles pour les résultats d'audit :

1. **Jamais dans le dépôt** : la sortie reste dans `~/security-audit-skill/arbalete/run-<N>` (valeur par défaut).
   Le dépôt deviendra public (ARB-91) : un rapport de failles non corrigées ne doit pas y être commité.
2. Chaque faille `confirmed` devient un **avis de sécurité privé GitHub** (onglet Security), pas une issue publique,
   et un ticket dans le tableau sans détail exploitable.
3. Les éléments `needs_validation` sont vérifiés sous Windows dans `npm run dev` avant d'être classés.
4. Les audits sont cumulatifs : relancer sur le même dossier de sortie pour combler les trous de couverture.

Skills **non pertinents** ici : `/land-and-deploy`, `/canary`, `/setup-deploy`, `/benchmark` (Core Web Vitals
d'un site), les skills `ios-*`, `/supabase`, `/ubicloud`.

## Installation de gstack

## gstack (recommended)

This project uses [gstack](https://github.com/garrytan/gstack) for AI-assisted workflows.
Install it for the best experience (Windows : Git for Windows, Bun et Node.js requis) :

```powershell
git clone --depth 1 https://github.com/garrytan/gstack.git $HOME\.claude\skills\gstack
cd $HOME\.claude\skills\gstack
.\setup.ps1 --team
```

Skills like /qa, /ship, /review, /investigate, and /browse become available after install.
Use ~/.claude/skills/gstack/... for gstack file paths.

## Skill routing

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. Route only to skills in the session's available-skills list; answer directly for quick questions or small scoped edits.

Key routing rules:
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate, unless one read-only check confirms the cause and a narrow fix (then fix it and run the focused test)
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
- Author a backlog-ready spec/issue → invoke /spec
