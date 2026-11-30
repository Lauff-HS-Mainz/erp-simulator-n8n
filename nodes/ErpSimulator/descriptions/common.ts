import type { INodeProperties, INodePropertyMode } from 'n8n-workflow';

/** displayOptions für eine Ressource und optional bestimmte Operationen */
export function show(resource: string, operation?: string[]): INodeProperties['displayOptions'] {
	return { show: operation ? { resource: [resource], operation } : { resource: [resource] } };
}

/** Auswahl eines Datensatzes: aus einer durchsuchbaren Liste oder per ID (auch aus einem Ausdruck). */
export function locator(options: {
	name: string;
	displayName: string;
	searchListMethod: string;
	resource: string;
	operations: string[];
	description?: string;
	idDisplayName?: string;
	idPlaceholder?: string;
	extraModes?: INodePropertyMode[];
	required?: boolean;
}): INodeProperties {
	return {
		displayName: options.displayName,
		name: options.name,
		type: 'resourceLocator',
		default: { mode: 'list', value: '' },
		required: options.required ?? true,
		description: options.description,
		displayOptions: show(options.resource, options.operations),
		modes: [
			{
				displayName: 'Aus Liste',
				name: 'list',
				type: 'list',
				placeholder: 'Auswählen …',
				typeOptions: {
					searchListMethod: options.searchListMethod,
					searchable: true,
				},
			},
			{
				displayName: options.idDisplayName ?? 'ID',
				name: 'id',
				type: 'string',
				placeholder: options.idPlaceholder ?? 'z. B. 12',
			},
			...(options.extraModes ?? []),
		],
	};
}

/** „Alle zurückgeben“ und „Anzahl“ für Listen */
export function returnAllAndLimit(resource: string, operations: string[]): INodeProperties[] {
	return [
		{
			displayName: 'Alle Zurückgeben',
			name: 'returnAll',
			type: 'boolean',
			displayOptions: show(resource, operations),
			default: false,
			description: 'Ob alle Ergebnisse oder nur bis zur angegebenen Anzahl zurückgegeben werden',
		},
		{
			displayName: 'Anzahl',
			name: 'limit',
			type: 'number',
			displayOptions: {
				show: { resource: [resource], operation: operations, returnAll: [false] },
			},
			typeOptions: { minValue: 1 },
			default: 50,
			description: 'Höchstzahl der Ergebnisse',
		},
	];
}

/**
 * Positionen eines Auftrags oder einer Bestellung: einzeln eingeben oder als JSON-Array
 * (praktisch, wenn die Positionen aus einem vorherigen Node kommen).
 */
export function itemFields(
	resource: string,
	operations: string[],
	withUnitCost: boolean,
): INodeProperties[] {
	const values: INodeProperties[] = [
		{
			displayName: 'Produkt',
			name: 'product',
			type: 'options',
			typeOptions: { loadOptionsMethod: 'getProducts' },
			default: '',
			required: true,
			description: 'Produkt aus der Liste oder per Ausdruck die Artikelnummer (SKU) bzw. ID',
		},
		{
			displayName: 'Menge',
			name: 'quantity',
			type: 'number',
			typeOptions: { minValue: 1, numberPrecision: 0 },
			default: 1,
			required: true,
		},
	];
	if (withUnitCost) {
		values.push({
			displayName: 'Einkaufspreis Je Einheit',
			name: 'unitCost',
			type: 'number',
			typeOptions: { minValue: 0, numberPrecision: 2 },
			default: 0,
			description: '0 = Einkaufspreis aus dem Produkt übernehmen',
		});
	}
	const example = withUnitCost
		? '[\n  { "sku": "P-1001", "quantity": 50 },\n  { "productId": 3, "quantity": 20, "unitCost": 4.5 }\n]'
		: '[\n  { "sku": "P-1001", "quantity": 2 },\n  { "productId": 3, "quantity": 1 }\n]';
	return [
		{
			displayName: 'Positionen Angeben',
			name: 'itemsMode',
			type: 'options',
			displayOptions: show(resource, operations),
			options: [
				{ name: 'Einzeln', value: 'fields', description: 'Jede Position einzeln eingeben' },
				{
					name: 'Als JSON',
					value: 'json',
					description: 'Alle Positionen als JSON-Array, z. B. aus einem vorherigen Node',
				},
			],
			default: 'fields',
		},
		{
			displayName: 'Positionen',
			name: 'items',
			type: 'fixedCollection',
			placeholder: 'Position hinzufügen',
			typeOptions: { multipleValues: true },
			displayOptions: {
				show: { resource: [resource], operation: operations, itemsMode: ['fields'] },
			},
			default: {},
			options: [{ displayName: 'Position', name: 'item', values }],
		},
		{
			displayName: 'Positionen (JSON)',
			name: 'itemsJson',
			type: 'json',
			displayOptions: {
				show: { resource: [resource], operation: operations, itemsMode: ['json'] },
			},
			default: example,
			required: true,
			description: `Array von Positionen mit "sku" oder "productId" und "quantity"${withUnitCost ? ', optional "unitCost"' : ''}`,
		},
	];
}

/** Text einer Mail: einfacher Text oder einfaches HTML */
export function mailBodyFields(resource: string, operations: string[]): INodeProperties[] {
	return [
		{
			displayName: 'Format',
			name: 'bodyFormat',
			type: 'options',
			displayOptions: show(resource, operations),
			options: [
				{ name: 'Text', value: 'text' },
				{
					name: 'HTML',
					value: 'html',
					description:
						'Einfaches HTML (z. B. p, br, b, i, ul, li); andere Tags und Attribute entfernt der Simulator',
				},
			],
			default: 'text',
		},
		{
			displayName: 'Text',
			name: 'text',
			type: 'string',
			typeOptions: { rows: 6 },
			displayOptions: {
				show: { resource: [resource], operation: operations, bodyFormat: ['text'] },
			},
			default: '',
		},
		{
			displayName: 'HTML',
			name: 'html',
			type: 'string',
			typeOptions: { rows: 6 },
			displayOptions: {
				show: { resource: [resource], operation: operations, bodyFormat: ['html'] },
			},
			default: '',
		},
	];
}
