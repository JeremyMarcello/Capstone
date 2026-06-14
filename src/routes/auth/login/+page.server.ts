import { fail, redirect } from '@sveltejs/kit';
import { getRedirectPath, setAuthCookies, signInWithIdentifier } from '$lib/server/auth';

export const load = async ({ locals, url }) => {
	const redirectTo = getRedirectPath(url.searchParams.get('redirectTo'), '/');

	if (locals.auth) {
		throw redirect(303, redirectTo);
	}

	if (url.searchParams.get('fallback') !== '1') {
		throw redirect(303, `/?auth=login&redirectTo=${encodeURIComponent(redirectTo)}`);
	}

	return { redirectTo };
};

export const actions = {
	default: async ({ request, cookies, url }) => {
		const formData = await request.formData();
		const identifier = String(formData.get('identifier') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = getRedirectPath(String(formData.get('redirectTo') ?? url.searchParams.get('redirectTo') ?? '/'));

		if (!identifier || !password) {
			return fail(400, {
				message: 'Email/username dan password wajib diisi.',
				identifier,
				redirectTo
			});
		}

		const result = await signInWithIdentifier({ identifier, password });

		if (!result.success || !result.session) {
			return fail(401, {
				message: result.message,
				identifier,
				redirectTo
			});
		}

		setAuthCookies(cookies, result.session);
		throw redirect(303, redirectTo);
	}
};
