import type {
	IDataObject,
	ILoadOptionsFunctions,
	INodeListSearchResult,
	INodePropertyOptions,
} from 'n8n-workflow';
import { erpRequest } from '../shared/transport';

/** Kurzform eines Betrags für Auswahllisten */
function euro(value: unknown): string {
	return `${Number(value ?? 0)
		.toFixed(2)
		.replace('.', ',')} €`;
}

function matches(filter: string | undefined, ...values: unknown[]): boolean {
	if (!filter) return true;
	const f = filter.toLowerCase();
	return values.some((v) =>
		String(v ?? '')
			.toLowerCase()
			.includes(f),
	);
}

async function list(
	this: ILoadOptionsFunctions,
	path: string,
	qs: IDataObject = {},
): Promise<IDataObject[]> {
	return (await erpRequest.call(this, 'GET', path, undefined, {
		limit: 500,
		...qs,
	})) as IDataObject[];
}

export const listSearch = {
	async searchCustomers(
		this: ILoadOptionsFunctions,
		filter?: string,
	): Promise<INodeListSearchResult> {
		const customers = await list.call(this, '/api/customers', { q: filter });
		return {
			results: customers.map((c) => ({
				name: `${c.number} – ${c.name}${c.blocked ? ' (gesperrt)' : ''}`,
				value: String(c.id),
			})),
		};
	},

	async searchSuppliers(
		this: ILoadOptionsFunctions,
		filter?: string,
	): Promise<INodeListSearchResult> {
		const suppliers = await list.call(this, '/api/suppliers');
		return {
			results: suppliers
				.filter((s) => matches(filter, s.number, s.name, s.email))
				.map((s) => ({ name: `${s.number} – ${s.name}`, value: String(s.id) })),
		};
	},

	async searchProducts(
		this: ILoadOptionsFunctions,
		filter?: string,
	): Promise<INodeListSearchResult> {
		const products = await list.call(this, '/api/products', { q: filter });
		return {
			results: products.map((p) => ({
				name: `${p.sku} – ${p.name} (Bestand ${p.stock})`,
				value: String(p.id),
			})),
		};
	},

	async searchOrders(this: ILoadOptionsFunctions, filter?: string): Promise<INodeListSearchResult> {
		const orders = await list.call(this, '/api/orders', { limit: 200 });
		return {
			results: orders
				.filter((o) => matches(filter, o.number, o.status, (o.customer as IDataObject)?.name))
				.map((o) => ({
					name: `${o.number} – ${(o.customer as IDataObject)?.name ?? `Kunde ${o.customerId}`} – ${o.status} – ${euro(o.grossTotal)}`,
					value: String(o.id),
				})),
		};
	},

	async searchInvoices(
		this: ILoadOptionsFunctions,
		filter?: string,
	): Promise<INodeListSearchResult> {
		const invoices = await list.call(this, '/api/invoices', { limit: 200 });
		return {
			results: invoices
				.filter((i) => matches(filter, i.number, i.status, (i.customer as IDataObject)?.name))
				.map((i) => ({
					name: `${i.number} – ${(i.customer as IDataObject)?.name ?? `Kunde ${i.customerId}`} – ${i.status} – ${euro(i.grossTotal)}`,
					value: String(i.id),
				})),
		};
	},

	async searchPurchaseOrders(
		this: ILoadOptionsFunctions,
		filter?: string,
	): Promise<INodeListSearchResult> {
		const orders = await list.call(this, '/api/purchase-orders', { limit: 200 });
		return {
			results: orders
				.filter((o) => matches(filter, o.number, o.status, (o.supplier as IDataObject)?.name))
				.map((o) => ({
					name: `${o.number} – ${(o.supplier as IDataObject)?.name ?? `Lieferant ${o.supplierId}`} – ${o.status}`,
					value: String(o.id),
				})),
		};
	},
};

export const loadOptions = {
	/** Produkte für Positionen; Wert ist die Artikelnummer (SKU), die die API ebenfalls akzeptiert. */
	async getProducts(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const products = await list.call(this, '/api/products');
		return products.map((p) => ({
			name: `${p.sku} – ${p.name}`,
			value: String(p.sku),
			description: `${euro(p.price)} netto, Bestand ${p.stock}`,
		}));
	},

	async getSuppliers(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const suppliers = await list.call(this, '/api/suppliers');
		return suppliers.map((s) => ({ name: `${s.number} – ${s.name}`, value: Number(s.id) }));
	},

	/** Ordner des Postfachs; Wert ist der Name (INBOX, ARCHIVE, SENT oder ein eigener Ordner). */
	async getMailFolders(this: ILoadOptionsFunctions): Promise<INodePropertyOptions[]> {
		const folders = (await erpRequest.call(this, 'GET', '/api/mail/folders')) as IDataObject[];
		return folders.map((f) => ({
			name: `${f.name} (${f.unread ?? 0} ungelesen)`,
			value: String(f.name),
		}));
	},
};
