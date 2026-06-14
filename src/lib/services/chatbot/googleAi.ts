import { env } from '$env/dynamic/private';
import type { CompanySettings } from '$lib/types/domain';
import type { ProductTableRow } from '$lib/types/product-table';
import { CHATBOT_MODEL, type ChatbotKnowledgeEntry, type ChatbotPrompt } from './configService';

interface GoogleAiResponse {
	candidates?: Array<{
		content?: {
			parts?: Array<{ text?: string }>;
		};
	}>;
}

function formatProducts(products: ProductTableRow[]): string {
	return products
		.slice(0, 30)
		.map((product) => {
			return [
				`Kode: ${product.product_code}`,
				`Nama: ${product.name}`,
				`Jenis: ${product.cap_type}`,
				`Warna: ${product.color_variant}`,
				`Harga: ${product.price}`,
				`Stok: ${product.stock_qty ?? 'perlu konfirmasi'} (${product.stock_status})`
			].join('; ');
		})
		.join('\n');
}

function formatKnowledge(entries: ChatbotKnowledgeEntry[]): string {
	if (entries.length === 0) return 'Tidak ada dokumen knowledge aktif tambahan.';

	return entries
		.map((entry) => {
			const tags = entry.tags.length > 0 ? ` [${entry.tags.join(', ')}]` : '';
			return `${entry.title}${tags}: ${entry.content}`;
		})
		.join('\n');
}

export async function generateGoogleAiReply(input: {
	prompt: ChatbotPrompt;
	knowledge: ChatbotKnowledgeEntry[];
	products: ProductTableRow[];
	company: CompanySettings;
	message: string;
	productContext?: {
		productCode?: string | null;
		productName?: string | null;
		productColor?: string | null;
	};
}): Promise<{ answer: string | null; error: string | null }> {
	const apiKey = env.GOOGLE_AI_API_KEY;

	if (!apiKey) {
		return { answer: null, error: 'Google AI API key belum dikonfigurasi.' };
	}

	const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(CHATBOT_MODEL)}:generateContent`;
	const productContext = input.productContext?.productCode
		? `${input.productContext.productName ?? 'Produk'} (${input.productContext.productCode}) warna ${input.productContext.productColor ?? '-'}`
		: 'Tidak ada konteks produk khusus.';

	const systemInstruction = [
		input.prompt.prompt_text,
		'',
		'Batasan:',
		'- Jawab dalam Bahasa Indonesia.',
		'- Jangan mengarang stok, harga, alamat, atau fitur di luar konteks.',
		'- Jika stok perlu dipastikan, minta pelanggan menunggu konfirmasi admin.',
		'- Jangan menawarkan checkout, pembayaran online, invoice, tracking pesanan, atau rekomendasi prediktif.'
	].join('\n');

	const promptText = [
		`Toko: ${input.company.businessName}`,
		`Alamat: ${input.company.address}`,
		`Jam operasional: ${input.company.operationHours}`,
		`WhatsApp: ${input.company.whatsappNumber}`,
		'',
		`Konteks produk terpilih: ${productContext}`,
		'',
		'Dokumen knowledge aktif:',
		formatKnowledge(input.knowledge),
		'',
		'Katalog aktif:',
		formatProducts(input.products),
		'',
		`Pertanyaan pelanggan: ${input.message}`
	].join('\n');

	try {
		const response = await fetch(endpoint, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/json',
				'x-goog-api-key': apiKey
			},
			body: JSON.stringify({
				systemInstruction: {
					parts: [{ text: systemInstruction }]
				},
				contents: [
					{
						parts: [{ text: promptText }]
					}
				],
				generationConfig: {
					temperature: 0.25,
					maxOutputTokens: 512
				}
			})
		});

		if (!response.ok) {
			return { answer: null, error: `Google AI ${CHATBOT_MODEL} error ${response.status}` };
		}

		const data = (await response.json()) as GoogleAiResponse;
		const answer =
			data.candidates?.[0]?.content?.parts
				?.map((part) => part.text ?? '')
				.join('')
				.trim() ?? '';

		return {
			answer: answer || null,
			error: answer ? null : 'Google AI response kosong.'
		};
	} catch (error) {
		return {
			answer: null,
			error: error instanceof Error ? error.message : 'Google AI request gagal.'
		};
	}
}
