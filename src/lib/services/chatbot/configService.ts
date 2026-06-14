import { createAdminSupabaseClient } from '$lib/supabase/admin';
import { logAdminActivity } from '$lib/services/adminLogService';

export const CHATBOT_MODEL = 'gemma-4-26b-a4b-it';

export interface ChatbotPrompt {
	id: string;
	name: string;
	prompt_text: string;
	model_name: string;
	is_active: boolean;
	created_by: string | null;
	created_at: string;
	updated_at: string;
}

export interface ChatbotKnowledgeEntry {
	id: string;
	title: string;
	content: string;
	tags: string[];
	is_active: boolean;
	created_by: string | null;
	created_at: string;
	updated_at: string;
}

export interface ActiveChatbotConfig {
	prompt: ChatbotPrompt;
	knowledge: ChatbotKnowledgeEntry[];
}

const DEFAULT_PROMPT: ChatbotPrompt = {
	id: 'default',
	name: 'Default Batik HM Akmal Assistant',
	prompt_text:
		'You are the Batik HM Akmal product assistant. Answer in Indonesian, use only approved catalog, store, and knowledge document facts, and tell customers when stock must be confirmed by admin.',
	model_name: CHATBOT_MODEL,
	is_active: true,
	created_by: null,
	created_at: new Date(0).toISOString(),
	updated_at: new Date(0).toISOString()
};

export function parseTags(value: string): string[] {
	return value
		.split(',')
		.map((tag) => tag.trim().toLowerCase())
		.filter(Boolean);
}

export async function getActiveChatbotConfig(): Promise<ActiveChatbotConfig> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return { prompt: DEFAULT_PROMPT, knowledge: [] };
	}

	const [{ data: prompt }, { data: knowledge }] = await Promise.all([
		supabase
			.from('chatbot_prompts')
			.select('id,name,prompt_text,model_name,is_active,created_by,created_at,updated_at')
			.eq('is_active', true)
			.maybeSingle(),
		supabase
			.from('chatbot_knowledge_base')
			.select('id,title,content,tags,is_active,created_by,created_at,updated_at')
			.eq('is_active', true)
			.order('created_at', { ascending: false })
			.limit(20)
	]);

	return {
		prompt: (prompt as ChatbotPrompt | null) ?? DEFAULT_PROMPT,
		knowledge: (knowledge as ChatbotKnowledgeEntry[] | null) ?? []
	};
}

export async function getAdminChatbotConfig(): Promise<{
	prompts: ChatbotPrompt[];
	activePrompt: ChatbotPrompt;
	knowledge: ChatbotKnowledgeEntry[];
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) return { prompts: [DEFAULT_PROMPT], activePrompt: DEFAULT_PROMPT, knowledge: [] };

	const [{ data: prompts }, { data: knowledge }] = await Promise.all([
		supabase
			.from('chatbot_prompts')
			.select('id,name,prompt_text,model_name,is_active,created_by,created_at,updated_at')
			.order('created_at', { ascending: false }),
		supabase
			.from('chatbot_knowledge_base')
			.select('id,title,content,tags,is_active,created_by,created_at,updated_at')
			.order('created_at', { ascending: false })
	]);

	const promptList = (prompts as ChatbotPrompt[] | null) ?? [];

	return {
		prompts: promptList,
		activePrompt: promptList.find((prompt) => prompt.is_active) ?? promptList[0] ?? DEFAULT_PROMPT,
		knowledge: (knowledge as ChatbotKnowledgeEntry[] | null) ?? []
	};
}

