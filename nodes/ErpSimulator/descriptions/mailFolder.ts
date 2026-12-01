import type { INodeProperties } from 'n8n-workflow';
import { show } from './common';

const R = 'mailFolder';

export const mailFolderOperations: INodeProperties[] = [
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: show(R),
		options: [
			{
				name: 'Anlegen',
				value: 'create',
				action: 'Ordner anlegen',
				description: 'Eigenen Ordner anlegen',
			},
			{
				name: 'Auflisten',
				value: 'getAll',
				action: 'Ordner auflisten',
				description: 'Ordner mit Anzahl Mails und ungelesener Mails',
			},
			{
				name: 'Löschen',
				value: 'delete',
				action: 'Ordner löschen',
				description: 'Eigenen Ordner löschen; seine Mails kommen in die INBOX',
			},
		],
		default: 'getAll',
	},
];

export const mailFolderFieldsDescription: INodeProperties[] = [
	{
		displayName: 'Name',
		name: 'name',
		type: 'string',
		required: true,
		default: '',
		placeholder: 'z. B. Bestellungen',
		displayOptions: show(R, ['create']),
		description: 'Höchstens 40 Zeichen, ohne Schrägstrich',
	},
	{
		displayName: 'Ordner',
		name: 'folder',
		type: 'options',
		typeOptions: { loadOptionsMethod: 'getMailFolders' },
		required: true,
		default: '',
		displayOptions: show(R, ['delete']),
		description:
			'INBOX, ARCHIVE und SENT lassen sich nicht löschen; per Ausdruck auch Name oder ID des Ordners',
	},
];
