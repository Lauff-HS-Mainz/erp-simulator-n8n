import type { INodeProperties } from 'n8n-workflow';
import { locator, returnAllAndLimit, show } from './common';

const R = 'invoice';

export const invoiceOperations: INodeProperties[] = [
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
				action: 'Rechnung abrufen',
				description: 'Rechnung mit Positionen und Kunde abrufen',
			},
			{ name: 'Auflisten', value: 'getAll', action: 'Rechnungen auflisten' },
			{
				name: 'Mahnen',
				value: 'dun',
				action: 'Rechnung mahnen',
				description: 'Mahnstufe erhöhen (nur bei Status OVERDUE)',
			},
			{
				name: 'Zahlung Buchen',
				value: 'pay',
				action: 'Zahlung zur Rechnung buchen',
				description: 'Zahlungseingang buchen; der Auftrag wird damit abgeschlossen',
			},
		],
		default: 'getAll',
	},
];

export const invoiceFieldsDescription: INodeProperties[] = [
	locator({
		name: 'invoiceId',
		displayName: 'Rechnung',
		searchListMethod: 'searchInvoices',
		resource: R,
		operations: ['get', 'pay', 'dun'],
	}),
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
				description: 'Nur Rechnungen bis zu diesem Zeitpunkt',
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
					{ name: 'OPEN (Offen)', value: 'OPEN' },
					{ name: 'OVERDUE (Überfällig)', value: 'OVERDUE' },
					{ name: 'PAID (Bezahlt)', value: 'PAID' },
				],
				default: [],
			},
			{
				displayName: 'Von',
				name: 'from',
				type: 'dateTime',
				default: '',
				description: 'Nur Rechnungen ab diesem Zeitpunkt',
			},
		],
	},
];
