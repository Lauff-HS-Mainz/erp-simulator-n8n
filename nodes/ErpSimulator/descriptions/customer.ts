import type { INodeProperties } from 'n8n-workflow';
import { locator, returnAllAndLimit, show } from './common';

const R = 'customer';

const customerFields: INodeProperties[] = [
	{
		displayName: 'Art',
		name: 'type',
		type: 'options',
		options: [
			{ name: 'Firmenkunde (B2B)', value: 'B2B' },
			{ name: 'Privatkunde (B2C)', value: 'B2C' },
		],
		default: 'B2B',
		description: 'Privatkunden bestellen in der Simulation per E-Mail statt direkt als Auftrag',
	},
	{
		displayName: 'Gesperrt',
		name: 'blocked',
		type: 'boolean',
		default: false,
		description: 'Ob der Kunde gesperrt ist (Aufträge werden dann abgelehnt)',
	},
	{
		displayName: 'Kreditlimit',
		name: 'creditLimit',
		type: 'number',
		typeOptions: { minValue: 0 },
		default: 10000,
	},
	{ displayName: 'Land', name: 'country', type: 'string', default: '', placeholder: 'DE' },
	{ displayName: 'Ort', name: 'city', type: 'string', default: '' },
	{ displayName: 'PLZ', name: 'zip', type: 'string', default: '' },
	{ displayName: 'Straße', name: 'street', type: 'string', default: '' },
	{ displayName: 'Telefon', name: 'phone', type: 'string', default: '' },
];

export const customerOperations: INodeProperties[] = [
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
				action: 'Kunden abrufen',
				description: 'Einen Kunden mit offenen Posten und verfügbarem Kredit abrufen',
			},
			{ name: 'Ändern', value: 'update', action: 'Kunden ändern' },
			{ name: 'Anlegen', value: 'create', action: 'Kunden anlegen' },
			{ name: 'Auflisten', value: 'getAll', action: 'Kunden auflisten' },
			{
				name: 'Aufträge Abrufen',
				value: 'getOrders',
				action: 'Aufträge eines Kunden abrufen',
				description: 'Alle Aufträge des Kunden',
			},
			{ name: 'Löschen', value: 'delete', action: 'Kunden löschen' },
			{
				name: 'Rechnungen Abrufen',
				value: 'getInvoices',
				action: 'Rechnungen eines Kunden abrufen',
				description: 'Alle Rechnungen des Kunden',
			},
		],
		default: 'getAll',
	},
];

export const customerFieldsDescription: INodeProperties[] = [
	locator({
		name: 'customerId',
		displayName: 'Kunde',
		searchListMethod: 'searchCustomers',
		resource: R,
		operations: ['get', 'update', 'delete', 'getOrders', 'getInvoices'],
	}),
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		displayOptions: show(R, ['create']),
	},
	{
		displayName: 'E-Mail',
		name: 'email',
		type: 'string',
		placeholder: 'name@email.com',
		required: true,
		default: '',
		displayOptions: show(R, ['create']),
	},
	{
		displayName: 'Weitere Felder',
		name: 'additionalFields',
		type: 'collection',
		placeholder: 'Feld hinzufügen',
		default: {},
		displayOptions: show(R, ['create']),
		options: customerFields,
	},
	{
		displayName: 'Zu Ändernde Felder',
		name: 'updateFields',
		type: 'collection',
		placeholder: 'Feld hinzufügen',
		default: {},
		displayOptions: show(R, ['update']),
		options: [
			{
				displayName: 'E-Mail',
				name: 'email',
				type: 'string',
				placeholder: 'name@email.com',
				default: '',
			},
			{ displayName: 'Name', name: 'name', type: 'string', default: '' },
			...customerFields,
		],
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
				displayName: 'Art',
				name: 'type',
				type: 'options',
				options: [
					{ name: 'Firmenkunden (B2B)', value: 'B2B' },
					{ name: 'Privatkunden (B2C)', value: 'B2C' },
				],
				default: 'B2B',
			},
			{
				displayName: 'Gesperrt',
				name: 'blocked',
				type: 'boolean',
				default: false,
				description: 'Ob nur gesperrte (an) oder nur nicht gesperrte Kunden (aus) geliefert werden',
			},
			{ displayName: 'Ort', name: 'city', type: 'string', default: '' },
			{
				displayName: 'Suche',
				name: 'q',
				type: 'string',
				default: '',
				description: 'Suche in Name, E-Mail und Kundennummer',
			},
		],
	},
];
