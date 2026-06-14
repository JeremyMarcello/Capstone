import { MOCK_PRODUCTS } from '$lib/mock/products';
import { createServerSupabaseClient } from '$lib/supabase/server';
import type { ProductImageTableRow, ProductTableRow } from '$lib/types/product-table';
import { createAdminSupabaseClient } from '$lib/supabase/admin';

export type InventoryStockStatus = 'ready' | 'limited' | 'sold_out' | 'check_stock' | 'not_found';

export interface InventoryStockResult {
  productCode: string;
  stockQty: number | null;
  stockStatus: InventoryStockStatus;
  source: 'supabase' | 'mock';
}

export interface InventoryTransactionInput {
  productCode: string;
  previousQty: number | null;
  newQty: number | null;
  changedBy?: string | null;
  note?: string | null;
}

export interface ProductImageInput {
	imageUrl: string;
	storagePath?: string | null;
	isPrimary?: boolean;
}

const PRODUCT_SELECT =
	'id, product_code, name, product_type, cap_type, color_variant, size_length_cm, size_width_cm, size_note, price, stock_qty, image_url, description, is_featured, is_active, source, created_at, updated_at';

function computeStockStatus(stockQty: number | null | undefined): Exclude<InventoryStockStatus, 'not_found'> {
  if (stockQty === null || stockQty === undefined) return 'check_stock';
  if (stockQty === 0) return 'sold_out';
  if (stockQty >= 1 && stockQty <= 5) return 'limited';
  return 'ready';
}

function normalizeProductImages(row: any): ProductImageTableRow[] {
	const rawImages = Array.isArray(row.product_images) ? row.product_images : [];
	const coverUrl = typeof row.image_url === 'string' && row.image_url.trim() ? row.image_url.trim() : null;

	const images: ProductImageTableRow[] = rawImages
		.filter((image: any) => typeof image.image_url === 'string' && image.image_url.trim() !== '')
		.map((image: any) => ({
			id: image.id,
			product_id: image.product_id ?? row.id,
			image_url: image.image_url,
			storage_path: image.storage_path ?? null,
			is_primary: Boolean(image.is_primary) || image.image_url === coverUrl,
			created_at: image.created_at ?? row.created_at
		}));

	if (coverUrl && !images.some((image) => image.image_url === coverUrl)) {
		images.unshift({
			id: `${row.id}-legacy-cover`,
			product_id: row.id,
			image_url: coverUrl,
			storage_path: null,
			is_primary: !images.some((image) => image.is_primary),
			created_at: row.created_at
		});
	}

	return images.toSorted((a, b) => {
		if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
		return a.created_at.localeCompare(b.created_at);
	});
}

function mapRowToProduct(row: any): ProductTableRow {
	const fallbackName =
		row.name ??
		`${row.cap_type === 'cap_1_warna' ? 'Cap 1 Warna' : 'Cap 2 Warna'} ${row.color_variant ?? ''}`.trim();
	const images = normalizeProductImages(row);
	const coverImage = images.find((image) => image.is_primary) ?? images[0] ?? null;

	return {
		id: row.id,
		product_code: row.product_code,
		name: fallbackName,
		product_type: row.product_type,
		cap_type: row.cap_type,
		color_variant: row.color_variant,
		size_length_cm: row.size_length_cm,
		size_width_cm: row.size_width_cm,
		size_note: row.size_note,
		price: row.price,
		stock_qty: row.stock_qty,
		stock_status: computeStockStatus(row.stock_qty),
		image_url: coverImage?.image_url ?? row.image_url,
		description: row.description,
		is_featured: row.is_featured,
		is_active: row.is_active,
		source: row.source,
		created_at: row.created_at,
		updated_at: row.updated_at,
		images
	};
}

function getMockProducts(): ProductTableRow[] {
	return MOCK_PRODUCTS.map((product) =>
		mapRowToProduct({
			...product,
			stock_status: computeStockStatus(product.stock_qty)
		})
	);
}

async function getProductImagesByProductIds(
	supabase: any,
	productIds: string[]
): Promise<Map<string, ProductImageTableRow[]>> {
	const grouped = new Map<string, ProductImageTableRow[]>();
	if (productIds.length === 0) return grouped;

	const { data, error } = await supabase
		.from('product_images')
		.select('id, product_id, image_url, storage_path, is_primary, created_at')
		.in('product_id', productIds)
		.order('is_primary', { ascending: false })
		.order('created_at', { ascending: true });

	if (error || !data) return grouped;

	for (const image of data) {
		const current = grouped.get(image.product_id) ?? [];
		current.push(image);
		grouped.set(image.product_id, current);
	}

	return grouped;
}

