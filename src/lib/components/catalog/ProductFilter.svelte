<script lang="ts">
	import type { CapType } from '$lib/types/product-table';

	let {
		selectedCap,
		searchColor,
		recommendations,
		onCapChange,
		onSearchChange,
		onRecommendationSelect
	} = $props<{
		selectedCap: CapType | 'all';
		searchColor: string;
		recommendations: Array<{
			value: string;
			label: string;
			meta: string;
		}>;
		onCapChange: (value: CapType | 'all') => void;
		onSearchChange: (value: string) => void;
		onRecommendationSelect: (value: string) => void;
	}>();
</script>

<div class="border border-[var(--color-line)] bg-white p-4">
	<div class="grid gap-3 lg:grid-cols-[1fr_380px]">
		<div class="grid gap-2 sm:grid-cols-3">
			<button
				type="button"
				class={selectedCap === 'all' ? 'btn-primary' : 'btn-secondary'}
				onclick={() => onCapChange('all')}
			>
				Semua
			</button>

			<button
				type="button"
				class={selectedCap === 'cap_1_warna' ? 'btn-primary' : 'btn-secondary'}
				onclick={() => onCapChange('cap_1_warna')}
			>
				Cap 1 Warna
			</button>

			<button
				type="button"
				class={selectedCap === 'cap_2_warna' ? 'btn-primary' : 'btn-secondary'}
				onclick={() => onCapChange('cap_2_warna')}
			>
				Cap 2 Warna
			</button>
		</div>

		<div class="relative">
			<input
				class="input-editorial"
				placeholder="Search color, code, or style..."
				value={searchColor}
				oninput={(event) => onSearchChange((event.currentTarget as HTMLInputElement).value)}
			/>

			{#if searchColor.trim().length > 0 && recommendations.length > 0}
				<div class="absolute left-0 right-0 top-[calc(100%+0.5rem)] z-20 border border-[var(--color-line)] bg-white shadow-[0_18px_50px_rgba(43,41,38,0.12)]">
					<p class="border-b border-[var(--color-line)] px-3 py-2 text-[0.62rem] font-black uppercase tracking-[0.18em] text-[var(--color-muted-2)]">
						Rekomendasi terdekat
					</p>

					<div class="max-h-64 overflow-y-auto">
						{#each recommendations as item}
							<button
								class="block w-full border-b border-[var(--color-line)] px-3 py-3 text-left transition last:border-b-0 hover:bg-[var(--color-soft-2)]"
								type="button"
								onclick={() => onRecommendationSelect(item.value)}
							>
								<span class="block text-sm font-black text-[var(--color-ink)]">{item.label}</span>
								<span class="mt-1 block text-xs text-[var(--color-muted)]">{item.meta}</span>
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</div>
</div>
