import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

/**
 * Zugang zu einem Unternehmen (Mandanten) im ERP-Simulator.
 * Der API-Key steht im Dashboard des Unternehmens und wird im Header X-API-Key gesendet.
 */
export class ErpSimulatorApi implements ICredentialType {
	name = 'erpSimulatorApi';

	displayName = 'ERP-Simulator API';

	icon: Icon = {
		light: 'file:../icons/erp-simulator.svg',
		dark: 'file:../icons/erp-simulator.dark.svg',
	};

	documentationUrl = 'https://github.com/Lauff-HS-Mainz/erp-simulator-n8n#zugangsdaten';

	properties: INodeProperties[] = [
		{
			displayName: 'API-Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'API-Key des Unternehmens; steht im ERP-Simulator im Dashboard des Unternehmens',
		},
		{
			displayName: 'Adresse des ERP-Simulators',
			name: 'baseUrl',
			type: 'string',
			default: 'https://app.erp-simulator.de',
			required: true,
			description: 'Nur ändern, wenn Sie eine eigene Instanz des Simulators verwenden',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '={{$credentials.baseUrl.replace(/\\/+$/, "")}}',
			url: '/api/tenant',
			method: 'GET',
		},
	};
}
