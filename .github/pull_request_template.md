## Ce que change cette PR

<!-- Résumé en une ou deux phrases. -->

Fixes #

Ticket : <!-- ARB-n pour une PR du mainteneur, sinon laisser vide -->

## Comment tester

1.
2.

## Vérifications

- [ ] `npm run typecheck`, `npm run lint`, `npm run format:check` et `npm run test:unit` passent
- [ ] `npm run build` passe, et `npm run test:smoke` si le processus principal ou l'IPC change
- [ ] Testé sous Windows avec `npm run dev` (ou `npm run dev:web` pour l'interface seule)
- [ ] Aucune règle de sécurité Electron affaiblie (contextIsolation, sandbox, IPC validé)
- [ ] Captures d'écran jointes si l'interface change
