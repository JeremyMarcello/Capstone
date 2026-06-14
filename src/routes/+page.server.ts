import { getCompanySettings, getServices } from '$lib/services/companyService';
import { getPublicProducts } from '$lib/services/inventoryService';
import { fail, redirect } from '@sveltejs/kit';
import {
	getRedirectPath,
	normalizeUsername,
	registerCustomer,
	setAuthCookies,
	signInWithIdentifier
} from '$lib/server/auth';
import type { CompanyProfileData, ServiceData } from '$lib/types/product-table';

export const load = async ({ locals, url }) => {
	const [companySettings, products, serviceItems] = await Promise.all([
		getCompanySettings(),
		getPublicProducts(),
		getServices()
	]);

	const chatProductCode = url.searchParams.get('chat') === '1' ? url.searchParams.get('productCode') : null;

	const chatProduct = chatProductCode
		? products.find((product) => product.product_code === chatProductCode) ?? null
		: null;

	const company: CompanyProfileData = {
		business_name: companySettings.businessName,
		subtitle: 'Batik Cap Pekalongan untuk kebutuhan kain, jahit, dan seragam',
		profile: companySettings.description,
		address: companySettings.address,
		whatsapp_number: companySettings.whatsappNumber,
		operation_hours: companySettings.operationHours,
		maps_url: companySettings.googleMapsLink
	};

	const services: ServiceData[] = serviceItems.map((service) => ({
		id: service.id,
		title: service.title,
		description: service.description
	}));

	return {
		company,
		products,
		services,
		chatProduct
	};
};

export const actions = {
	login: async ({ request, cookies, url }) => {
		const formData = await request.formData();
		const identifier = String(formData.get('identifier') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = getRedirectPath(String(formData.get('redirectTo') ?? url.searchParams.get('redirectTo') ?? '/'));

		if (!identifier || !password) {
			return fail(400, {
				intent: 'login',
				message: 'Email/username dan password wajib diisi.',
				identifier,
				redirectTo
			});
		}

		const result = await signInWithIdentifier({ identifier, password });

		if (!result.success || !result.session) {
			return fail(401, {
				intent: 'login',
				message: result.message,
				identifier,
				redirectTo
			});
		}

		setAuthCookies(cookies, result.session);
		throw redirect(303, redirectTo);
	},

	register: async ({ request, cookies, url }) => {
		const formData = await request.formData();
		const fullName = String(formData.get('fullName') ?? '').trim();
		const username = normalizeUsername(String(formData.get('username') ?? ''));
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const whatsappNumber = String(formData.get('whatsappNumber') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const redirectTo = getRedirectPath(String(formData.get('redirectTo') ?? url.searchParams.get('redirectTo') ?? '/'));

		if (!fullName || !username || !email || !password) {
			return fail(400, {
				intent: 'register',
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
				intent: 'register',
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
				intent: 'register',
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
				intent: 'register',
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
