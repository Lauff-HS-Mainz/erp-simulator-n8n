import type {
	IDataObject,
	IExecuteFunctions,
	INodeParameterResourceLocator,
	JsonObject,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import { erpRequest, erpRequestEvents, erpRequestList, segment } from '../shared/transport';

type Result = IDataObject | IDataObject[];
type Action = (this: IExecuteFunctions, i: number) => Promise<Result>;

// ---------------------------------------------------------------------------
// Hilfen zum Lesen der Parameter
// ---------------------------------------------------------------------------

/** Wert eines Resource Locators (Auswahl aus Liste oder ID) */
function id(ctx: IExecuteFunctions, name: string, i: number): string {
	const value = ctx.getNodeParameter(name, i, undefined, { extractValue: true }) as string | number;
	if (value === undefined || value === null || String(value).trim() === '') {
		throw new NodeOperationError(ctx.getNode(), `Bitte „${name}“ angeben`, { itemIndex: i });
	}
	return segment(value);
}

function numberParam(ctx: IExecuteFunctions, name: string, i: number): string {
	const value = ctx.getNodeParameter(name, i) as number;
	if (!value) {
		throw new NodeOperationError(ctx.getNode(), `Bitte eine ID für „${name}“ angeben`, {
			itemIndex: i,
		});
	}
	return segment(value);
}

/** Entfernt leere Angaben aus Feldsammlungen (0-IDs, leere Texte, leere Listen) */
function clean(fields: IDataObject): IDataObject {
	return Object.fromEntries(
		Object.entries(fields).filter(
			([, v]) => v !== '' && v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0),
		),
	);
}

/** Filter einer Liste in Query-Parameter umwandeln (Mehrfachauswahl kommagetrennt, IDs 0 = ohne) */
function filterQuery(ctx: IExecuteFunctions, i: number): IDataObject {
	const filters = ctx.getNodeParameter('filters', i, {}) as IDataObject;
	const qs: IDataObject = {};
	for (const [key, value] of Object.entries(filters)) {
		if (value === '' || value === undefined || value === null) continue;
		if (Array.isArray(value)) {
			if (value.length) qs[key] = value.join(',');
		} else if (typeof value === 'number' && key.endsWith('Id')) {
			if (value > 0) qs[key] = value;
		} else if (typeof value === 'boolean') {
			qs[key] = value ? 'true' : 'false';
		} else {
			qs[key] = value;
		}
	}
	return qs;
}

function maxResults(ctx: IExecuteFunctions, i: number): number {
	const returnAll = ctx.getNodeParameter('returnAll', i, false) as boolean;
	return returnAll ? Infinity : (ctx.getNodeParameter('limit', i, 50) as number);
}

async function list(ctx: IExecuteFunctions, i: number, path: string, qs: IDataObject = {}) {
	return erpRequestList.call(ctx, path, qs, maxResults(ctx, i));
}

/** Positionen aus den Feldern oder dem JSON-Array lesen */
function items(ctx: IExecuteFunctions, i: number, withUnitCost: boolean): IDataObject[] {
	const mode = ctx.getNodeParameter('itemsMode', i) as string;
	let result: IDataObject[];
	if (mode === 'json') {
		let raw = ctx.getNodeParameter('itemsJson', i) as unknown;
		if (typeof raw === 'string') {
			try {
				raw = JSON.parse(raw);
			} catch {
				throw new NodeOperationError(ctx.getNode(), 'Die Positionen sind kein gültiges JSON', {
					itemIndex: i,
				});
			}
		}
		if (
			raw &&
			!Array.isArray(raw) &&
			typeof raw === 'object' &&
			Array.isArray((raw as IDataObject).items)
		) {
			raw = (raw as IDataObject).items;
		}
		if (!Array.isArray(raw)) {
			throw new NodeOperationError(ctx.getNode(), 'Die Positionen müssen ein JSON-Array sein', {
				itemIndex: i,
				description: 'Beispiel: [{ "sku": "P-1001", "quantity": 2 }]',
			});
		}
		result = raw as IDataObject[];
	} else {
		const collection = ctx.getNodeParameter('items', i, {}) as { item?: IDataObject[] };
		result = (collection.item ?? []).map((row) => {
			const product = String(row.product ?? '').trim();
			const item: IDataObject = /^\d+$/.test(product)
				? { productId: Number(product) }
				: { sku: product };
			item.quantity = Number(row.quantity);
			if (withUnitCost && Number(row.unitCost) > 0) item.unitCost = Number(row.unitCost);
			return item;
		});
	}
	if (!result.length) {
		throw new NodeOperationError(ctx.getNode(), 'Bitte mindestens eine Position angeben', {
			itemIndex: i,
		});
	}
	return result;
}

