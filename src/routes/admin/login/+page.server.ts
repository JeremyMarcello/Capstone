import { fail, redirect } from '@sveltejs/kit';
import { isStaffRole, setAuthCookies, signInWithIdentifier } from '$lib/server/auth';

export const load = async ({ locals }) => {
	if (locals.auth && isStaffRole(locals.auth.profile.role)) {
		throw redirect(303, '/admin');
	}
};

export const actions = {
	default: async ({ request, cookies }) => {
		const formData = await request.formData();
		const identifier = String(formData.get('identifier') ?? '').trim();
		const password = String(formData.get('password') ?? '');

		if (!identifier || !password) {
			return fail(400, {
				message: 'Email/username dan password wajib diisi.',
				identifier
			});
		}

		const result = await signInWithIdentifier({ identifier, password });

		if (!result.success || !result.session || !result.auth) {
			return fail(401, {
				message: result.message,
				identifier
			});
		}

		if (!isStaffRole(result.auth.profile.role)) {
			return fail(403, {
				message: 'Akun ini tidak memiliki akses admin.',
				identifier
			});
		}

		setAuthCookies(cookies, result.session);
		throw redirect(303, '/admin');
	}
};
