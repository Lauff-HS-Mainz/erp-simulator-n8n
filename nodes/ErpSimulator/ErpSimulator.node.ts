import {
	NodeApiError,
	NodeConnectionTypes,
	NodeOperationError,
	type IDataObject,
	type IExecuteFunctions,
	type INodeExecutionData,
	type INodeType,
	type INodeTypeDescription,
	type JsonObject,
} from 'n8n-workflow';
import { actions, errorOutput } from './actions';
import { listSearch, loadOptions } from './methods';
import { customerFieldsDescription, customerOperations } from './descriptions/customer';
import { emailFieldsDescription, emailOperations } from './descriptions/email';
import { eventFieldsDescription, eventOperations } from './descriptions/event';
import { invoiceFieldsDescription, invoiceOperations } from './descriptions/invoice';
import { mailFolderFieldsDescription, mailFolderOperations } from './descriptions/mailFolder';
import { orderFieldsDescription, orderOperations } from './descriptions/order';
import { productFieldsDescription, productOperations } from './descriptions/product';
import {
	purchaseOrderFieldsDescription,
	purchaseOrderOperations,
} from './descriptions/purchaseOrder';
import { reportFieldsDescription, reportOperations } from './descriptions/report';
import { simulationFieldsDescription, simulationOperations } from './descriptions/simulation';
import { supplierFieldsDescription, supplierOperations } from './descriptions/supplier';

/**
 * Node für die REST-API des ERP-Simulators.
 *
 * Programmatisch statt deklarativ, weil einige Operationen mehr brauchen als eine
 * Abbildung von Parametern auf eine Anfrage: Kunde per ID oder Kundennummer,
 * Positionen wahlweise als Felder oder JSON-Array, Seitenabruf über limit/offset
 * bzw. über die Ereignis-ID und die deutschen Fehlermeldungen der API als
 * Meldung des Nodes.
 */
export class ErpSimulator implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'ERP-Simulator',
		name: 'erpSimulator',
		icon: {
			light: 'file:../../icons/erp-simulator.svg',
			dark: 'file:../../icons/erp-simulator.dark.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Stammdaten, Belege, Postfach und Simulation im ERP-Simulator',
		defaults: {
			name: 'ERP-Simulator',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'erpSimulatorApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{ name: 'Auftrag', value: 'order' },
					{ name: 'Bericht', value: 'report' },
					{ name: 'Bestellung (Einkauf)', value: 'purchaseOrder' },
					{ name: 'E-Mail', value: 'email' },
					{ name: 'E-Mail-Ordner', value: 'mailFolder' },
					{ name: 'Ereignis', value: 'event' },
					{ name: 'Kunde', value: 'customer' },
					{ name: 'Lieferant', value: 'supplier' },
					{ name: 'Produkt', value: 'product' },
					{ name: 'Rechnung', value: 'invoice' },
					{ name: 'Simulation', value: 'simulation' },
				],
				default: 'order',
			},
			...orderOperations,
			...orderFieldsDescription,
			...reportOperations,
			...reportFieldsDescription,
			...purchaseOrderOperations,
			...purchaseOrderFieldsDescription,
			...emailOperations,
			...emailFieldsDescription,
			...mailFolderOperations,
			...mailFolderFieldsDescription,
			...eventOperations,
			...eventFieldsDescription,
			...customerOperations,
			...customerFieldsDescription,
			...supplierOperations,
			...supplierFieldsDescription,
			...productOperations,
			...productFieldsDescription,
			...invoiceOperations,
			...invoiceFieldsDescription,
			...simulationOperations,
			...simulationFieldsDescription,
		],
	};

	methods = { listSearch, loadOptions };

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const action = actions[resource]?.[operation];
				if (!action) {
					throw new NodeOperationError(
						this.getNode(),
						`Die Operation „${operation}“ gibt es für „${resource}“ nicht`,
						{ itemIndex: i },
					);
				}
				const response = await action.call(this, i);
				const rows = Array.isArray(response) ? response : [response ?? {}];
				returnData.push(...rows.map((json: IDataObject) => ({ json, pairedItem: { item: i } })));
			} catch (error) {
				if (this.continueOnFail()) {
					const item: INodeExecutionData = { json: errorOutput(error), pairedItem: { item: i } };
					// Nur mit `error` am Item leitet n8n es bei „Continue (using error output)“ an den Ausgang
					// Error; am JSON allein erkennt es Fehler mit weiteren Feldern wie httpCode nicht. Beim
					// einfachen „Continue“ ersetzte n8n damit das JSON und httpCode und description fehlten.
					if (this.getNode().onError === 'continueErrorOutput') {
						item.error =
							error instanceof NodeApiError || error instanceof NodeOperationError
								? error
								: new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
					}
					returnData.push(item);
					continue;
				}
				// Fehler der API kommen schon als NodeApiError mit der Meldung des Simulators
				if (error instanceof NodeApiError) {
					throw new NodeApiError(this.getNode(), error as unknown as JsonObject, { itemIndex: i });
				}
				throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}
		}

		return [returnData];
	}
}
