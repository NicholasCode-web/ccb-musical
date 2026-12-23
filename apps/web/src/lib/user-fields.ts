import type { BaseAuthStore } from 'pocketbase';

type UserRecord = BaseAuthStore['record'];

/**
 * Read a string field from the signed-in user. The PocketBase auth store
 * restores the record from localStorage as a plain JSON object (no `.get()`
 * method), while a fresh `authWithPassword` returns a real RecordModel that
 * supports both `.get()` and direct property access. Direct property access
 * works in both cases, so prefer it.
 */
export function userField(user: UserRecord, field: string): string {
	if (!user) return '';
	const value = (user as Record<string, unknown>)[field];
	if (value == null) return '';
	return String(value);
}

export function userId(user: UserRecord): string {
	return userField(user, 'id');
}
