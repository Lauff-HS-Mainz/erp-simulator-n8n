# Änderungen

## 0.2.2

- Fehlerausgang: Mit *Settings → On Error → Continue (using error output)* kommen Fehler des Simulators jetzt am Ausgang *Error* an. Bisher liefen sie über *Success* weiter.

## 0.2.1

- Trigger: Kennt n8n seine öffentliche Adresse nicht (Production URL mit `localhost` o. Ä., meist fehlt `WEBHOOK_URL`), nennt die Meldung beim Veröffentlichen jetzt diese Ursache statt „Validierungsfehler“.
- Validierungsfehler des Simulators (HTTP 400) enthalten den Grund jetzt in der Meldung, nicht nur in der Beschreibung.
- Simulationsschritt: Beschreibung der Lieferung berichtigt (der Simulator bucht den Wareneingang selbst).

## 0.2.0

- E-Mail: neue Operation „Senden“ (`POST /api/mail/send`): neue Mail an einen Kunden, einen Lieferanten oder eine Adresse aus den Stammdaten; der Simulator legt sie im Ordner SENT ab.

## 0.1.0

- Erste Version: Node „ERP-Simulator“ (Kunden, Lieferanten, Produkte und Lager, Aufträge, Rechnungen, Bestellungen, E-Mail und Ordner, Ereignisse, Simulation, Berichte), Node „ERP-Simulator Trigger“ (registriert den Webhook selbst und prüft die Signatur) und Zugangsdaten „ERP-Simulator API“.
- Veröffentlichung auf npm per GitHub Actions beim Push eines Versions-Tags.
