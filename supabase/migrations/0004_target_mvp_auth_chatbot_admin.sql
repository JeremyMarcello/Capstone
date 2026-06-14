alter type public.user_role add value if not exists 'owner';

alter table public.profiles
add column if not exists email text,
add column if not exists username text,
add column if not exists whatsapp_number text,
add column if not exists last_login_at timestamptz;

update public.profiles p
set email = u.email
from auth.users u
where p.id = u.id
  and p.email is null;

create unique index if not exists idx_profiles_email_unique
on public.profiles (lower(email))
where email is not null;

create unique index if not exists idx_profiles_username_unique
on public.profiles (lower(username))
where username is not null;

do $$
begin
	if not exists (
		select 1
		from pg_constraint
		where conname = 'profiles_username_min_length'
			and conrelid = 'public.profiles'::regclass
	) then
		alter table public.profiles
		add constraint profiles_username_min_length
		check (username is null or char_length(username) >= 3);
	end if;
end $$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
	select exists (
		select 1
		from public.profiles p
		where p.id = auth.uid() and p.role::text in ('admin', 'owner')
	);
$$;

alter table public.chat_sessions
add column if not exists customer_id uuid references public.profiles(id) on delete set null,
add column if not exists customer_email text,
add column if not exists customer_username text;

create index if not exists idx_chat_sessions_customer_id
on public.chat_sessions(customer_id);

create index if not exists idx_chat_sessions_customer_email
on public.chat_sessions(customer_email);

create index if not exists idx_chat_sessions_customer_username
on public.chat_sessions(customer_username);

alter table public.chat_messages
drop constraint if exists chat_messages_sender_check;

alter table public.chat_messages
add constraint chat_messages_sender_check
check (sender in ('user', 'assistant', 'admin', 'system'));

