import { requireAdmin } from '$lib/server/admin';
import { getAdminProducts } from '$lib/services/inventoryService';
import { getAdminChatSessions, type ChatSessionSummary } from '$lib/services/chatbot/persistence';
import { createAdminSupabaseClient } from '$lib/supabase/admin';

type ChatAnalyticsScopeKey = 'minute' | 'day' | 'week' | 'month' | 'year' | 'all';
type TimeUnit = 'minute' | 'day' | 'week' | 'month' | 'year';

interface ChatAnalyticsPoint {
	label: string;
	count: number;
}

interface ChatAnalyticsScope {
	key: ChatAnalyticsScopeKey;
	label: string;
	description: string;
	total: number;
	peak: number;
	points: ChatAnalyticsPoint[];
}

function startOfUnit(date: Date, unit: TimeUnit): Date {
	const next = new Date(date);
	next.setMilliseconds(0);

	if (unit === 'minute') {
		next.setSeconds(0);
		return next;
	}

	next.setSeconds(0);
	next.setMinutes(0);
	next.setHours(0);

	if (unit === 'day') return next;

	if (unit === 'week') {
		const day = next.getDay();
		const mondayOffset = (day + 6) % 7;
		next.setDate(next.getDate() - mondayOffset);
		return next;
	}

	next.setDate(1);

	if (unit === 'month') return next;

	next.setMonth(0);
	return next;
}

function addUnit(date: Date, unit: TimeUnit, amount: number): Date {
	const next = new Date(date);

	if (unit === 'minute') next.setMinutes(next.getMinutes() + amount);
	if (unit === 'day') next.setDate(next.getDate() + amount);
	if (unit === 'week') next.setDate(next.getDate() + amount * 7);
	if (unit === 'month') next.setMonth(next.getMonth() + amount);
	if (unit === 'year') next.setFullYear(next.getFullYear() + amount);

	return next;
}

function toValidDate(value: string | null | undefined): Date | null {
	if (!value) return null;

	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

function formatPointLabel(date: Date, unit: TimeUnit): string {
	if (unit === 'minute') {
		return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
	}

	if (unit === 'day') {
		return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
	}

	if (unit === 'week') {
		return date.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
	}

	if (unit === 'month') {
		return date.toLocaleDateString('id-ID', { month: 'short', year: '2-digit' });
	}

	return date.toLocaleDateString('id-ID', { year: 'numeric' });
}

function buildRollingScope(params: {
	key: ChatAnalyticsScopeKey;
	label: string;
	description: string;
	unit: TimeUnit;
	bucketCount: number;
	now: Date;
	sessionDates: Date[];
}): ChatAnalyticsScope {
	const end = startOfUnit(params.now, params.unit);
	const points: ChatAnalyticsPoint[] = [];

	for (let index = params.bucketCount - 1; index >= 0; index -= 1) {
		const start = addUnit(end, params.unit, -index);
		const next = addUnit(start, params.unit, 1);
		const count = params.sessionDates.filter((date) => date >= start && date < next).length;

		points.push({
			label: formatPointLabel(start, params.unit),
			count
		});
	}

	const total = points.reduce((sum, point) => sum + point.count, 0);

	return {
		key: params.key,
		label: params.label,
		description: params.description,
		total,
		peak: Math.max(0, ...points.map((point) => point.count)),
		points
	};
}

function buildAllTimeScope(sessionDates: Date[], now: Date): ChatAnalyticsScope {
	const currentYear = now.getFullYear();
	const years = sessionDates.map((date) => date.getFullYear());
	const firstYear = years.length > 0 ? Math.min(...years) : currentYear;
	const lastYear = years.length > 0 ? Math.max(currentYear, ...years) : currentYear;
	const points: ChatAnalyticsPoint[] = [];

	for (let year = firstYear; year <= lastYear; year += 1) {
		points.push({
			label: String(year),
			count: sessionDates.filter((date) => date.getFullYear() === year).length
		});
	}

	const total = points.reduce((sum, point) => sum + point.count, 0);

	return {
		key: 'all',
		label: 'Seluruh',
		description: 'Semua chat sejak data tersedia',
		total,
		peak: Math.max(0, ...points.map((point) => point.count)),
		points
	};
}

function buildChatAnalytics(chatSessions: ChatSessionSummary[]) {
	const now = new Date();
	const sessionDates = chatSessions
		.map((session) => toValidDate(session.created_at ?? session.last_message_at))
		.filter((date): date is Date => Boolean(date));

	return {
		defaultScope: 'day' as ChatAnalyticsScopeKey,
		total: sessionDates.length,
		scopes: [
			buildRollingScope({
				key: 'minute',
				label: 'Per 1 Menit',
				description: '60 menit terakhir, 1 bucket = 1 menit',
				unit: 'minute',
				bucketCount: 60,
				now,
				sessionDates
			}),
			buildRollingScope({
				key: 'day',
				label: 'Per Hari',
				description: '30 hari terakhir, 1 bucket = 1 hari',
				unit: 'day',
				bucketCount: 30,
				now,
				sessionDates
			}),
			buildRollingScope({
				key: 'week',
				label: 'Per Minggu',
				description: '12 minggu terakhir, 1 bucket = 1 minggu',
				unit: 'week',
				bucketCount: 12,
				now,
				sessionDates
			}),
			buildRollingScope({
				key: 'month',
				label: 'Per Bulan',
				description: '12 bulan terakhir, 1 bucket = 1 bulan',
				unit: 'month',
				bucketCount: 12,
				now,
				sessionDates
			}),
			buildRollingScope({
				key: 'year',
				label: 'Per Tahun',
				description: '5 tahun terakhir, 1 bucket = 1 tahun',
				unit: 'year',
				bucketCount: 5,
				now,
				sessionDates
			}),
			buildAllTimeScope(sessionDates, now)
		]
	};
}

export const load = async ({ locals }) => {
	requireAdmin(locals.auth);

	const [products, chatSessions] = await Promise.all([
		getAdminProducts(),
		getAdminChatSessions(5000)
	]);

	const supabase = createAdminSupabaseClient();

	let inventoryTransactionCount = 0;

	if (supabase) {
		const { count } = await supabase
			.from('inventory_transactions')
			.select('id', { count: 'exact', head: true });

		inventoryTransactionCount = count ?? 0;
	}

	return {
		products,
		chatSessions,
		chatAnalytics: buildChatAnalytics(chatSessions),
		inventoryTransactionCount
	};
};
