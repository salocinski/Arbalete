# ARB-91 : contrôle de l'historique avant l'ouverture du dépôt

Date : 2026-12-01. Périmètre : les 173 commits de toutes les branches du dépôt, au moment du contrôle.

## Méthode

Aucun outil dédié n'était installé (gitleaks, trufflehog). Un script ponctuel, non versionné, a relu les lignes ajoutées de `git log --all -p` (70 864 lignes) et cherché, ligne par ligne :

- clés privées (`-----BEGIN … PRIVATE KEY-----`) ;
- jetons connus : AWS (`AKIA…`), GitHub (`ghp_`, `gho_`, `github_pat_`…), `sk-…` (OpenAI, Anthropic), Slack (`xox…`), Google (`AIza…`), JWT ;
- affectations de secret (`password`, `secret`, `token`, `api_key`, `auth` suivis d'une valeur littérale d'au moins 12 caractères) ;
- adresses web contenant des identifiants (nom d'utilisateur et mot de passe collés devant le nom d'hôte, séparés par deux-points et arobase) ;
- courriels et chemins Windows de profil utilisateur ;
- fichiers ajoutés dont le nom évoque un secret (`.env`, `.pem`, `.key`, `.pfx`, `.npmrc`, `credentials`, base de données).

Les deux images du logo ont aussi été ouvertes : elles ne portent que des Content Credentials C2PA signés par Google, sans EXIF ni GPS.

## Résultat

- Aucun secret : les seules correspondances sont des jeux d'essai factices des tests unitaires, la liste `.gstack-redact-allowlist` et un courriel de mainteneur npm dans `package-lock.json`.
- Aucun nom, courriel ni chemin personnel dans les fichiers, à aucun moment de l'historique.
- GitHub : détection des secrets et protection au push actives, aucune alerte ; l'analyse du code n'a plus d'alerte ouverte.

## Limites

- **Métadonnées des commits** : le nom et l'adresse personnelle du mainteneur figurent comme auteur de presque tous les commits, donc publics. Les retirer demande de réécrire tout l'historique (force push refusé par le ruleset, PR et tags à refaire) : écart accepté le 2026-12-01. À faire pour la suite : réglages GitHub « Keep my email addresses private » et « Block command line pushes that expose my email », puis `user.email` sur l'adresse `…@users.noreply.github.com`.
- Un script maison ne remplace pas un outil de détection : un secret sans préfixe connu, dans un `.json` ou un `.yml`, peut lui échapper.
- Hors dépôt, donc non couvert : secrets des Actions, de SignPath, contenu des PR et des issues.

## Suite possible

Ajouter gitleaks à la CI pour que ce contrôle se rejoue à chaque PR.
