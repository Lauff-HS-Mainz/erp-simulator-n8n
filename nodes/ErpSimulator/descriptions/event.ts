import type { INodeProperties } from 'n8n-workflow';
import { returnAllAndLimit, show } from './common';
import { EVENT_TYPE_OPTIONS } from '../../shared/eventTypes';

const R = 'event';

export const eventOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{ name: 'Abrufen', value: 'get', action: 'Ereignis abrufen' },
			{
				name: 'Auflisten',
				value: 'getAll',
				action: 'Ereignisse auflisten',
				description: 'Ereignisse nach einer bestimmten ID abrufen (Polling)',
			},
		],
		default: 'getAll',
	},
];

export const eventFieldsDescription: INodeProperties[] = [
	{
		displayName: 'Ereignis-ID',
		name: 'eventId',
		type: 'number',
		typeOptions: { numberPrecision: 0 },
		required: true,
		default: 0,
		displayOptions: show(R, ['get']),
	},
	{
		displayName: 'Nach Ereignis-ID',
		name: 'since',
		type: 'number',
		typeOptions: { minValue: 0, numberPrecision: 0 },
		default: 0,
		displayOptions: show(R, ['getAll']),
		description: 'Nur Ereignisse mit größerer ID, z. B. die zuletzt verarbeitete ID',
	},
	{
		displayName: 'Ereignistypen',
		name: 'types',
		type: 'multiOptions',
		options: EVENT_TYPE_OPTIONS,
		default: [],
		displayOptions: show(R, ['getAll']),
		description: 'Ohne Auswahl alle Ereignistypen',
	},
	...returnAllAndLimit(R, ['getAll']),
];
