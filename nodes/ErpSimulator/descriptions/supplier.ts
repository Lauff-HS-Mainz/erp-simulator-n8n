import type { INodeProperties } from 'n8n-workflow';
import { locator, returnAllAndLimit, show } from './common';

const R = 'supplier';

const supplierFields: INodeProperties[] = [
	{
		displayName: 'Lieferzeit (Tage)',
		name: 'leadTimeDays',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 0 },
		default: 3,
	},
	{ displayName: 'Ort', name: 'city', type: 'string', default: '' },
	{ displayName: 'Telefon', name: 'phone', type: 'string', default: '' },
];

export const supplierOperations: INodeProperties[] = [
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
				action: 'Lieferanten abrufen',
				description: 'Einen Lieferanten mit seinen Produkten abrufen',
			},
			{ name: 'Ändern', value: 'update', action: 'Lieferanten ändern' },
			{ name: 'Anlegen', value: 'create', action: 'Lieferanten anlegen' },
			{ name: 'Auflisten', value: 'getAll', action: 'Lieferanten auflisten' },
			{ name: 'Löschen', value: 'delete', action: 'Lieferanten löschen' },
		],
		default: 'getAll',
	},
];

export const supplierFieldsDescription: INodeProperties[] = [
	locator({
		name: 'supplierId',
		displayName: 'Lieferant',
		searchListMethod: 'searchSuppliers',
		resource: R,
		operations: ['get', 'update', 'delete'],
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
		options: supplierFields,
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
			...supplierFields,
		],
	},
	...returnAllAndLimit(R, ['getAll']),
];
