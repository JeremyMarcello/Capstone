<script lang="ts">
	import { page } from '$app/state';
	import '../app.css';

	let { children, data } = $props();

	const isAdminArea = $derived(String(page.url.pathname).startsWith('/admin'));
	const auth = $derived(data.auth);
	const authRedirectTo = $derived(page.url.pathname.startsWith('/auth/') ? '/' : `${page.url.pathname}${page.url.search}`);
	const signInHref = $derived(`/?auth=login&redirectTo=${encodeURIComponent(authRedirectTo)}`);
	const year = new Date().getFullYear();

	const navLinks = [
		{ href: '/#katalog', label: 'Patterns' },
		{ href: '/#layanan', label: 'Services' },
		{ href: '/#kontak', label: 'Contact' }
	];
</script>

{#if isAdminArea}
	{@render children()}
{:else}
	<div class="min-h-screen">
		<div>
			<header class="site-nav">
				<div class="section-shell flex h-16 items-center justify-between gap-4 md:h-[74px]">
					<a href="/" class="flex items-center gap-3">
						<span class="flex h-8 w-8 items-center justify-center bg-[var(--color-soft)] text-[0.7rem] font-black tracking-[0.12em] text-white">
							HM
						</span>
						<span class="text-sm font-black text-[var(--color-ink)]">Batik HM Akmal</span>
					</a>

					<!-- <div class="hidden items-center gap-3 text-[0.75rem] font-semibold text-[var(--color-muted)] lg:flex">
						<span class="text-sm">⌕</span>
						<span>Search pattern or style</span>
					</div> -->

					<nav class="hidden items-center gap-7 md:flex">
						{#each navLinks as link}
							<a class="text-[0.72rem] font-black uppercase tracking-[0.18em] text-[var(--color-muted)] transition hover:text-[var(--color-accent)]" href={link.href}>
								{link.label}
							</a>
						{/each}
					</nav>

					<div class="flex items-center gap-3">
						{#if auth}
							<form method="POST" action="/auth/logout" class="inline-flex">
								<button
									class="text-[0.72rem] font-black uppercase tracking-[0.18em] text-[var(--color-accent)] transition hover:text-[var(--color-ink)]"
									type="submit"
									title={`Signed in as ${auth.username}`}
								>
									Sign out
								</button>
							</form>
						{:else}
							<a
								class="inline-flex text-[0.72rem] font-black uppercase tracking-[0.18em] text-[var(--color-accent)] transition hover:text-[var(--color-ink)]"
								href={signInHref}
							>
								Sign in
							</a>
						{/if}
						<!-- <a class="btn-secondary px-4 py-2 text-[0.68rem]" href="/admin">Admin</a> -->
					</div>
				</div>
			</header>

			<main class="min-h-screen bg-[var(--color-canvas)]">
				{@render children()}
			</main>

			<footer class="border-t border-[var(--color-line)] bg-white">
				<div class="section-shell grid gap-10 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
					<div>
						<p class="font-heading text-4xl font-bold leading-none text-[var(--color-ink)]">Batik HM Akmal</p>
						<p class="mt-3 text-[0.7rem] font-black uppercase tracking-[0.26em] text-[var(--color-accent)]">
							Unggul Jaya Banyurip
						</p>
						<p class="mt-5 max-w-sm text-sm leading-7 text-[var(--color-muted)]">
							Katalog Batik Cap Pekalongan untuk kebutuhan kain, jahit, seragam, dan pemesanan langsung melalui admin.
						</p>
					</div>

					<div>
						<p class="text-[0.7rem] font-black uppercase tracking-[0.24em] text-[var(--color-ink)]">Navigasi</p>
						<ul class="mt-5 space-y-3 text-sm text-[var(--color-muted)]">
							<li><a class="transition hover:text-[var(--color-accent)]" href="/#katalog">Katalog Produk</a></li>
							<li><a class="transition hover:text-[var(--color-accent)]" href="/#layanan">Layanan</a></li>
							<li><a class="transition hover:text-[var(--color-accent)]" href="/#kontak">Kontak</a></li>
							<!-- <li><a class="transition hover:text-[var(--color-accent)]" href="/admin">Dashboard Admin</a></li> -->
						</ul>
					</div>

					<div>
						<p class="text-[0.7rem] font-black uppercase tracking-[0.24em] text-[var(--color-ink)]">Lokasi</p>
						<p class="mt-5 text-sm leading-7 text-[var(--color-muted)]">
							Banyurip, Pekalongan Selatan,<br />Kota Pekalongan, Jawa Tengah
						</p>
					</div>
				</div>

				<div class="border-t border-[var(--color-line)]">
					<div class="section-shell flex flex-col gap-2 py-5 text-xs text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
						<p>&copy; {year} Batik HM Akmal. Seluruh hak cipta dilindungi.</p>
						<p>Minimalist editorial batik catalog.</p>
					</div>
				</div>
			</footer>
		</div>
	</div>
{/if}
