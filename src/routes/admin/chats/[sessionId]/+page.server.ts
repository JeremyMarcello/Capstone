import { fail, redirect } from '@sveltejs/kit';
import { getAdminActorId, requireAdmin } from '$lib/server/admin';
import { logAdminActivity } from '$lib/services/adminLogService';
import {
	getAdminChatThread,
	insertAdminChatReply,
	updateChatSessionStatus,
	type ChatSessionStatus
} from '$lib/services/chatbot/persistence';

function getString(formData: FormData, key: string): string {
	return String(formData.get(key) ?? '').trim();
}

function parseStatus(value: string): ChatSessionStatus | null {
	if (value === 'open' || value === 'pending' || value === 'closed') {
		return value;
	}

	return null;
}

export const load = async ({ locals, params }) => {
	requireAdmin(locals.auth);

	const thread = await getAdminChatThread(params.sessionId);

	if (!thread.session) {
		throw redirect(303, '/admin#chat');
	}

	return thread;
};

export const actions = {
	reply: async ({ request, locals, params }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const message = getString(formData, 'message');

		const result = await insertAdminChatReply({
			sessionId: params.sessionId,
			message
		});

		if (!result.success) {
			return fail(400, {
				message: result.message
			});
		}

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'reply',
			entityType: 'chat_session',
			entityId: params.sessionId
		});

		return {
			message: result.message
		};
	},

	updateStatus: async ({ request, locals, params }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const status = parseStatus(getString(formData, 'status'));

		if (!status) {
			return fail(400, {
				message: 'Status tidak valid.'
			});
		}

		const result = await updateChatSessionStatus({
			sessionId: params.sessionId,
			status
		});

		if (!result.success) {
			return fail(400, {
				message: result.message
			});
		}

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'update_status',
			entityType: 'chat_session',
			entityId: params.sessionId,
			metadata: { status }
		});

		return {
			message: result.message
		};
	}
};