create table if not exists public.chatbot_prompts (
	id uuid primary key default gen_random_uuid(),
	name text not null,
	prompt_text text not null,
	model_name text not null default 'gemma-4-26b-a4b-it',
	is_active boolean not null default false,
	created_by uuid references public.profiles(id) on delete set null,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create unique index if not exists idx_chatbot_prompts_single_active
on public.chatbot_prompts (is_active)
where is_active = true;

create table if not exists public.chatbot_knowledge_base (
	id uuid primary key default gen_random_uuid(),
	title text not null,
	content text not null,
	tags text[] not null default '{}',
	is_active boolean not null default true,
	created_by uuid references public.profiles(id) on delete set null,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now()
);

create index if not exists idx_chatbot_knowledge_base_active
on public.chatbot_knowledge_base(is_active);

create table if not exists public.admin_activity_logs (
	id uuid primary key default gen_random_uuid(),
	actor_id uuid references public.profiles(id) on delete set null,
	action text not null,
	entity_type text not null,
	entity_id text,
	metadata jsonb not null default '{}'::jsonb,
	created_at timestamptz not null default now()
);

create index if not exists idx_admin_activity_logs_actor
on public.admin_activity_logs(actor_id);

create index if not exists idx_admin_activity_logs_created_at
on public.admin_activity_logs(created_at desc);

drop trigger if exists trg_chatbot_prompts_updated_at on public.chatbot_prompts;
create trigger trg_chatbot_prompts_updated_at
before update on public.chatbot_prompts
for each row execute function public.set_updated_at();

drop trigger if exists trg_chatbot_knowledge_base_updated_at on public.chatbot_knowledge_base;
create trigger trg_chatbot_knowledge_base_updated_at
before update on public.chatbot_knowledge_base
for each row execute function public.set_updated_at();

insert into public.chatbot_prompts (name, prompt_text, model_name, is_active)
select
	'Default Batik HM Akmal Assistant',
	'You are the Batik HM Akmal product assistant. Answer in Indonesian, use only approved catalog, store, and knowledge document facts, and tell customers when stock must be confirmed by admin.',
	'gemma-4-26b-a4b-it',
	true
where not exists (select 1 from public.chatbot_prompts where is_active = true);

insert into public.chatbot_knowledge_base (title, content, tags, is_active)
select docs.title, docs.content, docs.tags, docs.is_active
from (
	values
		(
			'Dokumen Pemesanan Online',
			'Pemesanan online dilakukan setelah pelanggan mengonfirmasi stok melalui chatbot atau WhatsApp admin. Admin mengarahkan detail pesanan, alamat, dan tahap berikutnya setelah stok tersedia dipastikan.',
			array['pesan', 'online'],
			true
		),
		(
			'Dokumen Kunjungan Toko',
			'Pelanggan dapat membeli langsung di alamat toko pada jam operasional. Arahkan pelanggan untuk mengecek ketersediaan motif atau warna lebih dulu jika mencari produk tertentu.',
			array['beli', 'toko', 'langsung'],
			true
		),
		(
			'Dokumen Pengiriman',
			'Pengiriman tersedia setelah stok, detail pesanan, dan tujuan pelanggan dikonfirmasi oleh admin. Chatbot tidak memberikan nomor resi atau estimasi final tanpa konfirmasi admin.',
			array['kirim', 'pengiriman'],
			true
		)
) as docs(title, content, tags, is_active)
where not exists (
	select 1
	from public.chatbot_knowledge_base kb
	where kb.title = docs.title
);

alter table public.chatbot_prompts enable row level security;
alter table public.chatbot_knowledge_base enable row level security;
alter table public.admin_activity_logs enable row level security;

grant usage on schema public to anon, authenticated;
grant select on public.company_settings, public.products, public.product_images, public.services to anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select, insert on public.chat_sessions, public.chat_messages to authenticated;
grant select on public.chatbot_prompts, public.chatbot_knowledge_base to authenticated;
grant select, insert, update, delete on public.products, public.product_images, public.company_settings, public.services, public.inventory_transactions, public.inventory_sync_logs to authenticated;
grant select, insert, update, delete on public.chatbot_prompts, public.chatbot_knowledge_base to authenticated;
grant select, insert on public.admin_activity_logs to authenticated;

drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own"
on public.profiles
for insert
to authenticated
with check (id = auth.uid());

drop policy if exists "chat sessions public insert" on public.chat_sessions;
drop policy if exists "chat messages public insert" on public.chat_messages;

drop policy if exists "chat sessions customer select own" on public.chat_sessions;
create policy "chat sessions customer select own"
on public.chat_sessions
for select
to authenticated
using (customer_id = auth.uid());

drop policy if exists "chat sessions customer insert own" on public.chat_sessions;
create policy "chat sessions customer insert own"
on public.chat_sessions
for insert
to authenticated
with check (customer_id = auth.uid());

drop policy if exists "chat messages customer select own" on public.chat_messages;
create policy "chat messages customer select own"
on public.chat_messages
for select
to authenticated
using (
	exists (
		select 1
		from public.chat_sessions cs
		where cs.id = session_id and cs.customer_id = auth.uid()
	)
);

drop policy if exists "chat messages customer insert own" on public.chat_messages;
create policy "chat messages customer insert own"
on public.chat_messages
for insert
to authenticated
with check (
	exists (
		select 1
		from public.chat_sessions cs
		where cs.id = session_id and cs.customer_id = auth.uid()
	)
);

drop policy if exists "chatbot prompts active read" on public.chatbot_prompts;
create policy "chatbot prompts active read"
on public.chatbot_prompts
for select
to authenticated
using (is_active = true or public.is_admin());

drop policy if exists "chatbot prompts admin manage" on public.chatbot_prompts;
create policy "chatbot prompts admin manage"
on public.chatbot_prompts
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "chatbot knowledge active read" on public.chatbot_knowledge_base;
create policy "chatbot knowledge active read"
on public.chatbot_knowledge_base
for select
to authenticated
using (is_active = true or public.is_admin());

drop policy if exists "chatbot knowledge admin manage" on public.chatbot_knowledge_base;
create policy "chatbot knowledge admin manage"
on public.chatbot_knowledge_base
for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admin logs staff read" on public.admin_activity_logs;
create policy "admin logs staff read"
on public.admin_activity_logs
for select
to authenticated
using (public.is_admin());

drop policy if exists "admin logs staff insert" on public.admin_activity_logs;
create policy "admin logs staff insert"
on public.admin_activity_logs
for insert
to authenticated
with check (public.is_admin());
