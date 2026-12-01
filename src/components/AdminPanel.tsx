
import { useEffect, useMemo, useState } from 'react';
import {
  Gift,
  Store,
  LogOut,
  Package,
  PackagePlus,
  Search,
  Pencil,
  X,
  Save,
  ImagePlus,
  AlertTriangle,
  Check,
  Boxes,
} from 'lucide-react';

import { GiftListAdmin } from './GiftLists';
import { supabase, configured } from '../lib/supabase';
import { SIZES } from '../types';
import type { Product, Size } from '../types';

type Props = {
  onBack: () => void;
  products: Product[];
  onProducts: (p: Product[]) => void;
};

export default function AdminPanel({ onBack, products, onProducts }: Props) {
  const [session, setSession] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [tab, setTab] = useState('produtos');
  const [orders, setOrders] = useState<any[]>([]);

  // Cadastro
  const [name, setName] = useState('');
  const [category, setCategory] = useState('Maternidade');
  const [price, setPrice] = useState('');
  const [badge, setBadge] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [stocks, setStocks] = useState<Record<string, string>>({});

  // Edição
  const [editing, setEditing] = useState<Product | null>(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editBadge, setEditBadge] = useState('');
  const [editFile, setEditFile] = useState<File | null>(null);

  // Filtros
  const [search, setSearch] = useState('');
  const [stockFilter, setStockFilter] = useState('todos');

  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
    });
  }, []);

  async function login() {
    if (!supabase) return;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      alert(error.message);
    } else {
      setSession(data.session);
    }
  }

  async function loadOrders() {
    if (!supabase) return;

    const { data, error } = await supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) alert(error.message);
    else setOrders(data || []);
  }

  // Upload de imagem
  async function uploadImage(selectedFile: File) {
    if (!supabase) throw new Error('Supabase não configurado.');

    const path = `${Date.now()}-${selectedFile.name.replace(
      /[^a-zA-Z0-9._-]/g,
      ''
    )}`;

    const { error } = await supabase.storage
      .from('produtos')
      .upload(path, selectedFile);

    if (error) throw error;

    const { data } = supabase.storage.from('produtos').getPublicUrl(path);

    return data.publicUrl;
  }

  // Cadastro
  async function createProduct() {
    if (!supabase || !file || !name.trim() || !price) {
      alert('Preencha nome, preço e imagem.');
      return;
    }

    const numericPrice = Number(price);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      alert('Informe um preço válido.');
      return;
    }

    setBusy(true);

    try {
      const image = await uploadImage(file);

      const { data, error } = await supabase
        .from('products')
        .insert({
          name: name.trim(),
          category,
          price: numericPrice,
          badge: badge || null,
          image,
          active: true,
        })
        .select()
        .single();

      if (error) throw error;

      const rows = SIZES.map((s) => ({
        product_id: data.id,
        size: s,
        stock: Math.max(0, Number(stocks[s] || 0)),
      }));

      const { data: variants, error: variantError } = await supabase
        .from('product_variants')
        .insert(rows)
        .select();

      if (variantError) throw variantError;

      const newProduct = {
        ...data,
        variants: (variants || []).map((v: any) => ({
          id: v.id,
          size: v.size,
          stock: v.stock,
        })),
      } as Product;

      onProducts([newProduct, ...products]);

      setName('');
      setPrice('');
      setBadge('');
      setCategory('Maternidade');
      setStocks({});
      setFile(null);

      alert('Produto cadastrado com sucesso!');
    } catch (e: any) {
      alert(e.message || 'Erro ao cadastrar produto.');
    } finally {
      setBusy(false);
    }
  }

  // Abrir edição
  function startEdit(p: Product) {
    setEditing(p);
    setEditName(p.name);
    setEditCategory(p.category);
    setEditPrice(String(p.price));
    setEditBadge(p.badge || '');
    setEditFile(null);
  }

  // Salvar edição
  async function saveEdit() {
    if (!supabase || !editing) return;

    if (!editName.trim() || !editPrice) {
      alert('Informe nome e preço.');
      return;
    }

    const numericPrice = Number(editPrice);

    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      alert('Informe um preço válido.');
      return;
    }

    setBusy(true);

    try {
      let image = editing.image;

      if (editFile) {
        image = await uploadImage(editFile);
      }

      const { data, error } = await supabase
        .from('products')
        .update({
          name: editName.trim(),
          category: editCategory,
          price: numericPrice,
          badge: editBadge || null,
          image,
        })
        .eq('id', editing.id)
        .select()
        .single();

      if (error) throw error;

      onProducts(
        products.map((p) =>
          p.id === editing.id ? { ...p, ...data } : p
        )
      );

      setEditing(null);
      setEditFile(null);

      alert('Produto atualizado!');
    } catch (e: any) {
      alert(e.message || 'Erro ao atualizar produto.');
    } finally {
      setBusy(false);
    }
  }

  // Ajuste de estoque
  async function stockChange(p: Product, s: Size, delta: number) {
    if (!supabase) return;

    const variant = p.variants.find((x) => x.size === s);

    if (!variant?.id) {
      alert('Variação de tamanho não encontrada.');
      return;
    }

    if (delta < 0 && variant.stock < Math.abs(delta)) {
      alert('Não há estoque suficiente para esta saída.');
      return;
    }

    const { error } = await supabase.rpc('adjust_variant_stock', {
      variant_id: variant.id,
      delta,
    });

    if (error) {
      alert(error.message);
      return;
    }

    onProducts(
      products.map((x) =>
        x.id === p.id
          ? {
              ...x,
              variants: x.variants.map((y) =>
                y.size === s
                  ? { ...y, stock: Math.max(0, y.stock + delta) }
                  : y
              ),
            }
          : x
      )
    );
  }

  // Ativar / pausar
  async function setActive(p: Product) {
    if (!supabase) return;

    const { error } = await supabase
      .from('products')
      .update({ active: !p.active })
      .eq('id', p.id);

    if (error) {
      alert(error.message);
      return;
    }

    onProducts(
      products.map((x) =>
        x.id === p.id ? { ...x, active: !x.active } : x
      )
    );
  }

  // Pedidos
  async function orderAction(o: any, action: string) {
    if (!supabase) return;

    const { error } = await supabase.rpc(
      action === 'PAGO' ? 'confirm_order' : 'cancel_order',
      { order_id: o.id }
    );

    if (error) alert(error.message);
    else loadOrders();
  }

  // Estoque agregado
  const lowStock = products.filter(
    (p) =>
      p.active &&
      p.variants.reduce((total, v) => total + v.stock, 0) <= 3
  ).length;

  const outOfStock = products.filter(
    (p) =>
      p.active &&
      p.variants.every((v) => v.stock <= 0)
  ).length;

  // Filtros
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch = p.name
        .toLowerCase()
        .includes(search.toLowerCase());

      const totalStock = p.variants.reduce(
        (total, v) => total + v.stock,
        0
      );

      const matchesStock =
        stockFilter === 'todos' ||
        (stockFilter === 'baixo' && totalStock <= 3 && totalStock > 0) ||
        (stockFilter === 'zerado' && totalStock === 0);

      return matchesSearch && matchesStock;
    });
  }, [products, search, stockFilter]);

  // Tela
  return (
    <main className="min-h-screen bg-[#FAF8F2] p-3 sm:p-5">
      <div className="mx-auto max-w-6xl">

        {/* Cabeçalho */}
        <div className="mb-5 flex items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 font-display text-2xl sm:text-3xl">
              <Store className="text-[#C5A847]" size={25} strokeWidth={1.5} />
              Área da Loja
            </h1>

            <p className="text-xs text-slate-500">
              Mini Luxo • Administração
            </p>
          </div>

          <button
            onClick={onBack}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            Vitrine
          </button>
        </div>

        {/* Supabase */}
        {!configured ? (
          <div className="rounded-xl bg-white p-5">
            Configure as variáveis Supabase para ativar o painel.
          </div>
        ) : !session ? (
          /* Login */
          <div className="mx-auto max-w-sm rounded-2xl bg-white p-5 shadow">
            <h2 className="mb-4 font-bold">Acesso da equipe</h2>

            <input
              className="mb-3 w-full rounded-xl border p-3"
              placeholder="E-mail"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <input
              className="mb-4 w-full rounded-xl border p-3"
              type="password"
              placeholder="Senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <button
              onClick={login}
              className="w-full rounded-xl bg-[#00A8D6] p-3 font-bold text-white"
            >
              Entrar
            </button>
          </div>
        ) : (
          <>
            {/* Navegação */}
            <div className="mb-4 flex flex-wrap gap-2">
              <button
                onClick={() => setTab('produtos')}
                className={`rounded-full px-4 py-2 text-sm ${
                  tab === 'produtos'
                    ? 'bg-[#00A8D6] text-white'
                    : 'bg-white text-slate-700'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Package size={16} strokeWidth={1.5} />
                  Produtos & Estoque
                </span>
              </button>

              <button
                onClick={() => setTab('giftlists')}
                className={`rounded-full px-4 py-2 text-sm ${
                  tab === 'giftlists'
                    ? 'bg-[#00A8D6] text-white'
                    : 'bg-white text-slate-700'
                }`}
              >
                <span className="flex items-center gap-2">
                  <Gift size={16} strokeWidth={1.5} />
                  Listas de Presentes
                </span>
              </button>

              <button
                onClick={() => {
                  setTab('orders');
                  loadOrders();
                }}
                className={`rounded-full px-4 py-2 text-sm ${
                  tab === 'orders'
                    ? 'bg-[#00A8D6] text-white'
                    : 'bg-white text-slate-700'
                }`}
              >
                Pedidos
              </button>

              <button
                onClick={async () => {
                  await supabase?.auth.signOut();
                  setSession(null);
                }}
                className="ml-auto flex items-center gap-2 rounded-full bg-white px-3 py-2 text-sm"
              >
                <LogOut size={16} strokeWidth={1.5} />
                Sair
              </button>
            </div>

            {/* Listas */}
            {tab === 'giftlists' ? (
              <GiftListAdmin />
            ) : tab === 'produtos' ? (
              <div className="space-y-5">

                {/* Indicadores */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <Package size={20} className="text-[#00A8D6]" />
                    <p className="mt-2 text-xs text-slate-500">
                      Produtos cadastrados
                    </p>
                    <p className="text-2xl font-bold">{products.length}</p>
                  </div>

                  <div className="rounded-2xl bg-white p-4 shadow-sm">
                    <AlertTriangle size={20} className="text-[#C5A847]" />
                    <p className="mt-2 text-xs text-slate-500">
                      Estoque baixo
                    </p>
                    <p className="text-2xl font-bold">{lowStock}</p>
                  </div>

                  <div className="col-span-2 rounded-2xl bg-white p-4 shadow-sm sm:col-span-1">
                    <Boxes size={20} className="text-red-400" />
                    <p className="mt-2 text-xs text-slate-500">
                      Produtos esgotados
                    </p>
                    <p className="text-2xl font-bold">{outOfStock}</p>
                  </div>
                </div>

                {/* Cadastro */}
                <section className="rounded-2xl bg-white p-4 shadow-sm">
                  <h2 className="mb-3 flex items-center gap-2 font-bold">
                    <PackagePlus size={19} className="text-[#00A8D6]" />
                    Cadastrar nova peça
                  </h2>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Nome do produto"
                      className="rounded-xl border p-3"
                    />

                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="rounded-xl border p-3"
                    >
                      {[
                        'Maternidade',
                        'Batizado',
                        'Vestidos',
                        'Conjuntos',
                        'Macacões',
                      ].map((x) => (
                        <option key={x}>{x}</option>
                      ))}
                    </select>

                    <input
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="Preço (ex.: 159.90)"
                      type="number"
                      min="0"
                      step="0.01"
                      className="rounded-xl border p-3"
                    />

                    <input
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                      placeholder="Selo (opcional)"
                      className="rounded-xl border p-3"
                    />

                    <label className="flex cursor-pointer items-center gap-3 rounded-xl border p-3 sm:col-span-2">
                      <ImagePlus size={20} className="text-[#00A8D6]" />
                      <span className="flex-1 text-sm">
                        {file ? file.name : 'Selecionar foto do produto'}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) =>
                          setFile(e.target.files?.[0] || null)
                        }
                        className="hidden"
                      />
                    </label>
                  </div>

                  {/* Estoque inicial */}
                  <h3 className="mb-2 mt-4 text-sm font-semibold">
                    Estoque inicial por tamanho
                  </h3>

                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {SIZES.map((s) => (
                      <label key={s} className="text-xs">
                        {s}
                        <input
                          type="number"
                          min="0"
                          value={stocks[s] || ''}
                          onChange={(e) =>
                            setStocks({ ...stocks, [s]: e.target.value })
                          }
                          placeholder="0"
                          className="mt-1 w-full rounded-lg border p-2"
                        />
                      </label>
                    ))}
                  </div>

                  <button
                    disabled={busy}
                    onClick={createProduct}
                    className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#00A8D6] px-5 py-3 font-bold text-white disabled:opacity-50"
                  >
                    <Save size={17} strokeWidth={1.5} />
                    {busy ? 'Salvando...' : 'Cadastrar produto'}
                  </button>
                </section>

                {/* Busca e filtros */}
                <section className="rounded-2xl bg-white p-4 shadow-sm">
                  <h2 className="mb-3 font-bold">Gerenciar catálogo</h2>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    <div className="relative flex-1">
                      <Search
                        size={17}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Buscar produto..."
                        className="w-full rounded-xl border py-3 pl-10 pr-3"
                      />
                    </div>

                    <select
                      value={stockFilter}
                      onChange={(e) => setStockFilter(e.target.value)}
                      className="rounded-xl border p-3"
                    >
                      <option value="todos">Todos os produtos</option>
                      <option value="baixo">Estoque baixo</option>
                      <option value="zerado">Esgotados</option>
                    </select>
                  </div>
                </section>

                {/* Produtos */}
                <section className="space-y-3">
                  {filteredProducts.map((p) => {
                    const totalStock = p.variants.reduce(
                      (total, v) => total + v.stock,
                      0
                    );

                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-white p-4 shadow-sm"
                      >
                        <div className="flex gap-3">
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-24 w-20 rounded-xl object-cover"
                          />

                          <div className="min-w-0 flex-1">
                            <b className="block">{p.name}</b>

                            <p className="text-sm text-slate-500">
                              R$ {p.price.toFixed(2)}
                            </p>

                            <p className="text-xs text-slate-500">
                              {p.category}
                            </p>

                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                onClick={() => startEdit(p)}
                                className="flex items-center gap-1 rounded-lg bg-[#00A8D6]/10 px-3 py-1.5 text-xs font-medium text-[#00A8D6]"
                              >
                                <Pencil size={14} />
                                Editar
                              </button>

                              <button
                                onClick={() => setActive(p)}
                                className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                                  p.active
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-green-50 text-green-700'
                                }`}
                              >
                                {p.active ? 'Pausar produto' : 'Reativar'}
                              </button>
                            </div>
                          </div>

                          <div className="text-right">
                            <p className="text-xs text-slate-500">Total</p>
                            <p className="font-bold">{totalStock}</p>
                          </div>
                        </div>

                        {/* Tamanhos */}
                        <div className="mt-4">
                          <p className="mb-2 text-xs font-semibold text-slate-500">
                            Estoque por tamanho
                          </p>

                          <div className="flex flex-wrap gap-2">
                            {p.variants.map((v) => (
                              <div
                                key={v.size}
                                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
                                  v.stock <= 0
                                    ? 'border-red-200 bg-red-50'
                                    : v.stock <= 2
                                    ? 'border-amber-200 bg-amber-50'
                                    : 'border-slate-200'
                                }`}
                              >
                                <span className="font-semibold">
                                  {v.size}
                                </span>

                                <span>{v.stock}</span>

                                <button
                                  disabled={v.stock <= 0}
                                  onClick={() => stockChange(p, v.size, -1)}
                                  className="rounded-full px-1 font-bold disabled:opacity-30"
                                  aria-label={`Diminuir estoque ${v.size}`}
                                >
                                  −
                                </button>

                                <button
                                  onClick={() => stockChange(p, v.size, 1)}
                                  className="rounded-full px-1 font-bold text-[#00A8D6]"
                                  aria-label={`Aumentar estoque ${v.size}`}
                                >
                                  +
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {!filteredProducts.length && (
                    <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
                      Nenhum produto encontrado.
                    </div>
                  )}
                </section>
              </div>
            ) : (
              /* Pedidos */
              <div className="space-y-3">
                {orders.map((o) => (
                  <div key={o.id} className="rounded-xl bg-white p-4">
                    <div className="flex justify-between gap-2">
                      <b>{o.customer_name}</b>
                      <span className="text-xs">{o.status}</span>
                    </div>

                    <p className="text-sm">
                      {o.customer_phone} • R$ {Number(o.total).toFixed(2)}
                    </p>

                    <p className="text-xs text-slate-500">
                      {new Date(o.created_at).toLocaleString('pt-BR')}
                    </p>

                    {o.status === 'RESERVADO' && (
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => orderAction(o, 'PAGO')}
                          className="rounded-lg bg-[#00A8D6] px-3 py-2 text-sm text-white"
                        >
                          Confirmar Venda
                        </button>

                        <button
                          onClick={() => orderAction(o, 'CANCELADO')}
                          className="rounded-lg border px-3 py-2 text-sm"
                        >
                          Cancelar Reserva
                        </button>
                      </div>
                    )}
                  </div>
                ))}

                {!orders.length && (
                  <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
                    Nenhum pedido encontrado.
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Modal de edição */}
      {editing && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center overflow-y-auto bg-black/50 p-3">
          <div className="my-5 w-full max-w-lg rounded-2xl bg-[#FAF8F2] p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-bold">
                <Pencil size={18} className="text-[#00A8D6]" />
                Editar produto
              </h2>

              <button
                onClick={() => setEditing(null)}
                className="rounded-full bg-white p-2"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-3">
              <input
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Nome"
                className="w-full rounded-xl border p-3"
              />

              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="w-full rounded-xl border p-3"
              >
                {[
                  'Maternidade',
                  'Batizado',
                  'Vestidos',
                  'Conjuntos',
                  'Macacões',
                ].map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>

              <input
                type="number"
                min="0"
                step="0.01"
                value={editPrice}
                onChange={(e) => setEditPrice(e.target.value)}
                placeholder="Preço"
                className="w-full rounded-xl border p-3"
              />

              <input
                value={editBadge}
                onChange={(e) => setEditBadge(e.target.value)}
                placeholder="Selo"
                className="w-full rounded-xl border p-3"
              />

              <div className="rounded-xl bg-white p-3">
                <img
                  src={editing.image}
                  alt={editing.name}
                  className="mb-3 h-40 w-full rounded-xl object-contain"
                />

                <label className="flex cursor-pointer items-center gap-2 text-sm text-[#00A8D6]">
                  <ImagePlus size={18} />
                  {editFile ? editFile.name : 'Trocar foto'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) =>
                      setEditFile(e.target.files?.[0] || null)
                    }
                    className="hidden"
                  />
                </label>
              </div>

              <button
                disabled={busy}
                onClick={saveEdit}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A8D6] p-3 font-bold text-white disabled:opacity-50"
              >
                <Save size={17} />
                {busy ? 'Salvando...' : 'Salvar alterações'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
