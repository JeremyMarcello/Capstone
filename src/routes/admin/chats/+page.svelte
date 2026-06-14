<script lang="ts">
	import type { PageData } from './$types';
	import type { ChatSessionSummary } from '$lib/services/chatbot/persistence';

	let { data }: { data: PageData } = $props();

	let statusFilter = $state<'all' | 'open' | 'pending' | 'closed'>('all');
	let search = $state('');

	interface UserChatHistory {
		key: string;
		displayName: string;
		username: string | null;
		email: string | null;
		whatsapp: string | null;
		lastMessageAt: string | null;
		sessions: ChatSessionSummary[];
		openCount: number;
		pendingCount: number;
		closedCount: number;
	}

	const userHistories = $derived.by(() => {
		const groups = new Map<string, UserChatHistory>();

		for (const session of data.chatSessions) {
			const statusOk = statusFilter === 'all' || session.status === statusFilter;
			const keyword = search.toLowerCase().trim();
			const keywordOk =
				keyword.length === 0 ||
				(session.customer_name ?? '').toLowerCase().includes(keyword) ||
				(session.customer_username ?? '').toLowerCase().includes(keyword) ||
				(session.customer_email ?? '').toLowerCase().includes(keyword) ||
				(session.customer_whatsapp ?? '').toLowerCase().includes(keyword) ||
				(session.product_name ?? '').toLowerCase().includes(keyword) ||
				(session.product_code ?? '').toLowerCase().includes(keyword) ||
				session.id.toLowerCase().includes(keyword);

			if (!statusOk || !keywordOk) continue;

			const key = userKey(session);
			const existing = groups.get(key);

			if (existing) {
				existing.sessions.push(session);
				existing.lastMessageAt = latestDate(existing.lastMessageAt, session.last_message_at);
				existing.openCount += session.status === 'open' ? 1 : 0;
				existing.pendingCount += session.status === 'pending' ? 1 : 0;
				existing.closedCount += session.status === 'closed' ? 1 : 0;
				continue;
			}

			groups.set(key, {
				key,
				displayName: displayName(session),
				username: session.customer_username,
				email: session.customer_email,
				whatsapp: session.customer_whatsapp,
				lastMessageAt: session.last_message_at,
				sessions: [session],
				openCount: session.status === 'open' ? 1 : 0,
				pendingCount: session.status === 'pending' ? 1 : 0,
				closedCount: session.status === 'closed' ? 1 : 0
			});
		}

		return Array.from(groups.values())
			.map((group) => ({
				...group,
				sessions: group.sessions.toSorted(
					(a, b) => dateTimestamp(b.last_message_at) - dateTimestamp(a.last_message_at)
				)
			}))
			.toSorted((a, b) => dateTimestamp(b.lastMessageAt) - dateTimestamp(a.lastMessageAt));
	});

	function userKey(session: ChatSessionSummary): string {
		return (
			session.customer_id ??
			session.customer_username ??
			session.customer_email ??
			session.customer_whatsapp ??
			session.visitor_token ??
			session.id
		);
	}

	function displayName(session: ChatSessionSummary): string {
		return (
			session.customer_name ??
			session.customer_username ??
			session.customer_email ??
			session.customer_whatsapp ??
			'Pelanggan tanpa nama'
		);
	}

	function latestDate(current: string | null, next: string | null): string | null {
		return dateTimestamp(next) > dateTimestamp(current) ? next : current;
	}

	function dateTimestamp(value: string | null | undefined): number {
		if (!value) return 0;

		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return 0;

		return date.getTime();
	}

	function formatDate(value: string | null | undefined): string {
		if (!value) return '-';

		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return '-';

		return date.toLocaleString('id-ID');
	}
</script>

<svelte:head>
	<title>Riwayat Chat | Admin Batik HM Akmal</title>
</svelte:head>

<section class="rounded-2xl border border-[#e2d1ba] bg-white p-5">
	<div class="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
		<div>
			<h1 class="text-2xl font-bold text-[var(--color-brown)]">Riwayat Chat</h1>
			<p class="mt-1 text-sm text-[#6c5543]">
				Lihat riwayat chat per user, lalu buka setiap sesi percakapan yang pernah dibuat.
			</p>
		</div>

		<div class="grid gap-2 sm:grid-cols-2">
			<input class="rounded-lg border border-[#dbc7af] px-3 py-2 text-sm" bind:value={search} placeholder="Cari user atau sesi..." />

			<select class="rounded-lg border border-[#dbc7af] px-3 py-2 text-sm" bind:value={statusFilter}>
				<option value="all">Semua Status</option>
				<option value="open">Open</option>
				<option value="pending">Pending</option>
				<option value="closed">Closed</option>
			</select>
		</div>
	</div>

	{#if userHistories.length === 0}
		<p class="mt-4 rounded-xl bg-[#faf3ea] px-4 py-3 text-sm text-[#6f5946]">
			Tidak ada chat sesuai filter.
		</p>
	{:else}
		<div class="mt-5 space-y-3">
			{#each userHistories as user}
				<article class="rounded-xl border border-[#eadac7] bg-[#fffaf3] p-4">
					<div class="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
						<div>
							<p class="font-mono text-xs text-[#7a634f]">{user.key}</p>

							<h3 class="mt-1 font-semibold text-[#4a3425]">
								{user.displayName}
							</h3>

							<p class="mt-1 text-sm text-[#6e5846]">
								Username: {user.username ?? '-'} - Email: {user.email ?? '-'}
							</p>

							<p class="mt-1 text-sm text-[#6e5846]">
								WhatsApp: {user.whatsapp ?? 'Belum diisi'}
							</p>

							<p class="mt-1 text-xs text-[#7a634f]">
								{user.sessions.length} sesi - Update terakhir: {formatDate(user.lastMessageAt)}
							</p>
						</div>

						<div class="flex flex-wrap gap-2 text-xs font-bold">
							<span class="rounded-full border border-[#dbc7af] bg-white px-3 py-1 text-[#4a3425]">Open {user.openCount}</span>
							<span class="rounded-full border border-[#dbc7af] bg-white px-3 py-1 text-[#4a3425]">Pending {user.pendingCount}</span>
							<span class="rounded-full border border-[#dbc7af] bg-white px-3 py-1 text-[#4a3425]">Closed {user.closedCount}</span>
						</div>
					</div>

					<div class="mt-4 space-y-3 border-t border-[#eadac7] pt-4">
						{#each user.sessions as session}
							<div class="rounded-lg border border-[#eadac7] bg-white p-3">
								<div class="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
									<div>
										<p class="font-mono text-xs text-[#7a634f]">{session.id}</p>
										<p class="mt-1 text-sm font-semibold text-[#4a3425]">
											{session.product_name ?? 'Sesi tanpa konteks produk'}
											{session.product_color ? ` - ${session.product_color}` : ''}
										</p>
										<p class="mt-1 text-xs text-[#7a634f]">
											Status: {session.status} - Update: {formatDate(session.last_message_at)}
										</p>
									</div>

									<div class="flex flex-wrap gap-2">
										<a class="btn-secondary px-3 py-2 text-xs" href={`/admin/chats/${session.id}`}>
											Lihat Detail
										</a>

										{#if session.customer_whatsapp}
											<a class="btn-primary px-3 py-2 text-xs" href={`https://wa.me/${session.customer_whatsapp}`} target="_blank" rel="noreferrer">
												WhatsApp
											</a>
										{/if}
									</div>
								</div>
							</div>
						{/each}
					</div>
				</article>
			{/each}
		</div>
	{/if}
</section>
