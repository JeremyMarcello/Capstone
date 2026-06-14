import { fail } from '@sveltejs/kit';
import {
	getAdminActorId,
	requireAdmin,
	getString,
	getNumber,
	getNullableNumber,
	parseCapType
} from '$lib/server/admin';
import { logAdminActivity } from '$lib/services/adminLogService';
import {
	addProductImagesByProductCode,
	createProduct,
	deleteProductImageById,
	deleteProductByProductCode,
	getAdminProducts,
	setPrimaryProductImageById,
	updateProductByProductCode,
	updateStockByProductCode,
	type ProductImageInput
} from '$lib/services/inventoryService';
import { uploadProductImage as uploadSingleProductImage } from '$lib/services/uploadService';

export const load = async ({ locals }) => {
	requireAdmin(locals.auth);

	const products = await getAdminProducts();

	return {
		products
	};
};

function getImageFiles(formData: FormData, ...fieldNames: string[]): File[] {
	return fieldNames.flatMap((fieldName) =>
		formData
			.getAll(fieldName)
			.filter((value): value is File => value instanceof File && value.size > 0)
	);
}

function getManualImageUrls(formData: FormData): string[] {
	const rawValues = [...formData.getAll('image_urls'), ...formData.getAll('image_url')].map((value) =>
		String(value ?? '')
	);

	return Array.from(
		new Set(
			rawValues
				.flatMap((value) => value.split(/[\r\n,]+/))
				.map((value) => value.trim())
				.filter(Boolean)
		)
	);
}

async function uploadProductImages(files: File[], productCode: string): Promise<{
	success: boolean;
	message: string;
	images: ProductImageInput[];
	paths: string[];
}> {
	const images: ProductImageInput[] = [];
	const paths: string[] = [];

	for (const file of files) {
		const uploadResult = await uploadSingleProductImage(file, productCode);

		if (!uploadResult.success || !uploadResult.publicUrl) {
			return {
				success: false,
				message: uploadResult.message,
				images: [],
				paths
			};
		}

		images.push({
			imageUrl: uploadResult.publicUrl,
			storagePath: uploadResult.path
		});

		if (uploadResult.path) paths.push(uploadResult.path);
	}

	return {
		success: true,
		message: 'Gambar produk berhasil diunggah.',
		images,
		paths
	};
}

