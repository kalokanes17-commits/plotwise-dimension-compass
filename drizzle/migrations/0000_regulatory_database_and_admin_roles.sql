create type public.app_role as enum ('admin', 'user');

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;
grant execute on function public.has_role(uuid, public.app_role) to authenticated;

create policy "Users read own roles" on public.user_roles
  for select to authenticated using (auth.uid() = user_id);
create policy "Admins read all roles" on public.user_roles
  for select to authenticated using (public.has_role(auth.uid(), 'admin'));

-- First account to sign up becomes admin
create or replace function public.assign_first_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (select 1 from public.user_roles where role = 'admin') then
    insert into public.user_roles (user_id, role) values (new.id, 'admin');
  end if;
  return new;
end;
$$;
create trigger on_auth_user_created_assign_admin
  after insert on auth.users
  for each row execute function public.assign_first_admin();

create type public.doc_status as enum ('active', 'superseded', 'inactive');
create type public.verification_status as enum ('verified', 'pending_review', 'unverified');
create type public.norm_category as enum ('residential', 'public', 'doors-windows', 'stairs-corridors', 'accessibility', 'sanitary');

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end; $$;

create table public.regulatory_documents (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  title_ru text not null,
  title_kz text,
  publication_info text,
  source_url text,
  file_path text,
  status public.doc_status not null default 'active',
  superseded_by text,
  last_verified_at date,
  notes text,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.regulatory_documents to anon, authenticated;
grant insert, update, delete on public.regulatory_documents to authenticated;
grant all on public.regulatory_documents to service_role;
alter table public.regulatory_documents enable row level security;
create policy "Anyone reads documents" on public.regulatory_documents for select to anon, authenticated using (true);
create policy "Admins insert documents" on public.regulatory_documents for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins update documents" on public.regulatory_documents for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete documents" on public.regulatory_documents for delete to authenticated using (public.has_role(auth.uid(), 'admin'));
create trigger regulatory_documents_touch before update on public.regulatory_documents
  for each row execute function public.touch_updated_at();

create table public.regulatory_clauses (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.regulatory_documents(id) on delete cascade,
  category public.norm_category not null,
  section text,
  clause text not null,
  requirement_ru text not null,
  requirement_kz text,
  is_exact_quote boolean not null default true,
  applicability_ru text,
  applicability_kz text,
  value_text text,
  keywords text,
  verification_status public.verification_status not null default 'pending_review',
  last_verified_at date,
  verified_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index regulatory_clauses_document_idx on public.regulatory_clauses(document_id);
grant select on public.regulatory_clauses to anon, authenticated;
grant insert, update, delete on public.regulatory_clauses to authenticated;
grant all on public.regulatory_clauses to service_role;
alter table public.regulatory_clauses enable row level security;
create policy "Anyone reads clauses" on public.regulatory_clauses for select to anon, authenticated using (true);
create policy "Admins insert clauses" on public.regulatory_clauses for insert to authenticated with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins update clauses" on public.regulatory_clauses for update to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));
create policy "Admins delete clauses" on public.regulatory_clauses for delete to authenticated using (public.has_role(auth.uid(), 'admin'));
create trigger regulatory_clauses_touch before update on public.regulatory_clauses
  for each row execute function public.touch_updated_at();

-- Storage: anyone can read official document files; only admins write
create policy "Anyone reads regulatory files" on storage.objects for select to anon, authenticated
  using (bucket_id = 'regulatory-docs');
create policy "Admins upload regulatory files" on storage.objects for insert to authenticated
  with check (bucket_id = 'regulatory-docs' and public.has_role(auth.uid(), 'admin'));
create policy "Admins update regulatory files" on storage.objects for update to authenticated
  using (bucket_id = 'regulatory-docs' and public.has_role(auth.uid(), 'admin'));
create policy "Admins delete regulatory files" on storage.objects for delete to authenticated
  using (bucket_id = 'regulatory-docs' and public.has_role(auth.uid(), 'admin'));

-- Seed: one real document read on adilet.zan.kz, which states it is no longer in force.
insert into public.regulatory_documents (code, title_ru, publication_info, source_url, status, superseded_by, last_verified_at, notes)
values (
  'СН РК 3.02-01-2018',
  'Здания жилые многоквартирные',
  'Утверждены приказом Комитета по делам строительства и ЖКХ от 04.07.2018 № 131-нқ (приложение 1)',
  'https://adilet.zan.kz/rus/docs/V1800017157',
  'superseded',
  'Приказ утратил силу приказом от 26.05.2023 № 88-нқ (по данным adilet.zan.kz); действующую редакцию норм нужно определить и добавить отдельно',
  current_date,
  'Статус «утратил силу» прочитан на странице Әділет. Пункты этой редакции не используются как действующие.'
);