export async function saveSystemPrompt(input: {
	actorId: string | null;
	promptId?: string | null;
	promptText: string;
}): Promise<{ success: boolean; message: string }> {
	const supabase = createAdminSupabaseClient();
	if (!supabase) return { success: false, message: 'Supabase admin client belum dikonfigurasi.' };

	const promptId = input.promptId && input.promptId !== DEFAULT_PROMPT.id ? input.promptId : null;
	const payload = {
		name: 'System Prompt',
		prompt_text: input.promptText,
		model_name: CHATBOT_MODEL,
		is_active: true,
		created_by: input.actorId
	};

	if (promptId) {
		const deactivate = await supabase
			.from('chatbot_prompts')
			.update({ is_active: false })
			.eq('is_active', true)
			.neq('id', promptId);

		if (deactivate.error) return { success: false, message: deactivate.error.message };

		const { error } = await supabase
			.from('chatbot_prompts')
			.update({
				name: payload.name,
				prompt_text: payload.prompt_text,
				model_name: payload.model_name,
				is_active: true
			})
			.eq('id', promptId);

		if (error) return { success: false, message: error.message };

		await logAdminActivity({
			actorId: input.actorId,
			action: 'update',
			entityType: 'chatbot_prompt',
			entityId: promptId,
			metadata: { mode: 'system_prompt' }
		});

		return { success: true, message: 'System prompt berhasil diperbarui.' };
	}

	const deactivate = await supabase.from('chatbot_prompts').update({ is_active: false }).eq('is_active', true);
	if (deactivate.error) return { success: false, message: deactivate.error.message };

	const { data, error } = await supabase
		.from('chatbot_prompts')
		.insert(payload)
		.select('id')
		.single();

	if (error || !data) return { success: false, message: error?.message ?? 'System prompt gagal disimpan.' };

	await logAdminActivity({
		actorId: input.actorId,
		action: 'create',
		entityType: 'chatbot_prompt',
		entityId: data.id,
		metadata: { mode: 'system_prompt' }
	});

	return { success: true, message: 'System prompt berhasil disimpan.' };
}

export async function createKnowledgeEntry(input: {
	actorId: string | null;
	title: string;
	content: string;
	tags: string[];
	isActive: boolean;
}): Promise<{ success: boolean; message: string }> {
	const supabase = createAdminSupabaseClient();
	if (!supabase) return { success: false, message: 'Supabase admin client belum dikonfigurasi.' };

	const { data, error } = await supabase
		.from('chatbot_knowledge_base')
		.insert({
			title: input.title,
			content: input.content,
			tags: input.tags,
			is_active: input.isActive,
			created_by: input.actorId
		})
		.select('id')
		.single();

	if (error || !data) return { success: false, message: error?.message ?? 'Dokumen knowledge gagal dibuat.' };

	await logAdminActivity({
		actorId: input.actorId,
		action: 'create',
		entityType: 'chatbot_knowledge_base',
		entityId: data.id,
		metadata: { title: input.title, tags: input.tags }
	});

	return { success: true, message: 'Dokumen knowledge berhasil ditambahkan.' };
}

export async function updateKnowledgeEntry(input: {
	actorId: string | null;
	id: string;
	title: string;
	content: string;
	tags: string[];
	isActive: boolean;
}): Promise<{ success: boolean; message: string }> {
	const supabase = createAdminSupabaseClient();
	if (!supabase) return { success: false, message: 'Supabase admin client belum dikonfigurasi.' };

	const { error } = await supabase
		.from('chatbot_knowledge_base')
		.update({
			title: input.title,
			content: input.content,
			tags: input.tags,
			is_active: input.isActive
		})
		.eq('id', input.id);

	if (error) return { success: false, message: error.message };

	await logAdminActivity({
		actorId: input.actorId,
		action: 'update',
		entityType: 'chatbot_knowledge_base',
		entityId: input.id,
		metadata: { title: input.title, tags: input.tags, isActive: input.isActive }
	});

	return { success: true, message: 'Dokumen knowledge berhasil diperbarui.' };
}

export async function deleteKnowledgeEntry(input: {
	actorId: string | null;
	id: string;
}): Promise<{ success: boolean; message: string }> {
	const supabase = createAdminSupabaseClient();
	if (!supabase) return { success: false, message: 'Supabase admin client belum dikonfigurasi.' };

	const { error } = await supabase.from('chatbot_knowledge_base').delete().eq('id', input.id);

	if (error) return { success: false, message: error.message };

	await logAdminActivity({
		actorId: input.actorId,
		action: 'delete',
		entityType: 'chatbot_knowledge_base',
		entityId: input.id
	});

	return { success: true, message: 'Dokumen knowledge berhasil dihapus.' };
}