export const actions = {
	createProduct: async ({ request, locals }) => {
        requireAdmin(locals.auth);

        const formData = await request.formData();

        const capType = parseCapType(getString(formData, 'cap_type'));
        const productCode = getString(formData, 'product_code').toUpperCase();
        const colorVariant = getString(formData, 'color_variant');
        const price = getNumber(formData, 'price');
        const imageFiles = getImageFiles(formData, 'image_files', 'image_file');

        if (!capType) return fail(400, { message: 'Jenis cap tidak valid.' });
        if (!productCode || !colorVariant) {
            return fail(400, { message: 'Kode produk dan warna wajib diisi.' });
        }
        if (price <= 0) return fail(400, { message: 'Harga produk wajib lebih dari 0.' });

        const name =
            getString(formData, 'name') ||
            `${capType === 'cap_1_warna' ? 'Cap 1 Warna' : 'Cap 2 Warna'} ${colorVariant}`;

        const uploadResult = await uploadProductImages(imageFiles, productCode);

        if (!uploadResult.success) {
            return fail(400, {
                message: uploadResult.message
            });
        }

        const manualImages: ProductImageInput[] = getManualImageUrls(formData).map((imageUrl) => ({
            imageUrl,
            storagePath: null
        }));
        const productImages = [...uploadResult.images, ...manualImages].map((image, index) => ({
            ...image,
            isPrimary: index === 0
        }));
        const imageUrl = productImages[0]?.imageUrl ?? null;

        const result = await createProduct({
            productCode,
            name,
            capType,
            colorVariant,
            sizeLengthCm: getNumber(formData, 'size_length_cm') || 205,
            sizeWidthCm: getNumber(formData, 'size_width_cm') || 110,
            sizeNote: getString(formData, 'size_note') || 'Kurang lebih 205 x 110 cm',
            price,
            stockQty: getNullableNumber(formData, 'stock_qty'),
            imageUrl,
            images: productImages,
            description: getString(formData, 'description') || null,
            isFeatured: false,
            isActive: formData.get('is_active') === 'on'
        });

        if (!result.success) return fail(400, { message: result.message });

        await logAdminActivity({
            actorId: getAdminActorId(locals.auth),
            action: 'create',
            entityType: 'product',
            entityId: productCode,
            metadata: { name, capType, colorVariant, imageCount: productImages.length }
        });

        return {
            message: imageUrl
                ? 'Produk dan foto berhasil ditambahkan.'
                : 'Produk berhasil ditambahkan.'
        };
    },

	updateProduct: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();

		const productCode = getString(formData, 'product_code');
		const capType = parseCapType(getString(formData, 'cap_type'));
		const name = getString(formData, 'name');
		const colorVariant = getString(formData, 'color_variant');
		const price = getNumber(formData, 'price');

		if (!productCode) return fail(400, { message: 'Kode produk tidak ditemukan.' });
		if (!capType) return fail(400, { message: 'Jenis cap tidak valid.' });
		if (!name || !colorVariant) return fail(400, { message: 'Nama produk dan warna wajib diisi.' });
		if (price <= 0) return fail(400, { message: 'Harga produk wajib lebih dari 0.' });

		const result = await updateProductByProductCode({
			productCode,
			name,
			capType,
			colorVariant,
			sizeLengthCm: getNumber(formData, 'size_length_cm') || 205,
			sizeWidthCm: getNumber(formData, 'size_width_cm') || 110,
			sizeNote: getString(formData, 'size_note') || 'Kurang lebih 205 x 110 cm',
			price,
			stockQty: getNullableNumber(formData, 'stock_qty'),
			imageUrl: getString(formData, 'image_url') || null,
			description: getString(formData, 'description') || null,
			isFeatured: false,
			isActive: formData.get('is_active') === 'on'
		});

		if (!result.success) return fail(400, { message: result.message });

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'update',
			entityType: 'product',
			entityId: productCode,
			metadata: { name, capType, colorVariant }
		});

		return { message: result.message };
	},

	updateStock: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const productCode = getString(formData, 'product_code');

		if (!productCode) return fail(400, { message: 'Kode produk tidak ditemukan.' });

		const result = await updateStockByProductCode({
			productCode,
			stockQty: getNullableNumber(formData, 'stock_qty')
		});

		if (!result.success) return fail(400, { message: result.message });

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'update_stock',
			entityType: 'product',
			entityId: productCode,
			metadata: { stockQty: getNullableNumber(formData, 'stock_qty') }
		});

		return { message: result.message };
	},

	uploadProductImage: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const productCode = getString(formData, 'product_code');
		const imageFiles = getImageFiles(formData, 'image_files', 'image_file');

		if (!productCode) return fail(400, { message: 'Kode produk tidak ditemukan.' });
		if (imageFiles.length === 0) return fail(400, { message: 'File gambar tidak valid.' });

		const uploadResult = await uploadProductImages(imageFiles, productCode);

		if (!uploadResult.success) {
			return fail(400, { message: uploadResult.message });
		}

		const updateResult = await addProductImagesByProductCode(productCode, uploadResult.images);

		if (!updateResult.success) {
			return fail(400, { message: updateResult.message });
		}

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'upload_image',
			entityType: 'product',
			entityId: productCode,
			metadata: { storagePaths: uploadResult.paths }
		});

		return { message: updateResult.message };
	},

	setCoverImage: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const productCode = getString(formData, 'product_code');
		const imageId = getString(formData, 'image_id');

		if (!productCode || !imageId) return fail(400, { message: 'Data cover tidak lengkap.' });

		const result = await setPrimaryProductImageById(productCode, imageId);

		if (!result.success) return fail(400, { message: result.message });

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'set_cover_image',
			entityType: 'product',
			entityId: productCode,
			metadata: { imageId }
		});

		return { message: result.message };
	},

	deleteProductImage: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const productCode = getString(formData, 'product_code');
		const imageId = getString(formData, 'image_id');

		if (!productCode || !imageId) return fail(400, { message: 'Data gambar tidak lengkap.' });

		const result = await deleteProductImageById(productCode, imageId);

		if (!result.success) return fail(400, { message: result.message });

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'delete_image',
			entityType: 'product',
			entityId: productCode,
			metadata: { imageId }
		});

		return { message: result.message };
	},

	deleteProduct: async ({ request, locals }) => {
		requireAdmin(locals.auth);

		const formData = await request.formData();
		const productCode = getString(formData, 'product_code');

		if (!productCode) return fail(400, { message: 'Kode produk tidak ditemukan.' });

		const result = await deleteProductByProductCode(productCode);

		if (!result.success) return fail(400, { message: result.message });

		await logAdminActivity({
			actorId: getAdminActorId(locals.auth),
			action: 'delete',
			entityType: 'product',
			entityId: productCode
		});

		return { message: result.message };
	}
};