async function mapRowsWithImages(supabase: any, rows: any[]): Promise<ProductTableRow[]> {
	const imagesByProductId = await getProductImagesByProductIds(
		supabase,
		rows.map((row) => row.id)
	);

	return rows.map((row) =>
		mapRowToProduct({
			...row,
			product_images: imagesByProductId.get(row.id) ?? []
		})
	);
}

export async function getPublicProducts(): Promise<ProductTableRow[]> {
  const supabase = createServerSupabaseClient();
  if (!supabase) return getMockProducts();

  const { data } = await supabase
    .from('products')
    .select(PRODUCT_SELECT)
    .eq('is_active', true)
    .order('created_at', { ascending: false });

  if (!data || data.length === 0) return getMockProducts();
  return mapRowsWithImages(supabase, data);
}

export async function getStockByProductCode(productCode: string): Promise<InventoryStockResult> {
  const supabase = createServerSupabaseClient();

  if (supabase) {
    const { data, error } = await supabase
      .from('products')
      .select('product_code, stock_qty')
      .eq('product_code', productCode)
      .maybeSingle();

    if (error || !data) {
      return { productCode, stockQty: null, stockStatus: 'not_found', source: 'supabase' };
    }

    return {
      productCode,
      stockQty: data.stock_qty,
      stockStatus: computeStockStatus(data.stock_qty),
      source: 'supabase'
    };
  }

  const product = MOCK_PRODUCTS.find((item) => item.product_code === productCode);
  if (!product) {
    return { productCode, stockQty: null, stockStatus: 'not_found', source: 'mock' };
  }

  return {
    productCode,
    stockQty: product.stock_qty,
    stockStatus: computeStockStatus(product.stock_qty),
    source: 'mock'
  };
}

export async function getProductByProductCode(productCode: string): Promise<ProductTableRow | null> {
  const products = await getPublicProducts();
  return products.find((item) => item.product_code === productCode) ?? null;
}

export async function getAdminProducts(): Promise<ProductTableRow[]> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return getPublicProducts();
	}

	const { data, error } = await supabase
		.from('products')
		.select(PRODUCT_SELECT)
		.order('created_at', { ascending: false });

	if (error || !data) {
		return getPublicProducts();
	}

	return mapRowsWithImages(supabase, data);
}

export async function logInventoryTransaction(input: InventoryTransactionInput): Promise<void> {
  const supabase = createServerSupabaseClient();
  if (!supabase) return;

  await supabase.from('inventory_transactions').insert({
    product_code: input.productCode,
    previous_qty: input.previousQty,
    new_qty: input.newQty,
    changed_by: input.changedBy ?? null,
    note: input.note ?? null,
    source: 'manual'
  });
}

export function getComputedStockStatus(
	stockQty: number | null | undefined
): Exclude<InventoryStockStatus, 'not_found'> {
	return computeStockStatus(stockQty);
}

export interface CreateProductInput {
	productCode: string;
	name: string;
	capType: 'cap_1_warna' | 'cap_2_warna';
	colorVariant: string;
	sizeLengthCm: number;
	sizeWidthCm: number;
	sizeNote: string;
	price: number;
	stockQty: number | null;
	imageUrl?: string | null;
	images?: ProductImageInput[];
	description?: string | null;
	isFeatured: boolean;
	isActive: boolean;
}

export interface UpdateStockInput {
	productCode: string;
	stockQty: number | null;
}

