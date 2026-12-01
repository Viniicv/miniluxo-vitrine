-- Execute no SQL Editor do Supabase. Bucket de imagens público "produtos" também deve ser criado.
create extension if not exists pgcrypto;
create table if not exists public.products(id uuid primary key default gen_random_uuid(),name text not null,category text not null,price numeric(10,2) not null check(price>=0),badge text,image text not null,active boolean not null default true,created_at timestamptz not null default now());
create table if not exists public.product_variants(id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id) on delete cascade,size text not null,stock integer not null default 0 check(stock>=0),unique(product_id,size));
create table if not exists public.orders(id uuid primary key default gen_random_uuid(),customer_name text not null,customer_phone text not null,baby_info text,delivery text,payment text,consultant text,status text not null default 'RESERVADO' check(status in ('RESERVADO','PAGO','CANCELADO')),total numeric(10,2) not null,items jsonb not null,created_at timestamptz not null default now());
alter table public.products enable row level security;alter table public.product_variants enable row level security;alter table public.orders enable row level security;
create policy "public can read active products" on public.products for select using (active=true or auth.role()='authenticated');
create policy "public reads variants" on public.product_variants for select using (true);
create policy "staff manage products" on public.products for all to authenticated using(true) with check(true);
create policy "staff manage variants" on public.product_variants for all to authenticated using(true) with check(true);
create policy "staff read orders" on public.orders for select to authenticated using(true);
-- RPCs security-definer com controle de estoque e bloqueio de linha, atômicos.
create or replace function public.reserve_order(payload jsonb) returns uuid language plpgsql security definer set search_path=public as $$
declare new_order uuid; item jsonb; v product_variants%rowtype; product products%rowtype; computed_total numeric:=0; begin
 for item in select * from jsonb_array_elements(payload->'items') loop
   select * into product from products where id=(item->>'product_id')::uuid and active=true; if not found then raise exception 'Produto indisponível';end if;
   select * into v from product_variants where product_id=product.id and size=item->>'size' for update; if not found or v.stock < (item->>'quantity')::int or (item->>'quantity')::int<1 then raise exception 'Estoque insuficiente para %',product.name;end if;
   update product_variants set stock=stock-(item->>'quantity')::int where id=v.id; computed_total:=computed_total+product.price*(item->>'quantity')::int;
 end loop;
 if computed_total<>(payload->>'total')::numeric then raise exception 'Total não corresponde aos preços atuais';end if;
 insert into orders(customer_name,customer_phone,baby_info,delivery,payment,consultant,status,total,items) values(payload->>'customer_name',payload->>'customer_phone',payload->>'baby_info',payload->>'delivery',payload->>'payment',payload->>'consultant','RESERVADO',computed_total,payload->'items') returning id into new_order; return new_order; end; $$;
create or replace function public.adjust_variant_stock(variant_id uuid,delta integer) returns void language plpgsql security definer set search_path=public as $$begin if auth.uid() is null then raise exception 'Acesso restrito';end if; update product_variants set stock=greatest(0,stock+delta) where id=variant_id;end;$$;
create or replace function public.confirm_order(order_id uuid) returns void language plpgsql security definer set search_path=public as $$begin if auth.uid() is null then raise exception 'Acesso restrito';end if;update orders set status='PAGO' where id=order_id and status='RESERVADO';end;$$;
create or replace function public.cancel_order(order_id uuid) returns void language plpgsql security definer set search_path=public as $$declare o orders%rowtype; item jsonb;begin if auth.uid() is null then raise exception 'Acesso restrito';end if;select * into o from orders where id=order_id for update;if o.status<>'RESERVADO' then raise exception 'Pedido não está reservado';end if;for item in select * from jsonb_array_elements(o.items) loop update product_variants set stock=stock+(item->>'quantity')::int where product_id=(item->>'product_id')::uuid and size=item->>'size';end loop;update orders set status='CANCELADO' where id=order_id;end;$$;
-- Storage: crie bucket public "produtos" e policy de upload para authenticated users.

-- Lista de Presentes Mini Luxo
create table if not exists public.gift_lists(id uuid primary key default gen_random_uuid(),slug text unique not null,mom_name text not null,mom_phone text not null,baby_name text not null,event_date date,consultant text,created_at timestamptz not null default now());
create table if not exists public.gift_list_items(id uuid primary key default gen_random_uuid(),list_id uuid not null references public.gift_lists(id) on delete cascade,product_id text not null,product_name text not null,image text,price numeric(10,2) not null,size text not null,status text not null default 'DISPONIVEL' check(status in ('DISPONIVEL','RESERVADO','PRESENTEADO')),guest_name text,message text,unique(list_id,product_id,size));
alter table public.gift_lists enable row level security;alter table public.gift_list_items enable row level security;
create policy "gift list public read" on public.gift_lists for select using(true);create policy "gift list public create" on public.gift_lists for insert with check(true);create policy "gift list staff manage" on public.gift_lists for all to authenticated using(true) with check(true);
create policy "gift items public read" on public.gift_list_items for select using(true);create policy "gift items public reserve" on public.gift_list_items for update using(true) with check(true);create policy "gift items public insert" on public.gift_list_items for insert with check(true);create policy "gift items staff manage" on public.gift_list_items for all to authenticated using(true) with check(true);
