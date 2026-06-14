<script lang="ts">
	import type { ActionData, PageData } from './$types';

	let { data, form }: { data: PageData; form: ActionData } = $props();

	const redirectTarget = $derived(form?.redirectTo ?? data.redirectTo ?? '/');
	const registerHref = $derived(`/auth/register?redirectTo=${encodeURIComponent(redirectTarget)}`);
</script>

<svelte:head>
	<title>Sign in | Batik HM Akmal</title>
</svelte:head>

<section class="fixed inset-0 z-[80] flex items-center justify-center bg-black/35 px-4 py-6">
	<a class="absolute inset-0" href={redirectTarget} aria-label="Close sign in form"></a>

	<div
		class="relative z-10 max-h-[92vh] w-full max-w-md overflow-y-auto border border-[var(--color-line)] bg-white p-6 shadow-[0_22px_70px_rgba(43,41,38,0.18)]"
		role="dialog"
		aria-modal="true"
		aria-labelledby="sign-in-title"
	>
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="eyebrow">Customer access</p>
				<h1 id="sign-in-title" class="font-heading mt-3 text-5xl font-bold leading-none tracking-[-0.04em] text-[var(--color-ink)]">
					Sign in
				</h1>
			</div>

			<a class="text-[0.68rem] font-black uppercase tracking-[0.18em] text-[var(--color-muted)] transition hover:text-[var(--color-accent)]" href={redirectTarget}>
				Close
			</a>
		</div>

		<p class="mt-4 text-sm leading-7 text-[var(--color-muted)]">
			Masuk untuk menggunakan chatbot produk Batik HM Akmal.
		</p>

		<form method="POST" class="mt-6 space-y-4">
			<input type="hidden" name="redirectTo" value={redirectTarget} />

			<label class="block text-sm font-bold text-[var(--color-ink)]">
				Email atau username
				<input
					class="input-editorial mt-2"
					name="identifier"
					value={form?.identifier ?? ''}
					placeholder="email@contoh.com atau username"
					required
				/>
			</label>

			<label class="block text-sm font-bold text-[var(--color-ink)]">
				Password
				<input class="input-editorial mt-2" name="password" type="password" placeholder="Password" required />
			</label>

			{#if form?.message}
				<p class="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{form.message}</p>
			{/if}

			<button class="btn-primary w-full" type="submit">Sign in</button>
		</form>

		<p class="mt-5 text-center text-sm text-[var(--color-muted)]">
			Belum punya akun?
			<a class="font-black text-[var(--color-accent)]" href={registerHref}>
				Sign up
			</a>
		</p>
	</div>
</section>
