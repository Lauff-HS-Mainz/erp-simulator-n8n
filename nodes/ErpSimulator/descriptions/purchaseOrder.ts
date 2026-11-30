import type { INodeProperties } from 'n8n-workflow';
import { itemFields, locator, returnAllAndLimit, show } from './common';

const R = 'purchaseOrder';

export const purchaseOrderOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{ name: 'Abrufen', value: 'get', action: 'Bestellung abrufen' },
			{
				name: 'Anlegen',
				value: 'create',
				action: 'Bestellung anlegen',
				description: 'Ware beim Lieferanten bestellen',
			},
			{ name: 'Auflisten', value: 'getAll', action: 'Bestellungen auflisten' },
			{ name: 'Stornieren', value: 'cancel', action: 'Bestellung stornieren' },
			{
				name: 'Wareneingang Buchen',
				value: 'receive',
				action: 'Wareneingang buchen',
				description: 'Ware ist eingetroffen: Bestand erhöhen (Status ORDERED → RECEIVED)',
			},
		],
		default: 'getAll',
	},
];

export const purchaseOrderFieldsDescription: INodeProperties[] = [
	locator({
		name: 'purchaseOrderId',
		displayName: 'Bestellung',
		searchListMethod: 'searchPurchaseOrders',
		resource: R,
		operations: ['get', 'receive', 'cancel'],
	}),
	locator({
		name: 'supplierId',
		displayName: 'Lieferant',
		searchListMethod: 'searchSuppliers',
		resource: R,
		operations: ['create'],
	}),
	...itemFields(R, ['create'], true),
	{
		displayName: 'Bemerkung',
		name: 'note',
		type: 'string',
		default: '',
		displayOptions: show(R, ['create']),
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
				displayName: 'Lieferanten-ID',
				name: 'supplierId',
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
					{ name: 'ORDERED (Bestellt)', value: 'ORDERED' },
					{ name: 'RECEIVED (Eingegangen)', value: 'RECEIVED' },
				],
				default: [],
			},
		],
	},
];
