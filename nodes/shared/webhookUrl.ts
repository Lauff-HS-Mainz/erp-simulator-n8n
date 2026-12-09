/**
 * Prüft, ob der Simulator eine Webhook-Adresse erreichen kann. Der Simulator lehnt Adressen ab,
 * die nicht aus dem Internet erreichbar sind (gleiche Regeln wie publicUrl in src/routes/integration.ts
 * des Simulators); hier wird das vorher geprüft, damit die Meldung die Ursache nennt.
 */
export function isPublicWebhookUrl(url: string): boolean {
	let host: string;
	try {
		const parsed = new URL(url);
		if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
		host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
	} catch {
		return false;
	}
	if (
		host === 'localhost' ||
		host.endsWith('.localhost') ||
		host.endsWith('.internal') ||
		host.endsWith('.local')
	) {
		return false;
	}
	if (/^(127\.|10\.|0\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(host)) return false;
	// IPv6: Loopback, Unique Local (fc00::/7) und Link-Local (fe80::/10); nur bei Adressen, nicht bei Namen wie fdroid.org
	if (host.includes(':') && (host === '::1' || /^(fc|fd|fe[89ab])/.test(host))) return false;
	return true;
}

/** Meldung, wenn n8n keine öffentliche Webhook-Adresse kennt (meist fehlt WEBHOOK_URL) */
export function notPublicWebhookMessage(url: string): string {
	return (
		`Die Webhook-Adresse ${url} ist aus dem Internet nicht erreichbar, deshalb lehnt der ERP-Simulator sie ab. ` +
		'In der Konfiguration von n8n die Variable WEBHOOK_URL auf die öffentliche Adresse setzen ' +
		'(z. B. WEBHOOK_URL=https://n8n.example.org/) und n8n neu starten.'
	);
}
