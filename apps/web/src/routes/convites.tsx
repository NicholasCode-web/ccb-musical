import type { Route } from './+types/convites';
import { seo } from '@/lib/seo';
import { InviteWorkspace } from '@/components/convites/invite-workspace';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'Convites | Luz da Esperança',
		description: 'Gere artes de convite para as aulas e ensaios da Comum Luz da Esperança e compartilhe com seus alunos.',
	});
}

export default function ConvitesPage() {
	return <InviteWorkspace />;
}
