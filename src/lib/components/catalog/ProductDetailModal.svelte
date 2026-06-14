<script lang="ts">
	import { formatRupiah } from '$lib/utils/format';
	import type { ProductImageTableRow, ProductTableRow } from '$lib/types/product-table';

	let {
		product,
		onClose,
		onAskProduct
	}: {
		product: ProductTableRow | null;
		onClose: () => void;
		onAskProduct: (product: ProductTableRow) => void;
	} = $props();

	let activeIndex = $state(0);

	const galleryImages = $derived.by<ProductImageTableRow[]>(() => {
		if (!product) return [];
		if (product.images && product.images.length > 0) return product.images;
		if (!product.image_url) return [];

		return [
			{
				id: `${product.id}-legacy-cover`,
				product_id: product.id,
				image_url: product.image_url,
				storage_path: null,
				is_primary: true,
				created_at: product.created_at
			}
		];
	});

	const currentPosition = $derived(galleryImages.length > 0 ? activeIndex + 1 : 0);

	$effect(() => {
		if (!product?.product_code) return;
		activeIndex = 0;
	});

	function productImage(src: string | null | undefined): string {
		return src && src.trim() !== '' ? src : '/placeholder-batik.svg';
	}

	function capLabel(cap: ProductTableRow['cap_type']): string {
		return cap === 'cap_1_warna' ? 'Cap 1 Warna' : 'Cap 2 Warna';
	}

	function stockLabel(product: ProductTableRow): string {
		if (product.stock_qty === 0) return 'Habis';

		const stock = product.stock_status;
		if (stock === 'ready') return 'Ready';
		if (stock === 'limited') return 'Terbatas';
		if (stock === 'sold_out') return 'Habis';
		return 'Cek Stok';
	}

	function goToImage(index: number) {
		if (galleryImages.length === 0) return;
		activeIndex = (index + galleryImages.length) % galleryImages.length;
	}

	function handleAskProduct() {
		if (!product) return;
		onAskProduct(product);
		onClose();
	}

	function handleKeydown(event: KeyboardEvent) {
		if (!product) return;
		if (event.key === 'Escape') onClose();
		if (event.key === 'ArrowLeft') goToImage(activeIndex - 1);
		if (event.key === 'ArrowRight') goToImage(activeIndex + 1);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

{#if product}
	<section class="fixed inset-0 z-[70] flex items-center justify-center bg-black/35 px-4 py-6">
		<button class="absolute inset-0 cursor-default" type="button" aria-label="Tutup detail produk" onclick={onClose}></button>

		<div
			class="relative z-10 grid max-h-[92vh] w-full max-w-5xl overflow-y-auto border border-[var(--color-line)] bg-white shadow-[0_22px_70px_rgba(43,41,38,0.2)] lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,0.95fr)]"
			role="dialog"
			aria-modal="true"
			aria-labelledby="product-detail-title"
		>
			<div class="border-b border-[var(--color-line)] bg-[var(--color-soft)] p-4 lg:border-b-0 lg:border-r">
				<div class="relative aspect-square overflow-hidden bg-white">
					<div
						class="flex h-full transition-transform duration-300 ease-out"
						style={`width: ${Math.max(galleryImages.length, 1) * 100}%; transform: translateX(-${activeIndex * (100 / Math.max(galleryImages.length, 1))}%);`}
					>
						{#if galleryImages.length > 0}
							{#each galleryImages as image}
								<img
									src={productImage(image.image_url)}
									alt={product.name}
									class="h-full shrink-0 object-cover"
									style={`width: ${100 / galleryImages.length}%;`}
								/>
							{/each}
						{:else}
							<img src="/placeholder-batik.svg" alt={product.name} class="h-full w-full object-cover" />
						{/if}
					</div>

					{#if galleryImages.length > 1}
						<button
							class="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/70 bg-white/90 text-xl font-black text-[var(--color-ink)] shadow-lg transition hover:bg-white"
							type="button"
							aria-label="Gambar sebelumnya"
							onclick={() => goToImage(activeIndex - 1)}
						>
							&lt;
						</button>
						<button
							class="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-white/70 bg-white/90 text-xl font-black text-[var(--color-ink)] shadow-lg transition hover:bg-white"
							type="button"
							aria-label="Gambar berikutnya"
							onclick={() => goToImage(activeIndex + 1)}
						>
							&gt;
						</button>

						<div class="absolute right-3 top-3 border border-white/70 bg-white/90 px-2 py-1 text-[0.66rem] font-black text-[var(--color-ink)]">
							{currentPosition}/{galleryImages.length}
						</div>
					{/if}
				</div>

				{#if galleryImages.length > 1}
					<div class="mt-3 flex gap-2 overflow-x-auto">
						{#each galleryImages as image, index}
							<button
								class={`h-16 w-16 shrink-0 border bg-white p-1 transition ${index === activeIndex ? 'border-[var(--color-accent)]' : 'border-[var(--color-line)] opacity-70 hover:opacity-100'}`}
								type="button"
								aria-label={`Tampilkan gambar ${index + 1}`}
								onclick={() => goToImage(index)}
							>
								<img src={productImage(image.image_url)} alt="" class="h-full w-full object-cover" />
							</button>
						{/each}
					</div>
				{/if}
			</div>

			<div class="p-5 md:p-7">
				<div class="flex items-start justify-between gap-4">
					<div>
						<p class="eyebrow">{capLabel(product.cap_type)}</p>
						<h2 id="product-detail-title" class="font-heading mt-3 text-4xl font-bold leading-none text-[var(--color-ink)] md:text-5xl">
							{product.name}
						</h2>
					</div>

					<button class="text-[0.68rem] font-black uppercase tracking-[0.18em] text-[var(--color-muted)] transition hover:text-[var(--color-accent)]" type="button" onclick={onClose}>
						Close
					</button>
				</div>

				<p class="mt-5 text-sm leading-7 text-[var(--color-muted)]">
					{product.description || 'Deskripsi produk belum tersedia.'}
				</p>

				<div class="mt-6 grid grid-cols-2 gap-3 text-xs">
					<div class="border border-[var(--color-line)] bg-[var(--color-soft-2)] p-3">
						<p class="font-black uppercase tracking-[0.14em] text-[var(--color-muted-2)]">Kode</p>
						<p class="mt-2 font-bold text-[var(--color-ink)]">{product.product_code}</p>
					</div>
					<div class="border border-[var(--color-line)] bg-[var(--color-soft-2)] p-3">
						<p class="font-black uppercase tracking-[0.14em] text-[var(--color-muted-2)]">Stok</p>
						<p class="mt-2 font-bold text-[var(--color-ink)]">{stockLabel(product)}</p>
					</div>
					<div class="border border-[var(--color-line)] bg-[var(--color-soft-2)] p-3">
						<p class="font-black uppercase tracking-[0.14em] text-[var(--color-muted-2)]">Warna</p>
						<p class="mt-2 font-bold text-[var(--color-ink)]">{product.color_variant}</p>
					</div>
					<div class="border border-[var(--color-line)] bg-[var(--color-soft-2)] p-3">
						<p class="font-black uppercase tracking-[0.14em] text-[var(--color-muted-2)]">Ukuran</p>
						<p class="mt-2 font-bold text-[var(--color-ink)]">
							{product.size_note ?? `${product.size_length_cm} x ${product.size_width_cm} cm`}
						</p>
					</div>
				</div>

				<div class="mt-7 flex flex-col gap-4 border-t border-[var(--color-line)] pt-5 sm:flex-row sm:items-end sm:justify-between">
					<div>
						<p class="text-[0.68rem] font-black uppercase tracking-[0.16em] text-[var(--color-muted-2)]">Harga</p>
						<p class="mt-1 text-3xl font-black text-[var(--color-accent)]">{formatRupiah(product.price)}</p>
					</div>

					<button class="btn-primary" type="button" onclick={handleAskProduct}>
						Tanya Produk
					</button>
				</div>
			</div>
		</div>
	</section>
{/if}
