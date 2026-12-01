import type { INodeProperties } from 'n8n-workflow';
import { locator, mailBodyFields, returnAllAndLimit, show } from './common';

const R = 'email';

export const emailOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{
				name: 'Abrufen',
				value: 'get',
				action: 'Mail abrufen',
				description: 'Mail mit Verlauf abrufen (beantwortete Mail und Antworten)',
			},
			{ name: 'Als Gelesen Markieren', value: 'markAsRead', action: 'Mail als gelesen markieren' },
			{
				name: 'Als Ungelesen Markieren',
				value: 'markAsUnread',
				action: 'Mail als ungelesen markieren',
			},
			{
				name: 'Antworten',
				value: 'reply',
				action: 'Auf eine Mail antworten',
				description: 'Antwort an den Absender senden',
			},
			{ name: 'Auflisten', value: 'getAll', action: 'Mails auflisten' },
			{
				name: 'Eingang Simulieren',
				value: 'simulateIncoming',
				action: 'Eingang einer Mail simulieren',
				description: 'Mail eines Kunden oder Lieferanten im Postfach eingehen lassen',
			},
			{
				name: 'Löschen',
				value: 'delete',
				action: 'Mail löschen',
				description: 'Mail mit dem ganzen Verlauf löschen',
			},
			{
				name: 'Senden',
				value: 'send',
				action: 'Neue Mail senden',
				description:
					'Neue Mail an einen Kunden oder Lieferanten senden; sie wird im Ordner SENT abgelegt',
			},
			{
				name: 'Verschieben',
				value: 'move',
				action: 'Mail verschieben',
				description: 'Mail in einen anderen Ordner verschieben',
			},
		],
		default: 'getAll',
	},
];

export const emailFieldsDescription: INodeProperties[] = [
	{
		displayName: 'Mail-ID',
		name: 'emailId',
		type: 'number',
		typeOptions: { numberPrecision: 0 },
		required: true,
		default: 0,
		displayOptions: show(R, ['get', 'markAsRead', 'markAsUnread', 'reply', 'delete', 'move']),
		description:
			'Meist per Ausdruck aus einem vorherigen Node, z. B. aus dem Ereignis email.received',
	},
	{
		displayName: 'Zielordner',
		name: 'folder',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getMailFolders' },
		default: 'ARCHIVE',
		required: true,
		displayOptions: show(R, ['move']),
		description: 'Ordner aus der Liste oder per Ausdruck dessen Name bzw. ID',
	},

	// Senden
	{
		displayName: 'Empfänger',
		name: 'recipientType',
		type: 'options',
		displayOptions: show(R, ['send']),
		options: [
			{ name: 'Kunde', value: 'customer' },
			{ name: 'Lieferant', value: 'supplier' },
			{
				name: 'E-Mail-Adresse',
				value: 'address',
				description: 'Adresse eines Kunden oder Lieferanten dieses Unternehmens',
			},
		],
		default: 'customer',
	},
	{
		...locator({
			name: 'recipientCustomer',
			displayName: 'Kunde',
			searchListMethod: 'searchCustomers',
			resource: R,
			operations: ['send'],
		}),
		displayOptions: { show: { resource: [R], operation: ['send'], recipientType: ['customer'] } },
	},
	{
		...locator({
			name: 'recipientSupplier',
			displayName: 'Lieferant',
			searchListMethod: 'searchSuppliers',
			resource: R,
			operations: ['send'],
		}),
		displayOptions: { show: { resource: [R], operation: ['send'], recipientType: ['supplier'] } },
	},
	{
		displayName: 'Empfänger (E-Mail)',
		name: 'to',
		type: 'string',
		placeholder: 'name@email.com',
		required: true,
		default: '',
		displayOptions: { show: { resource: [R], operation: ['send'], recipientType: ['address'] } },
		description: 'Muss die Adresse eines Kunden oder Lieferanten dieses Unternehmens sein',
	},

	// Eingang simulieren
	{
		displayName: 'Absender (E-Mail)',
		name: 'from',
		type: 'string',
		placeholder: 'name@email.com',
		required: true,
		default: '',
		displayOptions: show(R, ['simulateIncoming']),
		description: 'Muss die Adresse eines Kunden oder Lieferanten dieses Unternehmens sein',
	},
	{
		displayName: 'Betreff',
		name: 'subject',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(R, ['simulateIncoming', 'send']),
	},
	...mailBodyFields(R, ['simulateIncoming', 'reply', 'send']),
	{
		displayName: 'Name Des Empfängers',
		name: 'toName',
		type: 'string',
		default: '',
		displayOptions: show(R, ['send']),
		description: 'Ohne Angabe der Name des Kunden bzw. Lieferanten',
	},
	{
		displayName: 'Weitere Felder',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Feld hinzufügen',
		default: {},
		displayOptions: show(R, ['simulateIncoming']),
		options: [
			{
				displayName: 'Name Des Absenders',
				name: 'fromName',
				type: 'string',
				default: '',
				description: 'Ohne Angabe der Name des Kunden bzw. Lieferanten',
			},
			{
				displayName: 'Ordner',
				name: 'folder',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getMailFolders' },
				default: 'INBOX',
				description: 'Ohne Angabe die INBOX; per Ausdruck auch Name oder ID des Ordners',
			},
		],
	},
	{
		displayName: 'Betreff',
		name: 'replySubject',
		type: 'string',
		default: '',
		displayOptions: show(R, ['reply']),
		description: 'Ohne Angabe „Re: …“ mit dem Betreff der Mail',
	},

	// Auflisten
	...returnAllAndLimit(R, ['getAll']),
	{
		displayName: 'Filter',
		name: 'filters',
		type: 'collection',
		placeholder: 'Filter hinzufügen',
		default: {},
		displayOptions: show(R, ['getAll']),
		options: [
			{
				displayName: 'Gelesen',
				name: 'read',
				type: 'options',
				options: [
					{ name: 'Nur Gelesene', value: 'read' },
					{ name: 'Nur Ungelesene', value: 'unread' },
				],
				default: 'unread',
			},
			{
				displayName: 'Kunden-ID',
				name: 'customerId',
				type: 'number',
				typeOptions: { numberPrecision: 0 },
				default: 0,
			},
			{
				displayName: 'Lieferanten-ID',
				name: 'supplierId',
				type: 'number',
				typeOptions: { numberPrecision: 0 },
				default: 0,
			},
			{
				displayName: 'Ordner',
				name: 'folder',
				type: 'options',
				typeOptions: { loadOptionsMethod: 'getMailFolders' },
				default: 'INBOX',
				description: 'Aus der Liste wählen oder per Ausdruck die ID angeben',
			},
			{
				displayName: 'Richtung',
				name: 'direction',
				type: 'options',
				options: [
					{ name: 'Eingegangen', value: 'INBOUND' },
					{ name: 'Gesendet (Antworten Und Ordner SENT)', value: 'OUTBOUND' },
				],
				default: 'INBOUND',
			},
			{
				displayName: 'Suche',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Suche in Betreff, Absender, Empfänger und Text',
			},
		],
	},
];
