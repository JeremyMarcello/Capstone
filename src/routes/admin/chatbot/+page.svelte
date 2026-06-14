<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	function confirmCrud(event: SubmitEvent, message: string) {
		if (!confirm(message)) event.preventDefault();
	}

	function confirmKnowledgeSubmit(event: SubmitEvent) {
		const submitter = event.submitter as HTMLButtonElement | null;
		const isDelete = submitter?.getAttribute('formaction') === '?/deleteKnowledge';
		confirmCrud(
			event,
			isDelete ? 'Hapus dokumen knowledge ini?' : 'Simpan perubahan dokumen knowledge ini?'
		);
	}
</script>

<svelte:head>
	<title>Manajemen Chatbot | Admin Batik HM Akmal</title>
</svelte:head>

<section class="space-y-6">
	<header class="border border-[var(--color-line)] bg-white p-6 shadow-[0_22px_70px_rgba(43,41,38,0.07)] md:p-8">
		<p class="eyebrow">Chatbot</p>
		<div class="mt-3 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
			<div>
				<h1 class="font-heading text-5xl font-bold leading-none tracking-[-0.04em] text-[var(--color-ink)] md:text-6xl">
					Manajemen Chatbot
				</h1>
				<p class="mt-4 max-w-2xl text-sm leading-7 text-[var(--color-muted)]">
					Kelola system prompt aktif dan dokumen knowledge yang digunakan chatbot produk.
				</p>
			</div>
			<span class="chip">{data.knowledge.filter((item) => item.is_active).length} dokumen aktif</span>
		</div>

		{#if form?.message}
			<p class="mt-5 border border-[var(--color-line)] bg-[var(--color-soft-2)] px-4 py-3 text-sm text-[var(--color-ink)]">
				{form.message}
			</p>
		{/if}
	</header>

	<div class="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
		<section class="border border-[var(--color-line)] bg-white p-5 shadow-[0_18px_60px_rgba(43,41,38,0.06)] md:p-6">
			<h2 class="font-heading text-3xl font-bold leading-none text-[var(--color-ink)]">System Prompt</h2>
			<p class="mt-3 text-sm leading-7 text-[var(--color-muted)]">
				Satu instruksi utama untuk mengatur cara chatbot menjawab pelanggan.
			</p>

			<form
				method="POST"
				action="?/saveSystemPrompt"
				class="mt-5 space-y-4"
				onsubmit={(event) => confirmCrud(event, 'Simpan perubahan system prompt?')}
			>
				<input type="hidden" name="prompt_id" value={data.activePrompt.id} />
				<textarea
					class="input-editorial min-h-[22rem]"
					name="prompt_text"
					placeholder="Instruksi sistem chatbot..."
					required
				>{data.activePrompt.prompt_text}</textarea>

				<button class="btn-primary" type="submit">Simpan System Prompt</button>
			</form>
		</section>

		<section class="border border-[var(--color-line)] bg-white p-5 shadow-[0_18px_60px_rgba(43,41,38,0.06)] md:p-6">
			<h2 class="font-heading text-3xl font-bold leading-none text-[var(--color-ink)]">Dokumen Knowledge</h2>

			<form
				method="POST"
				action="?/createKnowledge"
				class="mt-5 grid gap-3"
				onsubmit={(event) => confirmCrud(event, 'Tambah dokumen knowledge baru?')}
			>
				<input class="input-editorial" name="title" placeholder="Judul dokumen knowledge" required />
				<textarea
					class="input-editorial min-h-28"
					name="content"
					placeholder="Isi dokumen knowledge: fakta toko, katalog, pemesanan, atau layanan..."
					required
				></textarea>
				<input class="input-editorial" name="tags" placeholder="tag dokumen dipisah koma, mis. stok, harga, lokasi" />

				<label class="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
					<input class="accent-[var(--color-accent)]" name="is_active" type="checkbox" checked />
					Aktif
				</label>

				<button class="btn-primary w-fit" type="submit">Tambah Dokumen</button>
			</form>

			<div class="mt-8 space-y-4">
				{#each data.knowledge as item}
					<form
						method="POST"
						action="?/updateKnowledge"
						class="border border-[var(--color-line)] bg-[var(--color-soft-2)] p-4"
						onsubmit={confirmKnowledgeSubmit}
					>
						<input type="hidden" name="id" value={item.id} />

						<div class="grid gap-3">
							<input class="input-editorial" name="title" value={item.title} required />
							<textarea class="input-editorial min-h-24" name="content" required>{item.content}</textarea>
							<input class="input-editorial" name="tags" value={item.tags.join(', ')} />
						</div>

						<div class="mt-4 flex flex-wrap items-center justify-between gap-3">
							<label class="flex items-center gap-2 text-sm font-bold text-[var(--color-ink)]">
								<input class="accent-[var(--color-accent)]" name="is_active" type="checkbox" checked={item.is_active} />
								{item.is_active ? 'Aktif' : 'Nonaktif'}
							</label>
							<div class="flex flex-wrap gap-2">
								<button class="btn-secondary px-3 py-2 text-xs" type="submit">Simpan Dokumen</button>
								<button
									class="border border-red-200 bg-red-50 px-3 py-2 text-xs font-black uppercase tracking-[0.12em] text-red-800 transition hover:bg-white"
									type="submit"
									formaction="?/deleteKnowledge"
								>
									Hapus
								</button>
							</div>
						</div>
					</form>
				{:else}
					<p class="bg-[var(--color-soft-2)] p-4 text-sm text-[var(--color-muted)]">Belum ada dokumen knowledge.</p>
				{/each}
			</div>
		</section>
	</div>
</section>
