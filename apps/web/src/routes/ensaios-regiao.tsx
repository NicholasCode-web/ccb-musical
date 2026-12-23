import type { Route } from './+types/ensaios-regiao';
import { seo } from '@/lib/seo';
import { RegionalRehearsalsWorkspace } from '@/components/ensaios-regiao/regional-rehearsals-workspace';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Ensaios da Região | CCB São José do Rio Preto',
		description: 'Calendário mensal dos ensaios e dias fixos de cada comum da região.',
	});
}

export default function EnsaiosRegiaoPage() {
	return <RegionalRehearsalsWorkspace />;
}
