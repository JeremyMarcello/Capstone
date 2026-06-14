import { loadAuthFromCookies } from '$lib/server/auth';
import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.auth = await loadAuthFromCookies(event.cookies);
	return resolve(event);
};
