# n8n-nodes-erp-simulator

n8n-Nodes für den [ERP-Simulator](https://app.erp-simulator.de) von Prof. Dr. Markus Lauff. Damit lassen sich Geschäftsprozesse im simulierten ERP automatisieren, ohne jede Anfrage von Hand im Node *HTTP Request* zu bauen.

Wie man damit die Order-to-Cash- und Procure-to-Pay-Prozesse des Simulators automatisiert, zeigen Schritt für Schritt die **[Übungen mit den n8n-Nodes](https://app.erp-simulator.de/exercises/n8n-nodes)**.

Das Paket enthält:

| Baustein | Zweck |
|---|---|
| **ERP-Simulator** (Node) | Stammdaten, Belegfluss, Postfach, Ereignisse, Simulation und Berichte über die REST-API |
| **ERP-Simulator Trigger** (Trigger-Node) | startet einen Workflow bei Ereignissen im Simulator (z. B. neuer Auftrag, Mail eingegangen); registriert den Webhook selbst und prüft die Signatur |
| **ERP-Simulator API** (Zugangsdaten) | API-Key des Unternehmens und Adresse des Simulators |

## Installation auf einer selbst betriebenen n8n-Instanz

Voraussetzung: eine aktuelle n8n-Version (getestet mit n8n 2.49) mit erlaubten Community Nodes. Das ist bei selbst betriebenen Instanzen Standard und lässt sich mit `N8N_COMMUNITY_PACKAGES_ENABLED=false` abschalten.

**Über npm (empfohlen):** In n8n unter *Settings → Community Nodes → Install* den Paketnamen `n8n-nodes-erp-simulator` eingeben. Dort lassen sich auch neue Versionen einspielen.

**Ohne npm, aus der gepackten Datei:** Die Datei `n8n-nodes-erp-simulator-<version>.tgz` entsteht mit `npm run build && npm pack` (oder als Artefakt der CI). Sie wird im Ordner `nodes` des n8n-Benutzerverzeichnisses installiert, danach n8n neu starten:

```bash
mkdir -p ~/.n8n/nodes
```

```bash
cd ~/.n8n/nodes && npm install /pfad/zu/n8n-nodes-erp-simulator-0.1.0.tgz
```

In Docker liegt das Benutzerverzeichnis meist unter `/home/node/.n8n` (Volume `n8n_data`); dort genauso vorgehen, zum Beispiel mit `docker cp` und `docker exec`, dann den Container neu starten.

**Für Webhooks** muss n8n aus dem Internet erreichbar sein und seine öffentliche Adresse kennen. Hinter einem Reverse Proxy dazu `WEBHOOK_URL` setzen, z. B. `WEBHOOK_URL=https://n8n.example.org/`. Der Simulator lehnt Webhook-Adressen wie `localhost` oder aus internen Netzen ab.

**Als Werkzeug für KI-Agenten** (`usableAsTool`) lässt sich der Node erst nutzen, wenn `N8N_COMMUNITY_PACKAGES_ALLOW_TOOL_USAGE=true` gesetzt ist.

## Zugangsdaten

Jede Studentin und jeder Student legt in n8n eigene Zugangsdaten vom Typ **ERP-Simulator API** an:

- **API-Key:** steht im ERP-Simulator im Dashboard des eigenen Unternehmens.
- **Adresse des ERP-Simulators:** `https://app.erp-simulator.de` (nur für eine eigene Instanz ändern).

Mit *Test* prüft n8n den Key gegen `GET /api/tenant`. Jeder Key gehört zu genau einem Unternehmen (Mandanten); wer mehrere Unternehmen hat, legt mehrere Zugangsdaten an.

## Node „ERP-Simulator“

| Ressource | Operationen |
|---|---|
| Auftrag | Anlegen, Abrufen, Auflisten (Filter: Status, Kunde, Kanal, Zeitraum), Bestätigen, Versenden (optional mit Rechnung), Rechnung erstellen, Stornieren |
| Rechnung | Abrufen, Auflisten (Filter: Status, Kunde, Zeitraum), Zahlung buchen, Mahnen |
| Bestellung (Einkauf) | Anlegen, Abrufen, Auflisten, Wareneingang buchen, Stornieren |
| Kunde | Anlegen, Abrufen, Auflisten, Ändern, Löschen, Aufträge abrufen, Rechnungen abrufen |
| Lieferant | Anlegen, Abrufen, Auflisten, Ändern, Löschen |
| Produkt | Anlegen, Abrufen (ID oder Artikelnummer), Auflisten (u. a. nur auf Meldebestand), Ändern, Löschen, Lagerbuchung, Lagerbewegungen abrufen |
| E-Mail | Auflisten, Abrufen (mit Verlauf), Eingang simulieren, Antworten, Senden (neue Mail an einen Kunden oder Lieferanten, abgelegt im Ordner SENT), Verschieben, Als gelesen/ungelesen markieren, Löschen |
| E-Mail-Ordner | Auflisten, Anlegen, Löschen |
| Ereignis | Abrufen, Auflisten ab einer Ereignis-ID (Polling) |
| Simulation | Schritt ausführen, Zeitsprung, Status abrufen |
| Bericht | Kennzahlen, Top-Produkte |

Hinweise:

- **Auswahllisten:** Kunden, Lieferanten, Produkte, Aufträge, Rechnungen und Bestellungen lassen sich aus einer Liste wählen (live aus dem eigenen Unternehmen) oder per ID angeben, meist als Ausdruck aus einem vorherigen Node, z. B. `{{ $json.entityId }}` nach dem Trigger.
- **Kunde eines Auftrags:** aus der Liste, per ID oder per Kundennummer (`K-10001`).
- **Positionen** von Aufträgen und Bestellungen einzeln eingeben oder als JSON-Array, z. B. aus einem Code-Node: `[{ "sku": "P-1001", "quantity": 2 }]`.
- **Listen** liefern je Datensatz ein Item. *Alle zurückgeben* holt alle Seiten, sonst gilt *Anzahl*.
- **Fehler** zeigen die Meldung des Simulators, z. B. „Kreditlimit überschritten (HTTP 409)“. Mit *Settings → On Error → Continue* läuft der Workflow weiter und das Item enthält `error`; mit *Continue (using error output)* kommt es an einem eigenen Ausgang *Error* an.

## Node „ERP-Simulator Trigger“

Unter *Ereignisse* wählt man einzelne Ereignistypen (z. B. `order.created`), alle eines Bereichs (`order.*`) oder alle (`*`).

- **Aktivieren** des Workflows (und *Listen for test event* im Editor) legt im Simulator einen Webhook auf die Adresse des Workflows an, mit zufälligem Geheimnis. **Deaktivieren** löscht ihn wieder. Die Webhooks erscheinen im Simulator unter `GET /api/webhooks` mit dem Namen `n8n: <Workflow>`.
- Jede Zustellung wird über den Header `X-ERP-Signature` (HMAC-SHA256) geprüft. Anfragen ohne gültige Signatur beantwortet der Trigger mit 401, und der Workflow startet nicht.
- Ausgabe: das Ereignis `{ id, type, entity, entityId, createdAt, data }`.
- Je Unternehmen erlaubt der Simulator höchstens 10 Webhooks. Ein Test im Editor belegt vorübergehend einen weiteren.
- Fehlt der Webhook im Simulator (gelöscht oder das Unternehmen ohne Webhooks zurückgesetzt), kommen keine Ereignisse mehr an. Ein Neustart von n8n legt ihn nicht neu an, denn n8n prüft beim Start nur die eigene Datenbank. Abhilfe: den Workflow einmal deaktivieren und wieder aktivieren.
- `POST /api/webhooks/{id}/test` im Simulator schickt ein Test-Ereignis vom Typ `webhook.test`. Es startet den Workflow ebenfalls, unabhängig von der Auswahl unter *Ereignisse*.

## Entwicklung

```bash
npm ci
```

```bash
npm run typecheck && npm run lint && npm run build
```

`npm run dev` startet n8n mit dem Paket im Entwicklungsmodus (http://localhost:5678).

Der Aufbau folgt der Vorlage von `@n8n/node-cli` (siehe `AGENTS.md` und `.agents/`). Die Nodes sind wie der Simulator auf Deutsch beschriftet. Deshalb sind in `eslint.config.mjs` die Regeln zum englischen Wortlaut der n8n-Konventionen abgeschaltet und `strict` steht in `package.json` auf `false`. Eine Veröffentlichung als geprüfter Node für n8n Cloud ist damit nicht vorgesehen.

## Neue Version veröffentlichen

Der Workflow `.github/workflows/publish.yml` veröffentlicht das Paket auf npm, sobald ein Versions-Tag gepusht wird, oder von Hand auf GitHub unter *Actions → Veröffentlichen → Run workflow* (Branch `main`, veröffentlicht die Version aus `package.json`). Er meldet sich mit dem Repository-Secret `NPM_TOKEN` an und veröffentlicht mit npm-Provenance.

1. Version in `package.json` (und `package-lock.json`, z. B. mit `npm version 0.2.0 --no-git-tag-version`) und in `CHANGELOG.md` eintragen, committen und nach `main` bringen.
2. Tag setzen und pushen; der Tag muss genau der Version entsprechen:

```bash
git tag 0.2.0
```

```bash
git push origin 0.2.0
```

## Lizenz

[MIT](LICENSE)
