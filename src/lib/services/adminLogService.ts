import { createAdminSupabaseClient } from '$lib/supabase/admin';

export interface AdminActivityLog {
	id: string;
	actor_id: string | null;
	action: string;
	entity_type: string;
	entity_id: string | null;
	metadata: Record<string, unknown>;
	created_at: string;
}

export async function logAdminActivity(input: {
	actorId: string | null;
	action: string;
	entityType: string;
	entityId?: string | null;
	metadata?: Record<string, unknown>;
}) {
	const supabase = createAdminSupabaseClient();
	if (!supabase) return;

	await supabase.from('admin_activity_logs').insert({
		actor_id: input.actorId,
		action: input.action,
		entity_type: input.entityType,
		entity_id: input.entityId ?? null,
		metadata: input.metadata ?? {}
	});
}

export async function getAdminActivityLogs(limit = 100): Promise<AdminActivityLog[]> {
	const supabase = createAdminSupabaseClient();
	if (!supabase) return [];

	const { data, error } = await supabase
		.from('admin_activity_logs')
		.select('id,actor_id,action,entity_type,entity_id,metadata,created_at')
		.order('created_at', { ascending: false })
		.limit(limit);

	if (error || !data) return [];
	return data as AdminActivityLog[];
}
