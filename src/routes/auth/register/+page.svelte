<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const redirectTarget = $derived(form?.redirectTo ?? data.redirectTo ?? '/');
	const loginHref = $derived(`/auth/login?redirectTo=${encodeURIComponent(redirectTarget)}`);
</script>

<svelte:head>
	<title>Sign up | Batik HM Akmal</title>
</svelte:head>

<section class="fixed inset-0 z-[80] flex items-center justify-center bg-black/35 px-4 py-6">
	<a class="absolute inset-0" href={redirectTarget} aria-label="Close sign up form"></a>

	<div
		class="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto border border-[var(--color-line)] bg-white p-6 shadow-[0_22px_70px_rgba(43,41,38,0.18)]"
		role="dialog"
		aria-modal="true"
		aria-labelledby="sign-up-title"
	>
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="eyebrow">Customer access</p>
				<h1 id="sign-up-title" class="font-heading mt-3 text-5xl font-bold leading-none tracking-[-0.04em] text-[var(--color-ink)]">
					Sign up
				</h1>
			</div>

			<a class="text-[0.68rem] font-black uppercase tracking-[0.18em] text-[var(--color-muted)] transition hover:text-[var(--color-accent)]" href={redirectTarget}>
				Close
			</a>
		</div>

		<p class="mt-4 text-sm leading-7 text-[var(--color-muted)]">
			Buat akun tanpa verifikasi email untuk memakai chatbot produk.
		</p>

		<form method="POST" class="mt-6 grid gap-4 sm:grid-cols-2">
			<input type="hidden" name="redirectTo" value={redirectTarget} />

			<label class="block text-sm font-bold text-[var(--color-ink)] sm:col-span-2">
				Nama lengkap
				<input class="input-editorial mt-2" name="fullName" value={form?.fullName ?? ''} placeholder="Nama Anda" required />
			</label>

			<label class="block text-sm font-bold text-[var(--color-ink)]">
				Username
				<input class="input-editorial mt-2" name="username" value={form?.username ?? ''} placeholder="username" required />
			</label>

			<label class="block text-sm font-bold text-[var(--color-ink)]">
				Email
				<input class="input-editorial mt-2" name="email" type="email" value={form?.email ?? ''} placeholder="email@contoh.com" required />
			</label>

			<label class="block text-sm font-bold text-[var(--color-ink)]">
				WhatsApp
				<input class="input-editorial mt-2" name="whatsappNumber" value={form?.whatsappNumber ?? ''} placeholder="Opsional" />
			</label>

			<label class="block text-sm font-bold text-[var(--color-ink)]">
				Password
				<input class="input-editorial mt-2" name="password" type="password" placeholder="Minimal 8 karakter" required />
			</label>

			{#if form?.message}
				<p class="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:col-span-2">{form.message}</p>
			{/if}

			<button class="btn-primary w-full sm:col-span-2" type="submit">Sign up</button>
		</form>

		<p class="mt-5 text-center text-sm text-[var(--color-muted)]">
			Sudah punya akun?
			<a class="font-black text-[var(--color-accent)]" href={loginHref}>
				Sign in
			</a>
		</p>
	</div>
</section>
