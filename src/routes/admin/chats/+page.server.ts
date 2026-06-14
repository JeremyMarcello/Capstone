import { requireAdmin } from '$lib/server/admin';
import { getAdminChatSessions } from '$lib/services/chatbot/persistence';

export const load = async ({ locals }) => {
	requireAdmin(locals.auth);

	const chatSessions = await getAdminChatSessions();

	return {
		chatSessions
	};
};