export async function createProduct(input: CreateProductInput): Promise<{
	success: boolean;
	message: string;
	productId?: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const normalizedImages = (input.images ?? []).filter((image) => image.imageUrl.trim() !== '');
	const coverImageUrl =
		normalizedImages.find((image) => image.isPrimary)?.imageUrl ??
		normalizedImages[0]?.imageUrl ??
		input.imageUrl ??
		null;

	const { data, error } = await supabase
		.from('products')
		.insert({
		product_code: input.productCode,
		name: input.name,
		product_type: 'batik_cap',
		cap_type: input.capType,
		color_variant: input.colorVariant,
		size_length_cm: input.sizeLengthCm,
		size_width_cm: input.sizeWidthCm,
		size_note: input.sizeNote,
		price: input.price,
		stock_qty: input.stockQty,
		stock_status: computeStockStatus(input.stockQty),
		image_url: coverImageUrl,
		description: input.description ?? null,
		is_featured: input.isFeatured,
		is_active: input.isActive,
		source: 'manual'
	})
		.select('id')
		.single();

	if (error) {
		return {
			success: false,
			message: error.message
		};
	}

	const productImages =
		normalizedImages.length > 0
			? normalizedImages
			: coverImageUrl
				? [{ imageUrl: coverImageUrl, storagePath: null, isPrimary: true }]
				: [];

	if (data?.id && productImages.length > 0) {
		const hasExplicitPrimary = productImages.some((image) => image.isPrimary);
		const { error: imageError } = await supabase.from('product_images').insert(
			productImages.map((image, index) => ({
				product_id: data.id,
				image_url: image.imageUrl,
				storage_path: image.storagePath ?? null,
				is_primary: image.isPrimary || (!hasExplicitPrimary && index === 0)
			}))
		);

		if (imageError) {
			return {
				success: false,
				message: imageError.message
			};
		}
	}

	return {
		success: true,
		message: 'Produk berhasil ditambahkan.',
		productId: data?.id
	};
}

export async function updateStockByProductCode(input: UpdateStockInput): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { error } = await supabase
		.from('products')
		.update({
			stock_qty: input.stockQty,
			stock_status: computeStockStatus(input.stockQty)
		})
		.eq('product_code', input.productCode);

	if (error) {
		return {
			success: false,
			message: error.message
		};
	}

	return {
		success: true,
		message: 'Stok produk berhasil diperbarui.'
	};
}

export async function toggleProductActive(productCode: string, isActive: boolean): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { error } = await supabase
		.from('products')
		.update({
			is_active: isActive
		})
		.eq('product_code', productCode);

	if (error) {
		return {
			success: false,
			message: error.message
		};
	}

	return {
		success: true,
		message: isActive ? 'Produk berhasil diaktifkan.' : 'Produk berhasil disembunyikan.'
	};
}

export async function deleteProductByProductCode(productCode: string): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { error } = await supabase.from('products').delete().eq('product_code', productCode);

	if (error) {
		return {
			success: false,
			message: error.message
		};
	}

	return {
		success: true,
		message: 'Produk berhasil dihapus.'
	};
}

export interface UpdateProductInput {
	productCode: string;
	name: string;
	capType: 'cap_1_warna' | 'cap_2_warna';
	colorVariant: string;
	sizeLengthCm: number;
	sizeWidthCm: number;
	sizeNote: string;
	price: number;
	stockQty: number | null;
	imageUrl?: string | null;
	description?: string | null;
	isFeatured: boolean;
	isActive: boolean;
}

export async function updateProductByProductCode(input: UpdateProductInput): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { error } = await supabase
		.from('products')
		.update({
			name: input.name,
			cap_type: input.capType,
			color_variant: input.colorVariant,
			size_length_cm: input.sizeLengthCm,
			size_width_cm: input.sizeWidthCm,
			size_note: input.sizeNote,
			price: input.price,
			stock_qty: input.stockQty,
			stock_status: computeStockStatus(input.stockQty),
			image_url: input.imageUrl ?? null,
			description: input.description ?? null,
			is_featured: input.isFeatured,
			is_active: input.isActive
		})
		.eq('product_code', input.productCode);

	if (error) {
		return {
			success: false,
			message: error.message
		};
	}

	return {
		success: true,
		message: 'Produk berhasil diperbarui.'
	};
}

export async function updateProductImageByProductCode(productCode: string, imageUrl: string): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { error } = await supabase
		.from('products')
		.update({
			image_url: imageUrl
		})
		.eq('product_code', productCode);

	if (error) {
		return {
			success: false,
			message: error.message
		};
	}

	return {
		success: true,
		message: 'Foto produk berhasil diperbarui.'
	};
}

