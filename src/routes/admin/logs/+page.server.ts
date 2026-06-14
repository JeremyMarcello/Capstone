import { requireAdmin } from '$lib/server/admin';
import { getAdminActivityLogs } from '$lib/services/adminLogService';

export const load = async ({ locals }) => {
	requireAdmin(locals.auth);

	return {
		logs: await getAdminActivityLogs()
	};
};
