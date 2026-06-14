import { generateRuleBasedReply } from '$lib/services/chatbot/engine';
import { getActiveChatbotConfig } from '$lib/services/chatbot/configService';
import { generateGoogleAiReply } from '$lib/services/chatbot/googleAi';
import { persistChatSessionAndMessages } from '$lib/services/chatbot/persistence';
import { getCompanySettings } from '$lib/services/companyService';
import { getPublicProducts } from '$lib/services/inventoryService';
import { json } from '@sveltejs/kit';
import { randomUUID } from 'crypto';
import { z } from 'zod';

const ChatRequestSchema = z.object({
	message: z.string().min(1),
	sessionId: z.string().uuid().optional().nullable(),
	productCode: z.string().optional().nullable(),
	customerName: z.string().optional().nullable(),
	customerWhatsapp: z.string().optional().nullable(),
	productName: z.string().optional().nullable(),
	productColor: z.string().optional().nullable()
});

export const POST = async ({ request, getClientAddress, locals }) => {
	if (!locals.auth) {
		return json({ error: 'Authentication required' }, { status: 401 });
	}

	const payload = await request.json();
	const parsed = ChatRequestSchema.safeParse(payload);

	if (!parsed.success) {
		return json({ error: 'Invalid payload' }, { status: 400 });
	}

	const sessionId = parsed.data.sessionId ?? randomUUID();
	const [products, company, config] = await Promise.all([
		getPublicProducts(),
		getCompanySettings(),
		getActiveChatbotConfig()
	]);

	const fallbackResponse = generateRuleBasedReply({
		message: parsed.data.message,
		productCode: parsed.data.productCode ?? undefined,
		products
	});

	const selectedProduct = parsed.data.productCode
		? products.find((product) => product.product_code === parsed.data.productCode)
		: null;

	const aiResponse = await generateGoogleAiReply({
		prompt: config.prompt,
		knowledge: config.knowledge,
		products,
		company,
		message: parsed.data.message,
		productContext: {
			productCode: parsed.data.productCode ?? selectedProduct?.product_code ?? null,
			productName: parsed.data.productName ?? selectedProduct?.name ?? null,
			productColor: parsed.data.productColor ?? selectedProduct?.color_variant ?? null
		}
	});

	const answer = aiResponse.answer ?? fallbackResponse.answer;

	const persistence = await persistChatSessionAndMessages({
		sessionId,
		visitorToken: getClientAddress(),
		customerId: locals.auth.profile.id,
		customerEmail: locals.auth.profile.email,
		customerUsername: locals.auth.profile.username,
		userMessage: parsed.data.message,
		assistantMessage: answer,
		customerName: locals.auth.profile.fullName || parsed.data.customerName,
		customerWhatsapp: locals.auth.profile.whatsappNumber || parsed.data.customerWhatsapp,
		productContext: {
			productCode: parsed.data.productCode ?? selectedProduct?.product_code ?? null,
			productName: parsed.data.productName ?? selectedProduct?.name ?? null,
			productColor: parsed.data.productColor ?? selectedProduct?.color_variant ?? null
		}
	});

	return json({
		answer,
		sessionId,
		intent: fallbackResponse.intent,
		storage: persistence.storage,
		source: aiResponse.answer ? 'google-ai' : 'fallback'
	});
};