export async function addProductImagesByProductCode(
	productCode: string,
	images: ProductImageInput[]
): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const normalizedImages = images.filter((image) => image.imageUrl.trim() !== '');
	if (normalizedImages.length === 0) {
		return {
			success: false,
			message: 'Gambar belum dipilih.'
		};
	}

	const { data: product, error: productError } = await supabase
		.from('products')
		.select('id, image_url')
		.eq('product_code', productCode)
		.maybeSingle();

	if (productError || !product) {
		return {
			success: false,
			message: productError?.message ?? 'Produk tidak ditemukan.'
		};
	}

	const { data: existingImages } = await supabase
		.from('product_images')
		.select('id')
		.eq('product_id', product.id)
		.limit(1);

	const shouldSetFirstAsPrimary = !product.image_url && (!existingImages || existingImages.length === 0);

	const { error: insertError } = await supabase.from('product_images').insert(
		normalizedImages.map((image, index) => ({
			product_id: product.id,
			image_url: image.imageUrl,
			storage_path: image.storagePath ?? null,
			is_primary: image.isPrimary || (shouldSetFirstAsPrimary && index === 0)
		}))
	);

	if (insertError) {
		return {
			success: false,
			message: insertError.message
		};
	}

	if (shouldSetFirstAsPrimary) {
		await supabase
			.from('products')
			.update({ image_url: normalizedImages[0].imageUrl })
			.eq('product_code', productCode);
	}

	return {
		success: true,
		message: `${normalizedImages.length} gambar produk berhasil ditambahkan.`
	};
}

export async function setPrimaryProductImageById(
	productCode: string,
	imageId: string
): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { data: product, error: productError } = await supabase
		.from('products')
		.select('id')
		.eq('product_code', productCode)
		.maybeSingle();

	if (productError || !product) {
		return {
			success: false,
			message: productError?.message ?? 'Produk tidak ditemukan.'
		};
	}

	const { data: image, error: imageError } = await supabase
		.from('product_images')
		.select('id, image_url')
		.eq('id', imageId)
		.eq('product_id', product.id)
		.maybeSingle();

	if (imageError || !image) {
		return {
			success: false,
			message: imageError?.message ?? 'Gambar produk tidak ditemukan.'
		};
	}

	const { error: resetError } = await supabase
		.from('product_images')
		.update({ is_primary: false })
		.eq('product_id', product.id);

	if (resetError) {
		return {
			success: false,
			message: resetError.message
		};
	}

	const { error: updateImageError } = await supabase
		.from('product_images')
		.update({ is_primary: true })
		.eq('id', image.id);

	if (updateImageError) {
		return {
			success: false,
			message: updateImageError.message
		};
	}

	const { error: updateProductError } = await supabase
		.from('products')
		.update({ image_url: image.image_url })
		.eq('id', product.id);

	if (updateProductError) {
		return {
			success: false,
			message: updateProductError.message
		};
	}

	return {
		success: true,
		message: 'Cover produk berhasil diperbarui.'
	};
}

export async function deleteProductImageById(
	productCode: string,
	imageId: string
): Promise<{
	success: boolean;
	message: string;
}> {
	const supabase = createAdminSupabaseClient();

	if (!supabase) {
		return {
			success: false,
			message: 'Supabase admin client belum dikonfigurasi.'
		};
	}

	const { data: product, error: productError } = await supabase
		.from('products')
		.select('id, image_url')
		.eq('product_code', productCode)
		.maybeSingle();

	if (productError || !product) {
		return {
			success: false,
			message: productError?.message ?? 'Produk tidak ditemukan.'
		};
	}

	const { data: image, error: imageError } = await supabase
		.from('product_images')
		.select('id, image_url, is_primary')
		.eq('id', imageId)
		.eq('product_id', product.id)
		.maybeSingle();

	if (imageError || !image) {
		return {
			success: false,
			message: imageError?.message ?? 'Gambar produk tidak ditemukan.'
		};
	}

	const { error: deleteError } = await supabase.from('product_images').delete().eq('id', image.id);

	if (deleteError) {
		return {
			success: false,
			message: deleteError.message
		};
	}

	if (image.is_primary || product.image_url === image.image_url) {
		const { data: remainingImages } = await supabase
			.from('product_images')
			.select('id, image_url, is_primary, created_at')
			.eq('product_id', product.id)
			.order('is_primary', { ascending: false })
			.order('created_at', { ascending: true });

		const nextCover = remainingImages?.[0] ?? null;

		if (nextCover) {
			await supabase.from('product_images').update({ is_primary: true }).eq('id', nextCover.id);
		}

		await supabase
			.from('products')
			.update({ image_url: nextCover?.image_url ?? null })
			.eq('id', product.id);
	}

	return {
		success: true,
		message: 'Gambar produk berhasil dihapus.'
	};
}
