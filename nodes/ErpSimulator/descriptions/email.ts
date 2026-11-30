import type { INodeProperties } from 'n8n-workflow';
import { mailBodyFields, returnAllAndLimit, show } from './common';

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
		displayOptions: show(R, ['simulateIncoming']),
	},
	...mailBodyFields(R, ['simulateIncoming', 'reply']),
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
					{ name: 'Gesendete Antworten', value: 'OUTBOUND' },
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
