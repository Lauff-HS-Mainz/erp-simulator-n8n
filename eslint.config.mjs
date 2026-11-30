import { config } from '@n8n/node-cli/eslint';

/**
 * Die Nodes sind wie der ERP-Simulator auf Deutsch beschriftet. Die folgenden Regeln prüfen
 * nur den englischen Wortlaut der n8n-Konventionen (Title Case, „Whether …“, „Get Many“,
 * „… Name or ID“, Punkt am Ende) und sind deshalb abgeschaltet. Alle Regeln zu Aufbau,
 * Sicherheit und Abhängigkeiten bleiben aktiv. Deshalb steht in package.json "strict": false
 * (der strikte Modus erlaubt keine Änderungen an dieser Datei; nur für n8n Cloud nötig).
 */
export default [
	...config,
	{
		rules: {
			'n8n-nodes-base/node-param-display-name-miscased': 'off',
			'n8n-nodes-base/node-param-operation-option-action-miscased': 'off',
			'n8n-nodes-base/node-param-option-name-wrong-for-get-many': 'off',
			'n8n-nodes-base/node-param-description-boolean-without-whether': 'off',
			'n8n-nodes-base/node-param-display-name-wrong-for-update-fields': 'off',
			'n8n-nodes-base/node-param-display-name-wrong-for-dynamic-options': 'off',
			'n8n-nodes-base/node-param-description-wrong-for-dynamic-options': 'off',
			'n8n-nodes-base/node-param-description-missing-final-period': 'off',
			'n8n-nodes-base/node-param-description-wrong-for-return-all': 'off',
			'n8n-nodes-base/node-param-description-wrong-for-limit': 'off',
			'n8n-nodes-base/node-param-resource-with-plural-option': 'off',
			'@n8n/community-nodes/operation-standard-action': 'off',
			// Autor ohne E-Mail-Adresse (nur für die Veröffentlichung in n8n Cloud verlangt)
			'@n8n/community-nodes/valid-author': 'off',
		},
	},
];
