<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	function formatDate(value: string): string {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '-';
		return date.toLocaleString('id-ID');
	}

	function formatMetadata(value: Record<string, unknown>): string {
		const text = JSON.stringify(value);
		return text === '{}' ? '-' : text;
	}
</script>

<svelte:head>
	<title>Log Aktivitas | Admin Batik HM Akmal</title>
</svelte:head>

<section class="border border-[var(--color-line)] bg-white p-5 shadow-[0_18px_60px_rgba(43,41,38,0.06)] md:p-6">
	<div class="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
		<div>
			<p class="eyebrow">Audit</p>
			<h1 class="font-heading mt-3 text-5xl font-bold leading-none tracking-[-0.04em] text-[var(--color-ink)]">
				Log Aktivitas
			</h1>
			<p class="mt-4 max-w-2xl text-sm leading-7 text-[var(--color-muted)]">
				Catatan perubahan operasional yang dilakukan admin dan owner.
			</p>
		</div>
		<span class="chip">{data.logs.length} log</span>
	</div>

	<div class="mt-6 overflow-x-auto">
		<table class="min-w-full border-separate border-spacing-0 text-left text-sm">
			<thead>
				<tr class="bg-[var(--color-soft-2)] text-[0.68rem] font-black uppercase tracking-[0.16em] text-[var(--color-muted)]">
					<th class="border-y border-l border-[var(--color-line)] px-3 py-3">Waktu</th>
					<th class="border-y border-[var(--color-line)] px-3 py-3">Aksi</th>
					<th class="border-y border-[var(--color-line)] px-3 py-3">Entitas</th>
					<th class="border-y border-[var(--color-line)] px-3 py-3">Actor</th>
					<th class="border-y border-r border-[var(--color-line)] px-3 py-3">Metadata</th>
				</tr>
			</thead>
			<tbody>
				{#each data.logs as log}
					<tr class="align-top">
						<td class="border-b border-l border-[var(--color-line)] px-3 py-3 text-xs text-[var(--color-muted)]">
							{formatDate(log.created_at)}
						</td>
						<td class="border-b border-[var(--color-line)] px-3 py-3 font-bold text-[var(--color-ink)]">{log.action}</td>
						<td class="border-b border-[var(--color-line)] px-3 py-3 text-[var(--color-muted)]">
							{log.entity_type}
							{#if log.entity_id}
								<span class="block font-mono text-xs">{log.entity_id}</span>
							{/if}
						</td>
						<td class="border-b border-[var(--color-line)] px-3 py-3 font-mono text-xs text-[var(--color-muted)]">
							{log.actor_id ?? '-'}
						</td>
						<td class="max-w-md border-b border-r border-[var(--color-line)] px-3 py-3 font-mono text-xs text-[var(--color-muted)]">
							{formatMetadata(log.metadata)}
						</td>
					</tr>
				{:else}
					<tr>
						<td class="border border-[var(--color-line)] bg-[var(--color-soft-2)] px-4 py-5 text-center text-sm text-[var(--color-muted)]" colspan="5">
							Belum ada log aktivitas.
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
</section>
