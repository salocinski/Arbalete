---
name: reference-arbalete
description: "Référence détaillée d'Arbalète : inventaire module par module d'arbalete-browser/src (rôle, canaux IPC, tables SQLite, tests) et contrat de régression C1–C117 avec les procédures Playwright. À charger avant de modifier un module, d'ajouter un canal IPC ou une table, ou de toucher aux tests."
---

# Référence Arbalète

Cette skill contient le détail déplacé de `CLAUDE.md` pour l'alléger (ARB-171). `CLAUDE.md` garde
l'essentiel : identité, sources de vérité, commandes, règles d'architecture, conventions et barrière avant PR.

## Fichiers

| Fichier | Contenu | Quand le lire |
|---|---|---|
| `modules.md` | Inventaire de `arbalete-browser/src` : chaque fichier avec son rôle, ses canaux IPC, ses tables, ses tests | Avant de modifier un module, d'ajouter un canal ou une migration |
| `contrat-regression.md` | Contrat C1 à C117 (ce que chaque test garantit), barrière locale, profils de test, aperçu web | Avant d'écrire ou d'adapter un test, pour savoir ce qui est déjà couvert et ce qui reste manuel |
| `workflow.md` | Cycle gstack détaillé, CI et reprise `/ship`, règles d'audit, installation de gstack, routage des skills | Avant un `/ship`, une revue de sécurité ou en cas de doute sur la CI |

## Règles d'usage

- Lire le fichier utile, pas les trois : `modules.md` pour le code, `contrat-regression.md` pour les tests,
  `workflow.md` pour un `/ship`, la CI ou un audit.
- La source de vérité du backlog reste `kanban.html` ; cette skill ne le remplace pas.
- Après une carte qui ajoute un module, un canal, une table ou un test, mettre à jour le fichier concerné
  dans la même PR (l'inventaire doit rester vrai).
