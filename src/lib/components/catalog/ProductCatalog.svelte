<script lang="ts">
	import type { ProductTableRow, CapType } from '$lib/types/product-table';
	import ProductCard from './ProductCard.svelte';
	import ProductDetailModal from './ProductDetailModal.svelte';
	import ProductFilter from './ProductFilter.svelte';

	let {
		products,
		onAskProduct
	}: {
		products: ProductTableRow[];
		onAskProduct: (product: ProductTableRow) => void;
	} = $props();

	let selectedCap = $state<CapType | 'all'>('all');
	let searchColor = $state('');
	let selectedProduct = $state<ProductTableRow | null>(null);

	const activeProducts = $derived(products.filter((product) => product.is_active));

	const filtered = $derived.by(() => {
		const keyword = searchColor.trim().toLowerCase();

		return activeProducts
			.map((product) => ({
				product,
				score: keyword.length > 0 ? productSearchScore(product, keyword) : 0
			}))
			.filter(({ product, score }) => {
				const capOk = selectedCap === 'all' || product.cap_type === selectedCap;
				const searchOk = keyword.length === 0 || score < Number.POSITIVE_INFINITY;

				return capOk && searchOk;
			})
			.toSorted((a, b) => a.score - b.score || a.product.name.localeCompare(b.product.name))
			.map(({ product }) => product);
	});

	const recommendations = $derived.by(() => {
		const keyword = searchColor.trim().toLowerCase();
		if (!keyword) return [];

		return filtered.slice(0, 5).map((product) => ({
			value: product.name,
			label: product.name,
			meta: `${product.product_code} - ${product.color_variant}`
		}));
	});

	function normalize(value: string | null | undefined): string {
		return (value ?? '').toLowerCase().trim();
	}

	function productSearchScore(product: ProductTableRow, keyword: string): number {
		const fields = [
			normalize(product.name),
			normalize(product.color_variant),
			normalize(product.product_code),
			normalize(product.description)
		].filter(Boolean);

		const scores = fields.map((field) => fieldScore(field, keyword));
		return Math.min(...scores);
	}

	function fieldScore(field: string, keyword: string): number {
		if (field === keyword) return 0;
		if (field.startsWith(keyword)) return 0.2;

		const index = field.indexOf(keyword);
		if (index >= 0) return 1 + index / 100;

		const words = field.split(/\s+/);
		const nearestWordDistance = Math.min(...words.map((word) => levenshtein(word, keyword)));
		const fullDistance = levenshtein(field, keyword);
		const distance = Math.min(nearestWordDistance, fullDistance);
		const limit = Math.max(1, Math.ceil(keyword.length * 0.45));

		return distance <= limit ? 2 + distance : Number.POSITIVE_INFINITY;
	}

	function levenshtein(a: string, b: string): number {
		const previous = Array.from({ length: b.length + 1 }, (_, index) => index);

		for (let i = 1; i <= a.length; i += 1) {
			const current = [i];

			for (let j = 1; j <= b.length; j += 1) {
				current[j] = Math.min(
					current[j - 1] + 1,
					previous[j] + 1,
					previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
				);
			}

			previous.splice(0, previous.length, ...current);
		}

		return previous[b.length];
	}

	function handleViewProduct(product: ProductTableRow) {
		selectedProduct = product;
	}

	function closeProductDetail() {
		selectedProduct = null;
	}
</script>

<section id="katalog" class="section-shell py-12 md:py-16">
	<div>
		<div>
			<p class="eyebrow">300+ Patterns</p>
			<h2 class="section-title mt-4">Katalog batik.</h2>
			<p class="section-description">
				Gunakan filter untuk menemukan produk. Stok dapat berubah karena penjualan offline dan pemesanan chat.
			</p>
		</div>
	</div>

	<div class="mt-8">
		<ProductFilter
			{selectedCap}
			{searchColor}
			{recommendations}
			onCapChange={(value) => (selectedCap = value)}
			onSearchChange={(value) => (searchColor = value)}
			onRecommendationSelect={(value) => (searchColor = value)}
		/>
	</div>

	{#if filtered.length === 0}
		<div class="mt-6 border border-dashed border-[var(--color-line)] bg-white p-10 text-center">
			<p class="font-bold text-[var(--color-ink)]">Produk tidak ditemukan.</p>
			<p class="mt-2 text-sm text-[var(--color-muted)]">Coba ubah jenis cap atau kata kunci warna.</p>
		</div>
	{:else}
		<div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
			{#each filtered as product (product.product_code)}
				<ProductCard {product} {onAskProduct} onViewProduct={handleViewProduct} />
			{/each}
		</div>
	{/if}
</section>

<ProductDetailModal product={selectedProduct} onClose={closeProductDetail} {onAskProduct} />
