import type { INodePropertyOptions } from 'n8n-workflow';

/**
 * Ereignistypen des ERP-Simulators (EVENT_TYPES in src/events.ts des Simulators).
 * Bei neuen Typen im Simulator hier ergänzen.
 */
export const EVENT_TYPES: Array<{ value: string; name: string }> = [
	{ value: 'customer.created', name: 'Kunde angelegt' },
	{ value: 'customer.updated', name: 'Kunde geändert' },
	{ value: 'email.deleted', name: 'Mail gelöscht' },
	{ value: 'email.moved', name: 'Mail verschoben' },
	{ value: 'email.read', name: 'Mail gelesen' },
	{ value: 'email.received', name: 'Mail eingegangen' },
	{ value: 'email.sent', name: 'Mail gesendet (Antwort oder neue Mail)' },
	{ value: 'email.unread', name: 'Mail als ungelesen markiert' },
	{ value: 'invoice.created', name: 'Rechnung erstellt' },
	{ value: 'invoice.dunning', name: 'Rechnung gemahnt' },
	{ value: 'invoice.overdue', name: 'Rechnung überfällig' },
	{ value: 'invoice.paid', name: 'Rechnung bezahlt' },
	{ value: 'mail_folder.created', name: 'Mail-Ordner angelegt' },
	{ value: 'mail_folder.deleted', name: 'Mail-Ordner gelöscht' },
	{ value: 'order.cancelled', name: 'Auftrag storniert' },
	{ value: 'order.completed', name: 'Auftrag abgeschlossen' },
	{ value: 'order.confirmed', name: 'Auftrag bestätigt' },
	{ value: 'order.created', name: 'Auftrag eingegangen' },
	{ value: 'order.rejected', name: 'Auftrag abgelehnt' },
	{ value: 'order.shipped', name: 'Auftrag versendet' },
	{ value: 'product.created', name: 'Produkt angelegt' },
	{ value: 'product.updated', name: 'Produkt geändert' },
	{ value: 'purchase_order.created', name: 'Bestellung angelegt' },
	{ value: 'purchase_order.received', name: 'Wareneingang gebucht' },
	{ value: 'simulation.tick', name: 'Simulationsschritt' },
	{ value: 'stock.changed', name: 'Bestand geändert' },
	{ value: 'stock.low', name: 'Meldebestand erreicht' },
	{ value: 'stock.out', name: 'Bestand aufgebraucht' },
	{ value: 'supplier.created', name: 'Lieferant angelegt' },
	{ value: 'tenant.ready', name: 'Unternehmen bereit' },
];

export const EVENT_TYPE_OPTIONS: INodePropertyOptions[] = EVENT_TYPES.map((e) => ({
	name: `${e.value} (${e.name})`,
	value: e.value,
}));
