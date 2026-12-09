import type {
	IDataObject,
	IExecuteFunctions,
	IHookFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	ILoadOptionsFunctions,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError } from 'n8n-workflow';

export const CREDENTIAL_TYPE = 'erpSimulatorApi';

type RequestContext = IExecuteFunctions | IHookFunctions | ILoadOptionsFunctions;

/** Größte Seitengröße der API (Parameter limit) */
const PAGE_SIZE = 500;

/** Entfernt leere Werte, damit sie nicht als Filter gesendet werden. */
function compact(qs: IDataObject = {}): IDataObject {
	return Object.fromEntries(
		Object.entries(qs).filter(([, v]) => v !== undefined && v !== null && v !== ''),
	);
}

/** Baut einen Pfadabschnitt sicher aus einem Wert (z. B. einer ID aus einem Ausdruck). */
export function segment(value: unknown): string {
	return encodeURIComponent(String(value).trim());
}

/**
 * Sucht im Fehler der HTTP-Anfrage die Antwort des ERP-Simulators.
 * Die API antwortet bei Fehlern mit { error: "<deutsche Meldung>", details?: … }.
 */
function erpErrorBody(error: unknown): { error: string; details?: unknown } | undefined {
	const e = error as {
		context?: { data?: unknown };
		cause?: { response?: { data?: unknown; body?: unknown }; error?: unknown };
		response?: { data?: unknown; body?: unknown };
		error?: unknown;
		description?: unknown;
	};
	const candidates = [
		e?.context?.data,
		e?.response?.data,
		e?.response?.body,
		e?.cause?.response?.data,
		e?.cause?.response?.body,
		e?.cause?.error,
		e?.error,
	];
	for (let candidate of candidates) {
		if (typeof candidate === 'string') {
			try {
				candidate = JSON.parse(candidate);
			} catch {
				continue;
			}
		}
		if (
			candidate &&
			typeof candidate === 'object' &&
			typeof (candidate as IDataObject).error === 'string'
		) {
			return candidate as { error: string; details?: unknown };
		}
	}
	return undefined;
}

function erpStatus(error: unknown): string | undefined {
	const e = error as {
		httpCode?: string | null;
		response?: { status?: number };
		cause?: { response?: { status?: number } };
		statusCode?: number;
	};
	const status = e?.httpCode ?? e?.response?.status ?? e?.cause?.response?.status ?? e?.statusCode;
	return status ? String(status) : undefined;
}

/** Details eines Validierungsfehlers (zod) lesbar machen, z. B. "items.0.quantity: Zahl zu klein". */
function formatDetails(details: unknown): string | undefined {
	if (!details) return undefined;
	if (Array.isArray(details)) {
		return details
			.map((d) => {
				const issue = d as { path?: unknown[]; message?: string };
				const path =
					Array.isArray(issue.path) && issue.path.length ? `${issue.path.join('.')}: ` : '';
				return issue.message ? `${path}${issue.message}` : JSON.stringify(d);
			})
			.join('\n');
	}
	return typeof details === 'string' ? details : JSON.stringify(details);
}

/** Wandelt einen Fehler der API in einen NodeApiError mit der deutschen Meldung des Simulators um. */
export function toNodeApiError(
	this: RequestContext,
	error: unknown,
	itemIndex?: number,
): NodeApiError {
	const body = erpErrorBody(error);
	if (!body) return new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
	const status = erpStatus(error);
	const details = formatDetails(body.details);
	// Bei Validierungsfehlern gehört der Grund in die Meldung: n8n zeigt z. B. beim Veröffentlichen
	// eines Workflows nur die Meldung, nicht die Beschreibung
	const message =
		status === '400' && details ? `${body.error}: ${details.split('\n').join('; ')}` : body.error;
	return new NodeApiError(this.getNode(), { ...body, httpCode: status } as unknown as JsonObject, {
		message,
		// Ohne eigene Beschreibung übernähme n8n die Meldung ein zweites Mal
		description: details ?? (status ? `HTTP-Status ${status}` : ' '),
		httpCode: status,
		itemIndex,
	});
}

/** Anfrage an die REST-API des ERP-Simulators mit dem API-Key aus den Zugangsdaten. */
export async function erpRequest(
	this: RequestContext,
	method: IHttpRequestMethods,
	path: string,
	body?: IDataObject | IDataObject[],
	qs?: IDataObject,
	// eslint-disable-next-line @typescript-eslint/no-explicit-any
): Promise<any> {
	const credentials = await this.getCredentials(CREDENTIAL_TYPE);
	const baseUrl = String(credentials.baseUrl ?? '').replace(/\/+$/, '');
	const options: IHttpRequestOptions = {
		method,
		url: `${baseUrl}${path}`,
		qs: compact(qs),
		json: true,
	};
	if (body !== undefined) options.body = body;
	try {
		return await this.helpers.httpRequestWithAuthentication.call(this, CREDENTIAL_TYPE, options);
	} catch (error) {
		throw toNodeApiError.call(this, error);
	}
}

/**
 * Listen-Endpunkte mit limit/offset: holt Seiten, bis `max` Einträge erreicht sind
 * oder die API weniger als eine volle Seite liefert.
 */
export async function erpRequestList(
	this: RequestContext,
	path: string,
	qs: IDataObject = {},
	max = Infinity,
): Promise<IDataObject[]> {
	const result: IDataObject[] = [];
	let offset = 0;
	while (result.length < max) {
		const limit = Math.min(PAGE_SIZE, max - result.length);
		const page = (await erpRequest.call(this, 'GET', path, undefined, {
			...qs,
			limit,
			offset,
		})) as IDataObject[];
		result.push(...page);
		if (page.length < limit) break;
		offset += page.length;
	}
	return result;
}

/** Ereignisse seitenweise über ?since=<id> abrufen (aufsteigend nach ID). */
export async function erpRequestEvents(
	this: RequestContext,
	qs: IDataObject,
	since: number,
	max = Infinity,
): Promise<IDataObject[]> {
	const result: IDataObject[] = [];
	let last = since;
	while (result.length < max) {
		const limit = Math.min(PAGE_SIZE, max - result.length);
		const page = (await erpRequest.call(this, 'GET', '/api/events', undefined, {
			...qs,
			since: last,
			limit,
		})) as IDataObject[];
		result.push(...page);
		if (page.length < limit) break;
		last = Number(page[page.length - 1].id);
	}
	return result;
}
