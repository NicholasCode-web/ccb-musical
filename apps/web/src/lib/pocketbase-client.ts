import PocketBase from 'pocketbase';

/**
 * Public PocketBase URL. In production, /pb is reverse-proxied to the PocketBase
 * service by Caddy, keeping the browser and API on the same domain.
 * For local development, set VITE_POCKETBASE_URL=http://127.0.0.1:8090.
 */
export const POCKETBASE_API_URL =
  import.meta.env.VITE_POCKETBASE_URL || (import.meta.env.DEV ? 'http://127.0.0.1:8090' : '/pb');

export const pocketbaseClient = new PocketBase(POCKETBASE_API_URL);
export default pocketbaseClient;
