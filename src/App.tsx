
import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import GiftLists from './components/GiftLists';
import Header from './components/Header';
import Hero from './components/Hero';
import SizeFilter from './components/SizeFilter';
import ProductCard from './components/ProductCard';
import CartDrawer from './components/CartDrawer';
import AdminPanel from './components/AdminPanel';
import QuickView from './components/QuickView';
import { demoProducts } from './data/demo';
import { configured, supabase } from './lib/supabase';
import type { CartItem, Product, Size } from './types';

const categories = ['Todos', 'Maternidade', 'Batizado', 'Vestidos', 'Conjuntos'];

const money = (v: number) =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

export default function App() {
  const [products, setProducts] = useState<Product[]>(demoProducts);
  const [size, setSize] = useState<Size | 'Todos'>('Todos');
  const [category, setCategory] = useState('Todos');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [admin, setAdmin] = useState(window.location.pathname === '/admin');
  const [adminSession, setAdminSession] = useState(
    window.location.pathname === '/admin'
  );
  const [quick, setQuick] = useState<Product | null>(null);
  const [quickSize, setQuickSize] = useState<Size>('RN');
  const [giftOpen, setGiftOpen] = useState(false);
  const [giftMode, setGiftMode] = useState(false);

  // Reconhece o endereço /admin e mudanças de navegação
  useEffect(() => {
    const handleNavigation = () => {
      const isAdmin = window.location.pathname === '/admin';
      setAdmin(isAdmin);

      if (isAdmin) {
        setAdminSession(true);
      }
    };

    window.addEventListener('popstate', handleNavigation);

    return () => window.removeEventListener('popstate', handleNavigation);
  }, []);

  // Voltar para a loja mantendo a sessão administrativa de navegação
  function backToStore() {
    window.history.pushState({}, '', '/');
    setAdmin(false);
    setAdminSession(true);
  }

  // Acessar o painel pela vitrine
  function goToAdmin() {
    window.history.pushState({}, '', '/admin');
    setAdmin(true);
    setAdminSession(true);
  }

  // Detecta montagem de lista através do link
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setGiftMode(Boolean(params.get('lista')));
  }, []);

  // Inclusão de produtos na lista
  useEffect(() => {
    const handler = (e: any) => {
      try {
        const key = 'mini-luxo-gift-lists-v1';
        const arr = JSON.parse(localStorage.getItem(key) || '[]');
        const slug = new URLSearchParams(window.location.search).get('lista');

        const list = arr.find((x: any) => x.slug === slug);
        if (!list) return;

        const p = e.detail.product;
        const s = e.detail.size;

        const item = {
          product_id: p.id,
          product_name: p.name,
          image: p.image,
          price: p.price,
          size: s,
          status: 'DISPONIVEL',
        };

        list.items = [
          ...(list.items || []).filter(
            (x: any) => !(x.product_id === p.id && x.size === s)
          ),
          item,
        ];

        localStorage.setItem(key, JSON.stringify(arr));
        alert(`${p.name} (${s}) incluído na lista!`);
      } catch (error) {
        console.error('Erro ao incluir produto na lista:', error);
      }
    };

    window.addEventListener('mini-luxo-gift-include', handler);

    return () =>
      window.removeEventListener('mini-luxo-gift-include', handler);
  }, []);

  // Ativa modo montagem
  useEffect(() => {
    const handler = () => {
      setGiftMode(true);
      setGiftOpen(false);
    };

    window.addEventListener('mini-luxo-gift-mode', handler);

    return () =>
      window.removeEventListener('mini-luxo-gift-mode', handler);
  }, []);

  // Carrega produtos do Supabase
  useEffect(() => {
    if (!configured || !supabase) return;

    async function load() {
      const { data, error } = await supabase!
        .from('products')
        .select('*,product_variants(*)')
        .order('created_at', { ascending: false });

      if (error) {
        console.warn(error);
        return;
      }

      setProducts(
        (data || []).map((p: any) => ({
          ...p,
          variants: p.product_variants.map((v: any) => ({
            id: v.id,
            size: v.size,
            stock: v.stock,
          })),
        }))
      );
    }

    load();
  }, []);

  // Filtros
  const filtered = useMemo(
    () =>
      products.filter(
        (p) =>
          p.active &&
          (category === 'Todos' || p.category === category) &&
          (size === 'Todos' ||
            p.variants.some((v) => v.size === size && v.stock > 0))
      ),
    [products, size, category]
  );

  const count = cart.reduce((a, i) => a + i.quantity, 0);
  const total = cart.reduce((a, i) => a + i.product.price * i.quantity, 0);

  // Adicionar à sacola
  function add(p: Product, s: Size) {
    const v = p.variants.find((x) => x.size === s);
    if (!v || v.stock < 1) return;

    setCart((prev) => {
      const found = prev.find((i) => i.product.id === p.id && i.size === s);

      if (found)
        return prev.map((i) =>
          i === found
            ? { ...i, quantity: Math.min(i.quantity + 1, v.stock) }
            : i
        );

      return [...prev, { product: p, size: s, quantity: 1 }];
    });
  }

  // Alterar quantidade
  function qty(id: string, s: Size, q: number) {
    setCart((prev) =>
      q <= 0
        ? prev.filter((i) => !(i.product.id === id && i.size === s))
        : prev.map((i) =>
            i.product.id === id && i.size === s
              ? { ...i, quantity: q }
              : i
          )
    );
  }

  // Painel administrativo: endereço reservado /admin
  if (admin) {
    return (
      <AdminPanel
        onBack={backToStore}
        products={products}
        onProducts={setProducts}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F2]">
      {/* Cabeçalho público */}
      <Header
        count={count}
        onCart={() => setDrawer(true)}
        onGiftList={() => setGiftOpen(true)}
        showAdmin={adminSession}
        onAdmin={goToAdmin}
      />

      {/* Hero */}
      <Hero
        onBrowse={() =>
          document.getElementById('colecao')?.scrollIntoView({
            behavior: 'smooth',
          })
        }
      />

      {/* Banner de montagem */}
      {giftMode && (
        <div className="sticky top-16 z-30 bg-[#C5A847] px-3 py-2 text-center text-xs font-bold text-white shadow">
          Montando sua lista de presentes • Toque nas peças para incluir
        </div>
      )}

      <main id="colecao" className="mx-auto max-w-6xl px-3 pb-10 sm:px-4">
        {/* Filtros */}
        <div className="sticky top-16 z-30 -mx-3 border-b border-[#C5A847]/15 bg-[#FAF8F2]/90 px-3 py-3 backdrop-blur-md sm:-mx-4 sm:px-4">
          <div className="mb-2 flex items-baseline gap-2">
            <h2 className="font-display text-xl sm:text-2xl">
              Peças selecionadas
            </h2>
            <span className="text-[10px] text-slate-500">
              ({filtered.length} peças)
            </span>
          </div>

          <SizeFilter size={size} setSize={setSize} />

          <div className="mt-2 flex gap-1.5 overflow-x-auto pb-1">
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-[10px] font-semibold transition ${
                  category === c
                    ? 'bg-[#C5A847] text-white'
                    : 'border border-slate-100 bg-white text-slate-600'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* Produtos */}
        <AnimatePresence mode="wait">
          <motion.div
            key={`${size}-${category}`}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0 }}
            variants={
              {
                hidden: { opacity: 0 },
                show: {
                  opacity: 1,
                  transition: { staggerChildren: 0.07 },
                },
              } as any
            }
            className="grid grid-cols-1 gap-5 pt-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {filtered.map((p) => (
              <ProductCard
                key={p.id}
                product={p}
                preferredSize={size}
                onAdd={add}
                giftMode={giftMode}
                onGift={(product, s) =>
                  window.dispatchEvent(
                    new CustomEvent('mini-luxo-gift-include', {
                      detail: { product, size: s },
                    })
                  )
                }
                onQuickView={(product, s) => {
                  setQuickSize(s);
                  setQuick(product);
                }}
              />
            ))}
          </motion.div>
        </AnimatePresence>

        {!filtered.length && (
          <p className="mt-5 rounded-2xl bg-white p-8 text-center text-sm text-slate-500">
            Não encontramos peças com esse filtro. Experimente outro tamanho.
          </p>
        )}

        {/* Rodapé público */}
        <footer className="mt-10 border-t border-[#C5A847]/15 py-6 text-center">
          <p className="text-xs text-slate-400">
            Atendimento personalizado • Mini Luxo Baby Store • Av. Acrísio Cruz, 204
          </p>

          {/* Acesso administrativo discreto */}
          <button
            type="button"
            onClick={goToAdmin}
            className="mt-3 text-[10px] text-slate-400/70 transition hover:text-slate-600"
          >
            Área da Loja
          </button>
        </footer>
      </main>

      {/* Sacola */}
      {drawer && (
        <CartDrawer
          items={cart}
          onClose={() => setDrawer(false)}
          onQty={qty}
          onClear={() => setCart([])}
        />
      )}

      {/* Listas de presentes */}
      {giftOpen && (
        <GiftLists
          products={products}
          onClose={() => setGiftOpen(false)}
          onSelect={() => {}}
        />
      )}

      {/* Quick View */}
      <QuickView
        product={quick}
        initialSize={quickSize}
        onClose={() => setQuick(null)}
        onAdd={add}
      />

      {/* Barra mobile */}
      <div className="fixed bottom-3 left-3 right-3 z-40 md:hidden">
        {count > 0 && !drawer && (
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
            className="flex h-14 items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-3 shadow-2xl"
          >
            <button
              onClick={() => setDrawer(true)}
              className="truncate text-xs font-bold text-slate-700"
            >
              <span className="flex items-center gap-2 truncate">
                <ShoppingBag size={15} strokeWidth={1.5} />
                {count} {count === 1 ? 'item' : 'itens'} • {money(total)}
              </span>
            </button>

            <button
              onClick={() => setDrawer(true)}
              className="whitespace-nowrap rounded-xl bg-[#00A8D6] px-3 py-2 text-[11px] font-bold text-white"
            >
              Fechar no WhatsApp
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}