/** Text einer Mail je nach gewähltem Format */
function mailBody(ctx: IExecuteFunctions, i: number): IDataObject {
	const format = ctx.getNodeParameter('bodyFormat', i) as string;
	return format === 'html'
		? { html: ctx.getNodeParameter('html', i) as string }
		: { text: ctx.getNodeParameter('text', i) as string };
}

/** Ordner als Zahl (ID) oder Name */
function folderValue(value: unknown): string | number {
	const s = String(value ?? '').trim();
	return /^\d+$/.test(s) ? Number(s) : s;
}

const deleted = (entity: string, entityId: string): IDataObject => ({
	deleted: true,
	entity,
	id: decodeURIComponent(entityId),
});

// ---------------------------------------------------------------------------
// Operationen je Ressource
// ---------------------------------------------------------------------------

export const actions: Record<string, Record<string, Action>> = {
	customer: {
		async create(i) {
			const body = {
				name: this.getNodeParameter('name', i),
				email: this.getNodeParameter('email', i),
				...clean(this.getNodeParameter('additionalFields', i, {}) as IDataObject),
			};
			return erpRequest.call(this, 'POST', '/api/customers', body);
		},
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/customers/${id(this, 'customerId', i)}`);
		},
		async getAll(i) {
			return list(this, i, '/api/customers', filterQuery(this, i));
		},
		async update(i) {
			const body = clean(this.getNodeParameter('updateFields', i, {}) as IDataObject);
			return erpRequest.call(this, 'PATCH', `/api/customers/${id(this, 'customerId', i)}`, body);
		},
		async delete(i) {
			const customerId = id(this, 'customerId', i);
			await erpRequest.call(this, 'DELETE', `/api/customers/${customerId}`);
			return deleted('Customer', customerId);
		},
		async getOrders(i) {
			return erpRequest.call(this, 'GET', `/api/customers/${id(this, 'customerId', i)}/orders`);
		},
		async getInvoices(i) {
			return erpRequest.call(this, 'GET', `/api/customers/${id(this, 'customerId', i)}/invoices`);
		},
	},

	supplier: {
		async create(i) {
			const body = {
				name: this.getNodeParameter('name', i),
				email: this.getNodeParameter('email', i),
				...clean(this.getNodeParameter('additionalFields', i, {}) as IDataObject),
			};
			return erpRequest.call(this, 'POST', '/api/suppliers', body);
		},
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/suppliers/${id(this, 'supplierId', i)}`);
		},
		async getAll(i) {
			return list(this, i, '/api/suppliers');
		},
		async update(i) {
			const body = clean(this.getNodeParameter('updateFields', i, {}) as IDataObject);
			return erpRequest.call(this, 'PATCH', `/api/suppliers/${id(this, 'supplierId', i)}`, body);
		},
		async delete(i) {
			const supplierId = id(this, 'supplierId', i);
			await erpRequest.call(this, 'DELETE', `/api/suppliers/${supplierId}`);
			return deleted('Supplier', supplierId);
		},
	},

	product: {
		async create(i) {
			const additional = clean(this.getNodeParameter('additionalFields', i, {}) as IDataObject);
			const body = {
				sku: this.getNodeParameter('sku', i),
				name: this.getNodeParameter('name', i),
				price: this.getNodeParameter('price', i),
				cost: this.getNodeParameter('cost', i),
				...additional,
			};
			return erpRequest.call(this, 'POST', '/api/products', body);
		},
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/products/${id(this, 'productId', i)}`);
		},
		async getAll(i) {
			return list(this, i, '/api/products', filterQuery(this, i));
		},
		async update(i) {
			const body = clean(this.getNodeParameter('updateFields', i, {}) as IDataObject);
			return erpRequest.call(this, 'PATCH', `/api/products/${id(this, 'productId', i)}`, body);
		},
		async delete(i) {
			const productId = id(this, 'productId', i);
			await erpRequest.call(this, 'DELETE', `/api/products/${productId}`);
			return deleted('Product', productId);
		},
		async adjustStock(i) {
			const body = clean({
				quantity: this.getNodeParameter('quantity', i) as number,
				reason: this.getNodeParameter('reason', i, '') as string,
			});
			return erpRequest.call(
				this,
				'POST',
				`/api/products/${id(this, 'productId', i)}/stock-adjustments`,
				body,
			);
		},
		async getStockMovements(i) {
			if (this.getNodeParameter('allProducts', i, false))
				return list(this, i, '/api/stock-movements');
			const movements = (await erpRequest.call(
				this,
				'GET',
				`/api/products/${id(this, 'productId', i)}/stock-movements`,
				undefined,
				{ limit: 500 },
			)) as IDataObject[];
			return movements.slice(0, maxResults(this, i));
		},
	},

	order: {
		async create(i) {
			const customer = this.getNodeParameter('customerId', i) as INodeParameterResourceLocator;
			const value = String(customer.value ?? '').trim();
			if (!value)
				throw new NodeOperationError(this.getNode(), 'Bitte einen Kunden angeben', {
					itemIndex: i,
				});
			const byNumber = customer.mode === 'number' || !/^\d+$/.test(value);
			const body: IDataObject = {
				...(byNumber ? { customerNumber: value } : { customerId: Number(value) }),
				items: items(this, i, false),
				...clean(this.getNodeParameter('additionalFields', i, {}) as IDataObject),
			};
			return erpRequest.call(this, 'POST', '/api/orders', body);
		},
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/orders/${id(this, 'orderId', i)}`);
		},
		async getAll(i) {
			return list(this, i, '/api/orders', filterQuery(this, i));
		},
		async confirm(i) {
			return erpRequest.call(this, 'POST', `/api/orders/${id(this, 'orderId', i)}/confirm`, {});
		},
		async ship(i) {
			const createInvoice = this.getNodeParameter('createInvoice', i, false) as boolean;
			return erpRequest.call(this, 'POST', `/api/orders/${id(this, 'orderId', i)}/ship`, {
				createInvoice,
			});
		},
		async createInvoice(i) {
			return erpRequest.call(this, 'POST', `/api/orders/${id(this, 'orderId', i)}/invoice`, {});
		},
		async cancel(i) {
			const reason = this.getNodeParameter('reason', i, '') as string;
			return erpRequest.call(
				this,
				'POST',
				`/api/orders/${id(this, 'orderId', i)}/cancel`,
				clean({ reason }),
			);
		},
	},

	invoice: {
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/invoices/${id(this, 'invoiceId', i)}`);
		},
		async getAll(i) {
			return list(this, i, '/api/invoices', filterQuery(this, i));
		},
		async pay(i) {
			return erpRequest.call(this, 'POST', `/api/invoices/${id(this, 'invoiceId', i)}/pay`, {});
		},
		async dun(i) {
			return erpRequest.call(this, 'POST', `/api/invoices/${id(this, 'invoiceId', i)}/dunning`, {});
		},
	},

	purchaseOrder: {
		async create(i) {
			const body: IDataObject = {
				supplierId: Number(id(this, 'supplierId', i)),
				items: items(this, i, true),
				...clean({ note: this.getNodeParameter('note', i, '') as string }),
			};
			return erpRequest.call(this, 'POST', '/api/purchase-orders', body);
		},
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/purchase-orders/${id(this, 'purchaseOrderId', i)}`);
		},
		async getAll(i) {
			return list(this, i, '/api/purchase-orders', filterQuery(this, i));
		},
		async receive(i) {
			return erpRequest.call(
				this,
				'POST',
				`/api/purchase-orders/${id(this, 'purchaseOrderId', i)}/receive`,
				{},
			);
		},
		async cancel(i) {
			return erpRequest.call(
				this,
				'POST',
				`/api/purchase-orders/${id(this, 'purchaseOrderId', i)}/cancel`,
				{},
			);
		},
	},

	email: {
		async getAll(i) {
			const qs = filterQuery(this, i);
			if (qs.read !== undefined) {
				qs.unread = qs.read === 'unread' ? 'true' : 'false';
				delete qs.read;
			}
			return list(this, i, '/api/mail/emails', qs);
		},
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/mail/emails/${numberParam(this, 'emailId', i)}`);
		},
		async simulateIncoming(i) {
			const additional = clean(this.getNodeParameter('additionalFields', i, {}) as IDataObject);
			const body: IDataObject = {
				from: this.getNodeParameter('from', i),
				subject: this.getNodeParameter('subject', i),
				...mailBody(this, i),
				...additional,
			};
			if (additional.folder !== undefined) body.folder = String(additional.folder);
			return erpRequest.call(this, 'POST', '/api/mail/emails', body);
		},
		async send(i) {
			const recipientType = this.getNodeParameter('recipientType', i) as string;
			const recipient: IDataObject =
				recipientType === 'customer'
					? { customerId: Number(id(this, 'recipientCustomer', i)) }
					: recipientType === 'supplier'
						? { supplierId: Number(id(this, 'recipientSupplier', i)) }
						: { to: String(this.getNodeParameter('to', i)).trim() };
			const toName = this.getNodeParameter('toName', i, '') as string;
			const body: IDataObject = {
				...recipient,
				...clean({ toName }),
				subject: this.getNodeParameter('subject', i),
				...mailBody(this, i),
			};
			return erpRequest.call(this, 'POST', '/api/mail/send', body);
		},
		async reply(i) {
			const subject = this.getNodeParameter('replySubject', i, '') as string;
			const body = { ...clean({ subject }), ...mailBody(this, i) };
			return erpRequest.call(
				this,
				'POST',
				`/api/mail/emails/${numberParam(this, 'emailId', i)}/reply`,
				body,
			);
		},
		async move(i) {
			const folder = folderValue(this.getNodeParameter('folder', i));
			return erpRequest.call(
				this,
				'POST',
				`/api/mail/emails/${numberParam(this, 'emailId', i)}/move`,
				{ folder },
			);
		},
		async markAsRead(i) {
			return erpRequest.call(
				this,
				'POST',
				`/api/mail/emails/${numberParam(this, 'emailId', i)}/read`,
				{},
			);
		},
		async markAsUnread(i) {
			return erpRequest.call(
				this,
				'POST',
				`/api/mail/emails/${numberParam(this, 'emailId', i)}/unread`,
				{},
			);
		},
		async delete(i) {
			return erpRequest.call(this, 'DELETE', `/api/mail/emails/${numberParam(this, 'emailId', i)}`);
		},
	},

	mailFolder: {
		async getAll() {
			return erpRequest.call(this, 'GET', '/api/mail/folders');
		},
		async create(i) {
			return erpRequest.call(this, 'POST', '/api/mail/folders', {
				name: this.getNodeParameter('name', i),
			});
		},
		async delete(i) {
			const folder = String(this.getNodeParameter('folder', i) ?? '').trim();
			if (!folder)
				throw new NodeOperationError(this.getNode(), 'Bitte einen Ordner angeben', {
					itemIndex: i,
				});
			return erpRequest.call(this, 'DELETE', `/api/mail/folders/${segment(folder)}`);
		},
	},

	event: {
		async get(i) {
			return erpRequest.call(this, 'GET', `/api/events/${numberParam(this, 'eventId', i)}`);
		},
		async getAll(i) {
			const types = this.getNodeParameter('types', i, []) as string[];
			const since = this.getNodeParameter('since', i, 0) as number;
			return erpRequestEvents.call(
				this,
				types.length ? { type: types.join(',') } : {},
				since,
				maxResults(this, i),
			);
		},
	},

	simulation: {
		async tick(i) {
			const options = this.getNodeParameter('options', i, {}) as IDataObject;
			return erpRequest.call(this, 'POST', '/api/simulation/tick', clean(options));
		},
		async advanceTime(i) {
			return erpRequest.call(this, 'POST', '/api/simulation/advance-time', {
				days: this.getNodeParameter('days', i),
			});
		},
		async getStatus() {
			return erpRequest.call(this, 'GET', '/api/simulation/status');
		},
	},

	report: {
		async getSummary() {
			return erpRequest.call(this, 'GET', '/api/reports/summary');
		},
		async getTopProducts(i) {
			return erpRequest.call(this, 'GET', '/api/reports/top-products', undefined, {
				limit: this.getNodeParameter('count', i, 5),
			});
		},
	},
};

/** Für continueOnFail: Fehler als Ausgabe statt Abbruch */
export function errorOutput(error: unknown): JsonObject {
	const e = error as { message?: string; description?: string; httpCode?: string | null };
	return clean({
		error: e.message ?? String(error),
		description: e.description,
		httpCode: e.httpCode,
	}) as JsonObject;
}
