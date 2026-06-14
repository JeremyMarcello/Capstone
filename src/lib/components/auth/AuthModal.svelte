<script lang="ts">
	type AuthMode = 'login' | 'register';

	type AuthFormState = {
		intent?: string;
		message?: string;
		redirectTo?: string;
		identifier?: string;
		fullName?: string;
		username?: string;
		email?: string;
		whatsappNumber?: string;
	};

	let {
		mode,
		form = null,
		redirectTo = '/',
		closeHref = '/'
	}: {
		mode: AuthMode;
		form?: AuthFormState | null;
		redirectTo?: string;
		closeHref?: string;
	} = $props();

	const loginHref = $derived(`/?auth=login&redirectTo=${encodeURIComponent(redirectTo)}`);
	const registerHref = $derived(`/?auth=register&redirectTo=${encodeURIComponent(redirectTo)}`);
	const activeForm = $derived(form?.intent === mode ? form : null);
</script>

<section class="fixed inset-0 z-[80] flex items-center justify-center bg-black/35 px-4 py-6">
	<a class="absolute inset-0" href={closeHref} aria-label="Close authentication form"></a>

	<div
		class={`relative z-10 max-h-[92vh] w-full overflow-y-auto border border-[var(--color-line)] bg-white p-6 shadow-[0_22px_70px_rgba(43,41,38,0.18)] ${mode === 'register' ? 'max-w-xl' : 'max-w-md'}`}
		role="dialog"
		aria-modal="true"
		aria-labelledby={mode === 'register' ? 'sign-up-title' : 'sign-in-title'}
	>
		<div class="flex items-start justify-between gap-4">
			<div>
				<p class="eyebrow">Customer access</p>
				<h1
					id={mode === 'register' ? 'sign-up-title' : 'sign-in-title'}
					class="font-heading mt-3 text-5xl font-bold leading-none text-[var(--color-ink)]"
				>
					{mode === 'register' ? 'Sign up' : 'Sign in'}
				</h1>
			</div>

			<a class="text-[0.68rem] font-black uppercase tracking-[0.18em] text-[var(--color-muted)] transition hover:text-[var(--color-accent)]" href={closeHref}>
				Close
			</a>
		</div>

		<p class="mt-4 text-sm leading-7 text-[var(--color-muted)]">
			{mode === 'register'
				? 'Buat akun tanpa verifikasi email untuk memakai chatbot produk.'
				: 'Masuk untuk menggunakan chatbot produk Batik HM Akmal.'}
		</p>

		{#if mode === 'login'}
			<form method="POST" action="?/login" class="mt-6 space-y-4">
				<input type="hidden" name="redirectTo" value={redirectTo} />

				<label class="block text-sm font-bold text-[var(--color-ink)]">
					Email atau username
					<input
						class="input-editorial mt-2"
						name="identifier"
						value={activeForm?.identifier ?? ''}
						placeholder="email@contoh.com atau username"
						required
					/>
				</label>

				<label class="block text-sm font-bold text-[var(--color-ink)]">
					Password
					<input class="input-editorial mt-2" name="password" type="password" placeholder="Password" required />
				</label>

				{#if activeForm?.message}
					<p class="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">{activeForm.message}</p>
				{/if}

				<button class="btn-primary w-full" type="submit">Sign in</button>
			</form>

			<p class="mt-5 text-center text-sm text-[var(--color-muted)]">
				Belum punya akun?
				<a class="font-black text-[var(--color-accent)]" href={registerHref}>
					Sign up
				</a>
			</p>
		{:else}
			<form method="POST" action="?/register" class="mt-6 grid gap-4 sm:grid-cols-2">
				<input type="hidden" name="redirectTo" value={redirectTo} />

				<label class="block text-sm font-bold text-[var(--color-ink)] sm:col-span-2">
					Nama lengkap
					<input class="input-editorial mt-2" name="fullName" value={activeForm?.fullName ?? ''} placeholder="Nama Anda" required />
				</label>

				<label class="block text-sm font-bold text-[var(--color-ink)]">
					Username
					<input class="input-editorial mt-2" name="username" value={activeForm?.username ?? ''} placeholder="username" required />
				</label>

				<label class="block text-sm font-bold text-[var(--color-ink)]">
					Email
					<input class="input-editorial mt-2" name="email" type="email" value={activeForm?.email ?? ''} placeholder="email@contoh.com" required />
				</label>

				<label class="block text-sm font-bold text-[var(--color-ink)]">
					WhatsApp
					<input class="input-editorial mt-2" name="whatsappNumber" value={activeForm?.whatsappNumber ?? ''} placeholder="Opsional" />
				</label>

				<label class="block text-sm font-bold text-[var(--color-ink)]">
					Password
					<input class="input-editorial mt-2" name="password" type="password" placeholder="Minimal 8 karakter" required />
				</label>

				{#if activeForm?.message}
					<p class="border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 sm:col-span-2">{activeForm.message}</p>
				{/if}

				<button class="btn-primary w-full sm:col-span-2" type="submit">Sign up</button>
			</form>

			<p class="mt-5 text-center text-sm text-[var(--color-muted)]">
				Sudah punya akun?
				<a class="font-black text-[var(--color-accent)]" href={loginHref}>
					Sign in
				</a>
			</p>
		{/if}
	</div>
</section>
