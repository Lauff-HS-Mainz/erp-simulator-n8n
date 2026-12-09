import { createHmac, randomBytes, timingSafeEqual } from 'crypto';
import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type JsonObject,
	type IHookFunctions,
	type INodeType,
	type INodeTypeDescription,
	type IWebhookFunctions,
	type IWebhookResponseData,
} from 'n8n-workflow';
import { EVENT_TYPE_OPTIONS } from '../shared/eventTypes';
import { erpRequest } from '../shared/transport';
import { isPublicWebhookUrl, notPublicWebhookMessage } from '../shared/webhookUrl';

/** Bereiche für Platzhalter wie "order.*" */
const AREAS = [
	{ value: 'customer.*', name: 'Alle Kunden-Ereignisse (customer.*)' },
	{ value: 'email.*', name: 'Alle Mail-Ereignisse (email.*)' },
	{ value: 'invoice.*', name: 'Alle Rechnungs-Ereignisse (invoice.*)' },
	{ value: 'order.*', name: 'Alle Auftrags-Ereignisse (order.*)' },
	{ value: 'product.*', name: 'Alle Produkt-Ereignisse (product.*)' },
	{ value: 'purchase_order.*', name: 'Alle Bestell-Ereignisse (purchase_order.*)' },
	{ value: 'stock.*', name: 'Alle Lager-Ereignisse (stock.*)' },
];

interface WebhookState {
	webhookId?: number;
	secret?: string;
}

function sameEvents(a: unknown, b: string[]): boolean {
	if (!Array.isArray(a) || a.length !== b.length) return false;
	const sorted = [...b].sort();
	return [...(a as string[])].sort().every((v, i) => v === sorted[i]);
}

/** Prüft die Signatur X-ERP-Signature (HMAC-SHA256 über den unveränderten Body). */
function validSignature(rawBody: Buffer | undefined, header: unknown, secret: string): boolean {
	if (!rawBody || typeof header !== 'string' || !header.startsWith('sha256=')) return false;
	const expected = Buffer.from(createHmac('sha256', secret).update(rawBody).digest('hex'));
	const received = Buffer.from(header.slice('sha256='.length));
	return expected.length === received.length && timingSafeEqual(expected, received);
}

export class ErpSimulatorTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ERP-Simulator Trigger',
		name: 'erpSimulatorTrigger',
		icon: {
			light: 'file:../../icons/erp-simulator.svg',
			dark: 'file:../../icons/erp-simulator.dark.svg',
		},
		group: ['trigger'],
		version: 1,
		subtitle: '={{$parameter["events"].join(", ")}}',
		description:
			'Startet den Workflow bei Ereignissen im ERP-Simulator (z. B. neuer Auftrag, Mail eingegangen)',
		defaults: {
			name: 'ERP-Simulator Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'erpSimulatorApi',
				required: true,
			},
		],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName:
					'Beim Aktivieren registriert der Node im ERP-Simulator einen Webhook auf diesen Workflow und löscht ihn beim Deaktivieren wieder. Je Unternehmen sind höchstens 10 Webhooks möglich; n8n muss aus dem Internet erreichbar sein.',
				name: 'notice',
				type: 'notice',
				default: '',
			},
			{
				displayName: 'Ereignisse',
				name: 'events',
				type: 'multiOptions',
				required: true,
				options: [{ name: 'Alle Ereignisse (*)', value: '*' }, ...AREAS, ...EVENT_TYPE_OPTIONS],
				default: ['order.created'],
				description: 'Bei welchen Ereignissen der Workflow startet',
			},
		],
	};

	webhookMethods = {
		default: {
			async checkExists(this: IHookFunctions): Promise<boolean> {
				const state = this.getWorkflowStaticData('node') as WebhookState;
				if (!state.webhookId || !state.secret) return false;
				let hook: IDataObject;
				try {
					hook = (await erpRequest.call(
						this,
						'GET',
						`/api/webhooks/${state.webhookId}`,
					)) as IDataObject;
				} catch (error) {
					if (String((error as { httpCode?: string }).httpCode) === '404') {
						delete state.webhookId;
						delete state.secret;
						return false;
					}
					throw new NodeApiError(this.getNode(), error as JsonObject);
				}
				const events = this.getNodeParameter('events') as string[];
				if (
					hook.url === this.getNodeWebhookUrl('default') &&
					hook.active &&
					sameEvents(hook.events, events)
				) {
					return true;
				}
				// Einstellungen geändert: alten Webhook entfernen, damit er neu angelegt wird
				await erpRequest.call(this, 'DELETE', `/api/webhooks/${state.webhookId}`);
				delete state.webhookId;
				delete state.secret;
				return false;
			},

			async create(this: IHookFunctions): Promise<boolean> {
				const state = this.getWorkflowStaticData('node') as WebhookState;
				const events = this.getNodeParameter('events') as string[];
				const secret = randomBytes(32).toString('hex');
				const workflow = this.getWorkflow();
				const url = this.getNodeWebhookUrl('default') ?? '';
				if (!isPublicWebhookUrl(url)) {
					throw new NodeOperationError(this.getNode(), notPublicWebhookMessage(url), {
						description:
							'n8n kennt seine öffentliche Adresse nicht (Variable WEBHOOK_URL). Läuft n8n auf dem eigenen Rechner, ' +
							'kann der Simulator es nicht erreichen; dann statt des Triggers einen Schedule Trigger mit ' +
							'„Ereignis → Auflisten“ verwenden.',
					});
				}
				const hook = (await erpRequest.call(this, 'POST', '/api/webhooks', {
					name: `n8n: ${workflow.name ?? workflow.id ?? 'Workflow'}`.slice(0, 200),
					url,
					events: events.includes('*') ? ['*'] : events,
					secret,
					active: true,
				})) as IDataObject;
				state.webhookId = Number(hook.id);
				state.secret = secret;
				return true;
			},

			async delete(this: IHookFunctions): Promise<boolean> {
				const state = this.getWorkflowStaticData('node') as WebhookState;
				if (state.webhookId) {
					try {
						await erpRequest.call(this, 'DELETE', `/api/webhooks/${state.webhookId}`);
					} catch (error) {
						// schon gelöscht (z. B. beim Zurücksetzen des Unternehmens): nichts zu tun
						if (String((error as { httpCode?: string }).httpCode) !== '404') {
							throw new NodeApiError(this.getNode(), error as JsonObject);
						}
					}
				}
				delete state.webhookId;
				delete state.secret;
				return true;
			},
		},
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const state = this.getWorkflowStaticData('node') as WebhookState;
		const req = this.getRequestObject();
		if (
			!state.secret ||
			!validSignature(req.rawBody, req.headers['x-erp-signature'], state.secret)
		) {
			const res = this.getResponseObject();
			res.status(401).json({ error: 'Ungültige oder fehlende Signatur (X-ERP-Signature)' });
			return { noWebhookResponse: true };
		}
		const body = this.getBodyData();
		return { workflowData: [this.helpers.returnJsonArray(body)] };
	}
}
