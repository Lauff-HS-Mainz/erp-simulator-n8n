import type { INodeProperties } from 'n8n-workflow';
import { show } from './common';

const R = 'simulation';

export const simulationOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{
				name: 'Schritt Ausführen',
				value: 'tick',
				action: 'Simulationsschritt ausführen',
				description:
					'Etwa ein Arbeitstag: neue Aufträge und Kunden, Zahlungen, Lieferungen, überfällige Rechnungen',
			},
			{ name: 'Status Abrufen', value: 'getStatus', action: 'Status der Simulation abrufen' },
			{
				name: 'Zeitsprung',
				value: 'advanceTime',
				action: 'Zeit vorspulen',
				description: 'Zeit um einige Tage vorspulen, z. B. damit Rechnungen überfällig werden',
			},
		],
		default: 'tick',
	},
];

export const simulationFieldsDescription: INodeProperties[] = [
	{
		displayName: 'Tage',
		name: 'days',
		type: 'number',
		typeOptions: { minValue: 1, maxValue: 365, numberPrecision: 0 },
		required: true,
		default: 7,
		displayOptions: show(R, ['advanceTime']),
	},
	{
		displayName: 'Optionen',
		name: 'options',
		type: 'collection',
		placeholder: 'Option hinzufügen',
		default: {},
		displayOptions: show(R, ['tick']),
		options: [
			{
				displayName: 'Bestellungen Der Lieferanten Liefern',
				name: 'deliverPurchaseOrders',
				type: 'boolean',
				default: true,
				description: 'Ob fällige Bestellungen geliefert werden; der Simulator bucht dabei den Wareneingang',
			},
			{
				displayName: 'Neue Bestellungen',
				name: 'orders',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 20, numberPrecision: 0 },
				default: 2,
				description:
					'Anzahl neuer Bestellungen (Aufträge oder Bestell-Mails); ohne Angabe nach den Eckdaten des Unternehmens',
			},
			{
				displayName: 'Wahrscheinlichkeit Neuer Kunde',
				name: 'newCustomerProbability',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 1, numberPrecision: 2 },
				default: 0.1,
			},
			{
				displayName: 'Zahlungswahrscheinlichkeit',
				name: 'paymentProbability',
				type: 'number',
				typeOptions: { minValue: 0, maxValue: 1, numberPrecision: 2 },
				default: 0.3,
				description: 'Wahrscheinlichkeit, mit der Kunden offene Rechnungen bezahlen',
			},
		],
	},
];
