# n8n-nodes-erp-simulator – Hinweise für Claude

n8n-Community-Nodes für den ERP-Simulator von Prof. Dr. Markus Lauff (HS Mainz, Repository `Lauff-HS-Mainz/erp-simulator`, produktiv unter https://app.erp-simulator.de). Studierende automatisieren damit in einer selbst betriebenen n8n-Instanz Geschäftsprozesse.

Allgemeine Regeln für n8n-Nodes (aus der Vorlage von `@n8n/node-cli`): @AGENTS.md

## Sprache

Alles Sichtbare ist **Deutsch**: Beschriftungen und Beschreibungen der Nodes, Fehlermeldungen, Code-Kommentare, README und Commit-Messages. Bezeichner im Code und Parameternamen (`name`) bleiben Englisch und camelCase. Die Linter-Regeln zum englischen Wortlaut sind in `eslint.config.mjs` deshalb abgeschaltet (und `"strict": false` in `package.json`); alle übrigen Regeln gelten.

## Aufbau

| Pfad | Inhalt |
|---|---|
| `credentials/ErpSimulatorApi.credentials.ts` | API-Key (Header `X-API-Key`) und Adresse des Simulators, Test mit `GET /api/tenant` |
| `nodes/shared/transport.ts` | `erpRequest()` (Anfrage mit Zugangsdaten, Fehler der API als `NodeApiError` mit deutscher Meldung), Seitenabruf `erpRequestList()` (limit/offset, max. 500 je Seite) und `erpRequestEvents()` (über `since`) |
| `nodes/shared/eventTypes.ts` | Ereignistypen mit deutscher Beschriftung, gleich mit `EVENT_TYPES` in `src/events.ts` des Simulators |
| `nodes/ErpSimulator/ErpSimulator.node.ts` | programmatischer Node: Beschreibung und `execute()` |
| `nodes/ErpSimulator/descriptions/*.ts` | Parameter je Ressource; gemeinsame Bausteine (Resource Locator, Alle/Anzahl, Positionen, Mailtext) in `common.ts` |
| `nodes/ErpSimulator/actions.ts` | Ausführung je Ressource und Operation (`actions[resource][operation]`) |
| `nodes/ErpSimulator/methods.ts` | Auswahllisten (`listSearch`, `loadOptions`) |
| `nodes/ErpSimulatorTrigger/ErpSimulatorTrigger.node.ts` | Webhook-Trigger: legt den Webhook im Simulator an bzw. löscht ihn (`webhookMethods`), prüft `X-ERP-Signature` |

Der Node ist programmatisch und nicht deklarativ, weil einige Operationen mehr als eine Abbildung von Parametern auf eine Anfrage brauchen: Kunde per ID oder Kundennummer, Positionen als Felder oder JSON, Seitenabruf und deutsche Fehlermeldungen.

## Regeln

- **API des Simulators ändert sich:** neue oder geänderte Endpunkte in `descriptions/` und `actions.ts` nachziehen, neue Ereignistypen in `nodes/shared/eventTypes.ts`. Maßgeblich sind `src/openapi.ts` und `src/routes/*.ts` im Repository des Simulators.
- **Keine Laufzeit-Abhängigkeiten** (`dependencies` bleibt leer); erlaubt sind `n8n-workflow` (peer) und Node-Bordmittel wie `crypto`. Nur APIs aus `n8n-workflow` verwenden, die es auch in älteren n8n-Versionen gibt; die Instanz bringt ihre eigene Version mit.
- **Geheimnisse** nur in den Zugangsdaten (`password: true`), nie loggen; das Webhook-Geheimnis liegt in den statischen Daten des Workflows.
- Neue Abhängigkeiten erst nach Bestätigung durch Prof. Lauff.
- Vor jedem Commit `npm run typecheck`, `npm run lint` und `npm run build`; bei Versionswechsel `CHANGELOG.md` nachziehen.
- **Veröffentlichen:** Ein gepushter Tag wie `0.2.0` startet `.github/workflows/publish.yml` (npm mit Provenance, Secret `NPM_TOKEN`). Der Tag muss der Version in `package.json` entsprechen. Tags nur auf Wunsch von Prof. Lauff setzen.

## Testen

Für einen Test gegen einen lokalen Simulator: im Repository `erp-simulator` `bash scripts/dev-db.sh` und `npx tsx src/server.ts` (Port 3000, API-Key des Demo-Mandanten in `/var/tmp/erp-pg/demo-api-key`), dann hier `npm run dev` und in n8n Zugangsdaten mit Adresse `http://localhost:3000` anlegen. Webhooks auf `localhost` lehnt der Simulator ab; für den Trigger einen Hostnamen ohne `localhost`/`.local` verwenden (z. B. Eintrag in `/etc/hosts`) und `WEBHOOK_URL` in n8n entsprechend setzen.
