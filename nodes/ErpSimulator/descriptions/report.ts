import type { INodeProperties } from 'n8n-workflow';
import { show } from './common';

const R = 'report';

export const reportOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{
				name: 'Kennzahlen Abrufen',
				value: 'getSummary',
				action: 'Kennzahlen abrufen',
				description:
					'Umsatz, offene Posten, Aufträge und Rechnungen nach Status, Produkte auf Meldebestand',
			},
			{
				name: 'Top-Produkte Abrufen',
				value: 'getTopProducts',
				action: 'Umsatzstärkste Produkte abrufen',
			},
		],
		default: 'getSummary',
	},
];

export const reportFieldsDescription: INodeProperties[] = [
	{
		displayName: 'Anzahl',
		name: 'count',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 50, numberPrecision: 0 },
		default: 5,
		displayOptions: show(R, ['getTopProducts']),
	},
];
