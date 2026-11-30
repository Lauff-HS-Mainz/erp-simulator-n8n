import type { INodeProperties } from 'n8n-workflow';
import { itemFields, locator, returnAllAndLimit, show } from './common';

const R = 'order';

const CHANNELS = [
	{ name: 'API', value: 'API' },
	{ name: 'E-Mail', value: 'EMAIL' },
	{ name: 'Telefon', value: 'PHONE' },
	{ name: 'Webshop', value: 'WEBSHOP' },
];

export const orderOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{ name: 'Abrufen', value: 'get', action: 'Auftrag abrufen' },
			{ name: 'Anlegen', value: 'create', action: 'Auftrag anlegen' },
			{ name: 'Auflisten', value: 'getAll', action: 'Aufträge auflisten' },
			{
				name: 'Bestätigen',
				value: 'confirm',
				action: 'Auftrag bestätigen',
				description:
					'Prüft Sperre, Kreditlimit und Bestand und bucht den Bestand ab (Status NEW → CONFIRMED)',
			},
			{
				name: 'Rechnung Erstellen',
				value: 'createInvoice',
				action: 'Rechnung zum Auftrag erstellen',
				description: 'Rechnung zum versendeten Auftrag (Status SHIPPED → INVOICED)',
			},
			{
				name: 'Stornieren',
				value: 'cancel',
				action: 'Auftrag stornieren',
				description: 'Storniert den Auftrag und bucht den Bestand zurück',
			},
			{
				name: 'Versenden',
				value: 'ship',
				action: 'Auftrag versenden',
				description: 'Status CONFIRMED → SHIPPED, optional gleich mit Rechnung',
			},
		],
		default: 'getAll',
	},
];

export const orderFieldsDescription: INodeProperties[] = [
	locator({
		name: 'orderId',
		displayName: 'Auftrag',
		searchListMethod: 'searchOrders',
		resource: R,
		operations: ['get', 'confirm', 'ship', 'createInvoice', 'cancel'],
	}),
	locator({
		name: 'customerId',
		displayName: 'Kunde',
		searchListMethod: 'searchCustomers',
		resource: R,
		operations: ['create'],
		extraModes: [
			// eslint-disable-next-line n8n-nodes-base/node-param-default-missing -- Modus eines Resource Locators, kein Parameter
			{
				displayName: 'Kundennummer',
				name: 'number',
				type: 'string',
				placeholder: 'z. B. K-10001',
			},
		],
	}),
	...itemFields(R, ['create'], false),
	{
		displayName: 'Weitere Felder',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Feld hinzufügen',
		default: {},
		displayOptions: show(R, ['create']),
		options: [
			{ displayName: 'Bemerkung', name: 'note', type: 'string', default: '' },
			{
				displayName: 'Kanal',
				name: 'channel',
				type: 'options',
				options: CHANNELS,
				default: 'API',
				description: 'Über welchen Weg der Auftrag eingegangen ist',
			},
		],
	},
	{
		displayName: 'Gleich Rechnung Erstellen',
		name: 'createInvoice',
		type: 'boolean',
		default: false,
		displayOptions: show(R, ['ship']),
		description: 'Ob mit dem Versand auch die Rechnung erstellt wird',
	},
	{
		displayName: 'Grund',
		name: 'reason',
		type: 'string',
		default: '',
		displayOptions: show(R, ['cancel']),
	},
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
				displayName: 'Bis',
				name: 'to',
				type: 'dateTime',
				default: '',
				description: 'Nur Aufträge bis zu diesem Zeitpunkt',
			},
			{
				displayName: 'Kanal',
				name: 'channel',
				type: 'options',
				options: CHANNELS,
				default: 'WEBSHOP',
			},
			{
				displayName: 'Kunden-ID',
				name: 'customerId',
				type: 'number',
				typeOptions: { numberPrecision: 0 },
				default: 0,
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'multiOptions',
				options: [
					{ name: 'CANCELLED (Storniert)', value: 'CANCELLED' },
					{ name: 'COMPLETED (Bezahlt)', value: 'COMPLETED' },
					{ name: 'CONFIRMED (Bestätigt)', value: 'CONFIRMED' },
					{ name: 'INVOICED (Fakturiert)', value: 'INVOICED' },
					{ name: 'NEW (Neu)', value: 'NEW' },
					{ name: 'SHIPPED (Versendet)', value: 'SHIPPED' },
				],
				default: [],
			},
			{
				displayName: 'Von',
				name: 'from',
				type: 'dateTime',
				default: '',
				description: 'Nur Aufträge ab diesem Zeitpunkt',
			},
		],
	},
];
