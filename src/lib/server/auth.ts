import { dev } from '$app/environment';
import { createAdminSupabaseClient } from '$lib/supabase/admin';
import { env as publicEnv } from '$env/dynamic/public';
import type { Cookies } from '@sveltejs/kit';
import { createClient, type Session, type User } from '@supabase/supabase-js';

const ACCESS_COOKIE = 'bhma_access_token';
const REFRESH_COOKIE = 'bhma_refresh_token';

export type UserRole = 'user' | 'admin' | 'owner';

export interface AppProfile {
	id: string;
	email: string;
	username: string;
	fullName: string;
	whatsappNumber: string | null;
	role: UserRole;
}

export interface AuthLocals {
	user: User;
	profile: AppProfile;
}

export interface PublicAuthState {
	userId: string;
	email: string;
	username: string;
	fullName: string;
	role: UserRole;
}

function createAuthClient() {
	const supabaseUrl = publicEnv.PUBLIC_SUPABASE_URL;
	const supabaseAnonKey = publicEnv.PUBLIC_SUPABASE_ANON_KEY;

	if (!supabaseUrl || !supabaseAnonKey) return null;

	return createClient(supabaseUrl, supabaseAnonKey, {
		auth: {
			persistSession: false,
			autoRefreshToken: false
		}
	});
}

function normalizeEmail(email: string): string {
	return email.trim().toLowerCase();
}

export function normalizeUsername(username: string): string {
	return username.trim().toLowerCase().replace(/[^a-z0-9_.-]/g, '');
}

export function isStaffRole(role: string | null | undefined): role is 'admin' | 'owner' {
	return role === 'admin' || role === 'owner';
}

export function toPublicAuthState(auth: AuthLocals | null): PublicAuthState | null {
	if (!auth) return null;

	return {
		userId: auth.user.id,
		email: auth.profile.email,
		username: auth.profile.username,
		fullName: auth.profile.fullName,
		role: auth.profile.role
	};
}

export function getRedirectPath(value: string | null | undefined, fallback = '/'): string {
	if (!value || !value.startsWith('/') || value.startsWith('//')) return fallback;
	return value;
}

export function setAuthCookies(cookies: Cookies, session: Session) {
	const options = {
		path: '/',
		httpOnly: true,
		sameSite: 'lax' as const,
		secure: !dev
	};

	cookies.set(ACCESS_COOKIE, session.access_token, {
		...options,
		maxAge: session.expires_in ?? 60 * 60
	});

	cookies.set(REFRESH_COOKIE, session.refresh_token, {
		...options,
		maxAge: 60 * 60 * 24 * 30
	});
}

export function clearAuthCookies(cookies: Cookies) {
	cookies.delete(ACCESS_COOKIE, { path: '/' });
	cookies.delete(REFRESH_COOKIE, { path: '/' });
}

async function getProfileByUser(user: User): Promise<AppProfile | null> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) return null;

	const { data, error } = await supabase
		.from('profiles')
		.select('id,email,username,full_name,whatsapp_number,role')
		.eq('id', user.id)
		.maybeSingle();

	if (error || !data) {
		return null;
	}

	return {
		id: data.id,
		email: data.email ?? user.email ?? '',
		username: data.username ?? '',
		fullName: data.full_name ?? data.username ?? user.email ?? 'User',
		whatsappNumber: data.whatsapp_number ?? null,
		role: (data.role ?? 'user') as UserRole
	};
}

export async function loadAuthFromCookies(cookies: Cookies): Promise<AuthLocals | null> {
	const accessToken = cookies.get(ACCESS_COOKIE);
	const refreshToken = cookies.get(REFRESH_COOKIE);
	const supabase = createAuthClient();

	if (!accessToken || !supabase) return null;

	let user: User | null = null;
	const userResult = await supabase.auth.getUser(accessToken);

	if (userResult.data.user && !userResult.error) {
		user = userResult.data.user;
	} else if (refreshToken) {
		const refreshed = await supabase.auth.refreshSession({ refresh_token: refreshToken });

		if (refreshed.data.session && refreshed.data.user && !refreshed.error) {
			setAuthCookies(cookies, refreshed.data.session);
			user = refreshed.data.user;
		}
	}

	if (!user) {
		clearAuthCookies(cookies);
		return null;
	}

	const profile = await getProfileByUser(user);

	if (!profile) {
		clearAuthCookies(cookies);
		return null;
	}

	return { user, profile };
}

export async function resolveEmailFromIdentifier(identifier: string): Promise<string | null> {
	const normalized = identifier.trim().toLowerCase();

	if (!normalized) return null;
	if (normalized.includes('@')) return normalizeEmail(normalized);

	const supabase = createAdminSupabaseClient();
	if (!supabase) return null;

	const { data, error } = await supabase
		.from('profiles')
		.select('email')
		.eq('username', normalizeUsername(normalized))
		.maybeSingle();

	if (error || !data?.email) return null;
	return data.email;
}

export async function signInWithIdentifier(params: {
	identifier: string;
	password: string;
}): Promise<{ success: boolean; message: string; session: Session | null; auth: AuthLocals | null }> {
	const supabase = createAuthClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase client belum dikonfigurasi.',
			session: null,
			auth: null
		};
	}

	const email = await resolveEmailFromIdentifier(params.identifier);

	if (!email) {
		return { success: false, message: 'Akun tidak ditemukan.', session: null, auth: null };
	}

	const { data, error } = await supabase.auth.signInWithPassword({
		email,
		password: params.password
	});

	if (error || !data.session || !data.user) {
		return {
			success: false,
			message: error?.message ?? 'Login gagal.',
			session: null,
			auth: null
		};
	}

	const profile = await getProfileByUser(data.user);

	if (!profile) {
		return {
			success: false,
			message: 'Profil pengguna belum tersedia.',
			session: null,
			auth: null
		};
	}

	return {
		success: true,
		message: 'Login berhasil.',
		session: data.session,
		auth: { user: data.user, profile }
	};
}

export async function registerCustomer(params: {
	email: string;
	username: string;
	password: string;
	fullName: string;
	whatsappNumber?: string | null;
}): Promise<{ success: boolean; message: string; session: Session | null; auth: AuthLocals | null }> {
	const admin = createAdminSupabaseClient();

	if (!admin) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.',
			session: null,
			auth: null
		};
	}

	const email = normalizeEmail(params.email);
	const username = normalizeUsername(params.username);

	const { data: existing } = await admin
		.from('profiles')
		.select('id')
		.or(`email.eq.${email},username.eq.${username}`)
		.limit(1);

	if (existing && existing.length > 0) {
		return {
			success: false,
			message: 'Email atau username sudah digunakan.',
			session: null,
			auth: null
		};
	}

	const created = await admin.auth.admin.createUser({
		email,
		password: params.password,
		email_confirm: true
	});

	if (created.error || !created.data.user) {
		return {
			success: false,
			message: created.error?.message ?? 'Registrasi gagal.',
			session: null,
			auth: null
		};
	}

	const { error: profileError } = await admin.from('profiles').upsert(
		{
			id: created.data.user.id,
			email,
			username,
			full_name: params.fullName.trim(),
			whatsapp_number: params.whatsappNumber?.trim() || null,
			role: 'user'
		},
		{ onConflict: 'id' }
	);

	if (profileError) {
		await admin.auth.admin.deleteUser(created.data.user.id);
		return {
			success: false,
			message: profileError.message,
			session: null,
			auth: null
		};
	}

	return signInWithIdentifier({ identifier: email, password: params.password });
}
