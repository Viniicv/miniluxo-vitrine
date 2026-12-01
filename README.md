# Mini Luxo — Baby Store

Vitrine mobile-first em React + Vite + TypeScript + Tailwind + Framer Motion + Supabase.

## Rodar localmente

```bash
npm install
cp .env.example .env
# preencha VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY e o número WhatsApp
npm run dev
```

Sem as duas credenciais Supabase, o catálogo de demonstração funciona localmente. O checkout em modo demo abre WhatsApp, mas não grava reserva nem altera estoque.

## Configurar Supabase

1. Crie um projeto Supabase e execute `supabase/schema.sql` no SQL Editor.
2. Crie bucket Storage `produtos`, com visibilidade pública para leitura.
3. Configure policies Storage: leitura pública; upload para usuários autenticados. Exemplo:

```sql
create policy "public product images" on storage.objects for select using (bucket_id='produtos');
create policy "staff upload product images" on storage.objects for insert to authenticated with check (bucket_id='produtos');
```

4. Cadastre os usuários da equipe em Authentication > Users.
5. Copie URL e anon key para `.env` e informe WhatsApp com código de país/DDD, sem sinal `+`.
6. Reinicie o servidor Vite.

## Observações de produção

- Use anon key no frontend (nunca service-role key).
- Revise RLS, políticas Storage, autenticação de equipe, limites de reserva e expiração de reservas antes de operar comercialmente.
- A RPC `reserve_order` faz decrementos e criação do pedido em uma transação. Cancelamento devolve variantes do pedido; confirmar venda apenas altera o status.
- Para atender reservas expiradas, configure uma rotina/cron adicional.
- As imagens demo são referências Unsplash. Substitua por imagens próprias antes da publicação comercial.
