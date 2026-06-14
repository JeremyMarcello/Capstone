import { fail, redirect } from '@sveltejs/kit';
import { getRedirectPath, normalizeUsername, registerCustomer, setAuthCookies } from '$lib/server/auth';

export const load = async ({ locals, url }) => {
	const redirectTo = getRedirectPath(url.searchParams.get('redirectTo'), '/');

	if (locals.auth) {
		throw redirect(303, redirectTo);
	}

	if (url.searchParams.get('fallback') !== '1') {
		throw redirect(303, `/?auth=register&redirectTo=${encodeURIComponent(redirectTo)}`);
	}

	return { redirectTo };
};

export const actions = {
	default: async ({ request, cookies, url }) => {
		const formData = await request.formData();
		const fullName = String(formData.get('fullName') ?? '').trim();
		const username = normalizeUsername(String(formData.get('username') ?? ''));
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const whatsappNumber = String(formData.get('whatsappNumber') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = getRedirectPath(String(formData.get('redirectTo') ?? url.searchParams.get('redirectTo') ?? '/'));

		if (!fullName || !username || !email || !password) {
			return fail(400, {
				message: 'Nama, username, email, dan password wajib diisi.',
				fullName,
				username,
				email,
				whatsappNumber,
				redirectTo
			});
		}

		if (username.length < 3) {
			return fail(400, {
				message: 'Username minimal 3 karakter.',
				fullName,
				username,
				email,
				whatsappNumber,
				redirectTo
			});
		}

		if (password.length < 8) {
			return fail(400, {
				message: 'Password minimal 8 karakter.',
				fullName,
				username,
				email,
				whatsappNumber,
				redirectTo
			});
		}

		const result = await registerCustomer({
			fullName,
			username,
			email,
			whatsappNumber,
			password
		});

		if (!result.success || !result.session) {
			return fail(400, {
				message: result.message,
				fullName,
				username,
				email,
				whatsappNumber,
				redirectTo
			});
		}

		setAuthCookies(cookies, result.session);
		throw redirect(303, redirectTo);
	}
};
