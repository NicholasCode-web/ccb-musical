/**
 * Color palette themes for the app shell. The active theme is persisted per
 * user: it is saved on the signed-in user's PocketBase record (so it follows
 * the account across devices) and mirrored to localStorage as an instant
 * cache so the palette applies before hydration. Changing the palette only
 * ever affects the current user's own account/device.
 */

import pb from '@/lib/pocketbase-client';

export type ThemeId =
	| 'marrom'
	| 'azul'
	| 'rosa'
	| 'roxo'
	| 'vermelho'
	| 'escuro'
	| 'verde';

export type ThemeDef = {
	id: ThemeId;
	label: string;
	/** A representative swatch color (CSS) for the picker. */
	swatch: string;
};

export const THEMES: ThemeDef[] = [
	{ id: 'marrom', label: 'Marrom', swatch: '#584637' },
	{ id: 'azul', label: 'Azul', swatch: '#3a4a5c' },
	{ id: 'rosa', label: 'Rosa', swatch: '#b05a78' },
	{ id: 'roxo', label: 'Roxo', swatch: '#5a4a78' },
	{ id: 'vermelho', label: 'Vermelho', swatch: '#9c4640' },
	{ id: 'escuro', label: 'Escuro c/ azul', swatch: '#1a2330' },
	{ id: 'verde', label: 'Verde', swatch: '#3f6b4f' },
];

const STORAGE_KEY = 'ccbp-theme';

function isThemeId(v: unknown): v is ThemeId {
	return typeof v === 'string' && THEMES.some((t) => t.id === v);
}

export function getStoredTheme(): ThemeId {
	if (typeof window === 'undefined') return 'marrom';
	const v = window.localStorage.getItem(STORAGE_KEY);
	return isThemeId(v) ? v : 'marrom';
}

export function applyTheme(id: ThemeId) {
	if (typeof document === 'undefined') return;
	document.documentElement.dataset.theme = id;
}

/**
 * Mirror the chosen theme to localStorage (instant cache) and apply it.
 * Does NOT touch other users — this is the current device only.
 */
export function setThemeLocal(id: ThemeId) {
	if (typeof window !== 'undefined') window.localStorage.setItem(STORAGE_KEY, id);
	applyTheme(id);
}

/**
 * Persist the chosen theme to the signed-in user's PocketBase record so the
 * preference follows the account across devices. Falls back silently to the
 * local cache if the request fails. Only the caller's own record is updated.
 */
export async function saveThemeToUser(id: ThemeId) {
	setThemeLocal(id);
	try {
		if (!pb.authStore.record) return;
		const updated = await pb.collection('users').update(pb.authStore.record.id, { theme: id });
		// Refresh the in-memory auth record so remounts read the fresh value
		// instead of a stale theme overriding the local cache.
		pb.authStore.save(pb.authStore.token, updated);
	} catch {
		/* local cache is enough */
	}
}

/**
 * Read the theme saved on the signed-in user's record and mirror it to the
 * local cache + apply it. Used right after login/hydration so a returning
 * user sees their own palette regardless of the device they sign in on.
 */
export function syncThemeFromUser(record: unknown): ThemeId {
	const rec = record as Record<string, unknown> | null | undefined;
	const fromUser = rec ? rec.theme : undefined;
	const id = isThemeId(fromUser) ? fromUser : getStoredTheme();
	setThemeLocal(id);
	return id;
}
