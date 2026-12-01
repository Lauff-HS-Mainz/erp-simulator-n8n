# Änderungen

## Unveröffentlicht

- E-Mail: neue Operation „Senden“ (`POST /api/mail/send`): neue Mail an einen Kunden, einen Lieferanten oder eine Adresse aus den Stammdaten; der Simulator legt sie im Ordner SENT ab.

## 0.1.0

- Erste Version: Node „ERP-Simulator“ (Kunden, Lieferanten, Produkte und Lager, Aufträge, Rechnungen, Bestellungen, E-Mail und Ordner, Ereignisse, Simulation, Berichte), Node „ERP-Simulator Trigger“ (registriert den Webhook selbst und prüft die Signatur) und Zugangsdaten „ERP-Simulator API“.
- Veröffentlichung auf npm per GitHub Actions beim Push eines Versions-Tags.
