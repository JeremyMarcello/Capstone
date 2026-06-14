import { redirect } from '@sveltejs/kit';
import { isStaffRole, type AuthLocals } from '$lib/server/auth';

export function requireAdmin(auth: AuthLocals | null) {
	if (!auth || !isStaffRole(auth.profile.role)) {
		throw redirect(303, '/admin/login');
	}
}

export function getAdminActorId(auth: AuthLocals | null): string | null {
	return auth?.profile.id ?? null;
}

export function getString(formData: FormData, key: string): string {
	return String(formData.get(key) ?? '').trim();
}

export function getNumber(formData: FormData, key: string): number {
	const raw = getString(formData, key);
	const value = Number(raw);

	if (!Number.isFinite(value)) {
		return 0;
	}

	return value;
}

export function getNullableNumber(formData: FormData, key: string): number | null {
	const raw = getString(formData, key);

	if (raw === '') {
		return null;
	}

	const value = Number(raw);

	if (!Number.isFinite(value)) {
		return null;
	}

	return value;
}

export type AdminCapType = 'cap_1_warna' | 'cap_2_warna';

export function parseCapType(value: string): AdminCapType | null {
	if (value === 'cap_1_warna' || value === 'cap_2_warna') {
		return value;
	}

	return null;
}
