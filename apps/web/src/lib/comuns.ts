export const COMUNS = [
	'Vila Anchieta (Central)',
	'Benjamin Constant (Imperial)',
	'Cidade Jardim',
	'Condomínio de Todos os Santos',
	'Condomínio Estância Alvorada',
	'Condomínio Jardim Navarrete',
	'Condomínio Nossa Senhora Aparecida',
	'Cristo Rei',
	'Distrito de Engenheiro Schmitt',
	'Distrito de Talhado',
	'Eldorado',
	'Estância Bela Vista III',
	'Estância Santa Clara',
	'Estância São Felício',
	'Floresta Park',
	'Jardim Alice',
	'Jardim Braga',
	'Jardim Caetano',
	'Jardim Estrela',
	'Jardim Maquininha',
	'Jardim Maracanã',
	'Jardim São Francisco (Rua Propércio Ferrarezi)',
	'Jardim Urano',
	'Nova Esperança',
	'Parque da Cidadania',
	'Parque das Amoras II',
	'Parque Industrial',
	'Parque Maria Serantes - Lealdade',
	'Parque Residencial da Fraternidade 3',
	'Residencial Luz da Esperança',
	'Residencial Marialda Melo',
	'Solo Sagrado',
	'Vila Toninho',
];

export const ROLES = [
	{ value: 'aluno', label: 'Aluno' },
	{ value: 'musico', label: 'Músico' },
	{ value: 'organista', label: 'Organista' },
	{ value: 'instrutor', label: 'Instrutor' },
	{ value: 'encarregado_orquestra', label: 'Encarregado de Orquestra' },
	{ value: 'encarregado_regional', label: 'Encarregado Regional' },
	{ value: 'administracao', label: 'Administração' },
] as const;

export const ROLE_LABEL: Record<string, string> = {
	aluno: 'Aluno',
	musico: 'Músico',
	organista: 'Organista',
	instrutor: 'Instrutor',
	encarregado_orquestra: 'Encarregado de Orquestra',
	encarregado_regional: 'Encarregado Regional',
	administracao: 'Administração',
};

/** Local roles that manage a comum (level 2). */
export const LOCAL_ROLES = ['instrutor', 'encarregado_orquestra'];
/** Regional/admin roles that see all comuns (level 3). */
export const REGIONAL_ROLES = ['encarregado_regional', 'administracao'];

export function roleLevel(role?: string): 1 | 2 | 3 {
	if (!role) return 1;
	if (REGIONAL_ROLES.includes(role)) return 3;
	if (LOCAL_ROLES.includes(role)) return 2;
	return 1;
}

/** Strip non-digits from a CPF string. */
export function cpfDigits(cpf: string): string {
	return (cpf || '').replace(/\D/g, '');
}

/** Format a digits-only CPF as 000.000.000-00. */
export function maskCpf(value: string): string {
	const d = cpfDigits(value).slice(0, 11);
	return d
		.replace(/(\d{3})(\d)/, '$1.$2')
		.replace(/(\d{3})(\d)/, '$1.$2')
		.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

/** Format a digits-only phone as (00) 00000-0000. */
export function maskPhone(value: string): string {
	const d = (value || '').replace(/\D/g, '').slice(0, 11);
	if (d.length <= 10) {
		return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{4})(\d{1,4})$/, '$1-$2');
	}
	return d.replace(/(\d{2})(\d)/, '($1) $2').replace(/(\d{5})(\d{1,4})$/, '$1-$2');
}
