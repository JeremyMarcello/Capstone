import { toPublicAuthState } from '$lib/server/auth';

export const load = async ({ locals }) => {
	return {
		auth: toPublicAuthState(locals.auth)
	};
};
