import { redirect } from '@sveltejs/kit';
import { clearAuthCookies } from '$lib/server/auth';

export const POST = async ({ cookies }) => {
	clearAuthCookies(cookies);

	throw redirect(303, '/admin/login');
};

export const GET = async ({ cookies }) => {
	clearAuthCookies(cookies);

	throw redirect(303, '/admin/login');
};
