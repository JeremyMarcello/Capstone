import { clearAuthCookies } from '$lib/server/auth';
import { redirect } from '@sveltejs/kit';

export const POST = async ({ cookies }) => {
	clearAuthCookies(cookies);
	throw redirect(303, '/');
};

export const GET = async ({ cookies }) => {
	clearAuthCookies(cookies);
	throw redirect(303, '/');
};
