import { fail } from '@sveltejs/kit';
import { getAdminActorId, getString, requireAdmin } from '$lib/server/admin';
import {
	createKnowledgeEntry,
	deleteKnowledgeEntry,
	getAdminChatbotConfig,
	parseTags,
	saveSystemPrompt as saveSystemPromptConfig,
	updateKnowledgeEntry
} from '$lib/services/chatbot/configService';

export const load = async ({ locals }) => {
	requireAdmin(locals.auth);

	return getAdminChatbotConfig();
};

export const actions = {
	saveSystemPrompt: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const promptId = getString(formData, 'prompt_id');
		const promptText = getString(formData, 'prompt_text');

		if (!promptText) {
			return fail(400, { message: 'Isi system prompt wajib diisi.' });
		}

		const result = await saveSystemPromptConfig({
			actorId: getAdminActorId(locals.auth),
			promptId,
			promptText
		});

		if (!result.success) return fail(400, { message: result.message });
		return { message: result.message };
	},

	createKnowledge: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const title = getString(formData, 'title');
		const content = getString(formData, 'content');

		if (!title || !content) {
			return fail(400, { message: 'Judul dan isi dokumen knowledge wajib diisi.' });
		}

		const result = await createKnowledgeEntry({
			actorId: getAdminActorId(locals.auth),
			title,
			content,
			tags: parseTags(getString(formData, 'tags')),
			isActive: formData.get('is_active') === 'on'
		});

		if (!result.success) return fail(400, { message: result.message });
		return { message: result.message };
	},

	updateKnowledge: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const id = getString(formData, 'id');
		const title = getString(formData, 'title');
		const content = getString(formData, 'content');

		if (!id || !title || !content) {
			return fail(400, { message: 'Data dokumen knowledge tidak lengkap.' });
		}

		const result = await updateKnowledgeEntry({
			actorId: getAdminActorId(locals.auth),
			id,
			title,
			content,
			tags: parseTags(getString(formData, 'tags')),
			isActive: formData.get('is_active') === 'on'
		});

		if (!result.success) return fail(400, { message: result.message });
		return { message: result.message };
	},

	deleteKnowledge: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const id = getString(formData, 'id');

		if (!id) {
			return fail(400, { message: 'ID dokumen knowledge tidak ditemukan.' });
		}

		const result = await deleteKnowledgeEntry({
			actorId: getAdminActorId(locals.auth),
			id
		});

		if (!result.success) return fail(400, { message: result.message });
		return { message: result.message };
	}
};
