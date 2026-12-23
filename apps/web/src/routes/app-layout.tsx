import { Outlet, redirect } from 'react-router';
import type { Route } from './+types/app-layout';
import { seo } from '@/lib/seo';
import { requireAuth } from '@/lib/require-auth';
import { WorkspaceProvider } from '@/components/workspace-provider';
import { SiteShell } from '@/components/site-shell';
import pb from '@/lib/pocketbase-client';

export function meta({ matches, location }: Route.MetaArgs) {
	return seo({ matches, location }, {
		title: 'CCB São José do Rio Preto',
		description: 'Gestão musical congregacional da CCB São José do Rio Preto.',
	});
}

export async function clientLoader() {
	const user = requireAuth('/login');
	// The JWT can pass the client-side `isValid` check (not expired as a token)
	// while PocketBase still rejects it — e.g. after an instance/secret reset,
	// when the stored token no longer matches any auth record. That surfaces as
	// every authenticated request arriving with `auth:""`, which makes the
	// workspace sync try to create a record the user already owns and fail with
	// "create rule failure". Validate the session server-side once on load: if
	// the token is rejected, clear the stale session and send the user to login.
	try {
		await pb.collection('users').authRefresh();
	} catch (err) {
		const status = (err as { status?: number })?.status;
		if (status === 401) {
			pb.authStore.clear();
			throw redirect('/login');
		}
		// Transient network errors fall through — keep the existing session and
		// let the workspace provider retry normally.
	}
	return { user: pb.authStore.record ?? user };
}
clientLoader.hydrate = true as const;

export function HydrateFallback() {
	return <div className="auth-loading" aria-hidden="true" />;
}

export default function AppLayout() {
	return (
		<WorkspaceProvider>
			<SiteShell>
				<Outlet />
			</SiteShell>
		</WorkspaceProvider>
	);
}
