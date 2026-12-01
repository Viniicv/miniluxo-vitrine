
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Product, Size } from '../types';
import {
  Gift,
  Crown,
  ArrowRight,
  X,
  Copy,
  Share2,
  Check,
  Trash2,
  MessageCircle,
} from 'lucide-react';
import { configured, supabase } from '../lib/supabase';

const KEY = 'mini-luxo-gift-lists-v1';

type GiftItem = {
  product_id: string;
  product_name: string;
  image: string;
  price: number;
  size: Size;
  status: 'DISPONIVEL' | 'RESERVADO' | 'PRESENTEADO';
  guest?: string;
  message?: string;
};

type GiftList = {
  id: string;
  slug: string;
  mom: string;
  phone: string;
  baby: string;
  date: string;
  consultant: string;
  items: GiftItem[];
};

const read = (): GiftList[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '[]');
  } catch {
    return [];
  }
};

const save = (a: GiftList[]) => localStorage.setItem(KEY, JSON.stringify(a));

const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const money = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function GiftLists({
  products,
  onClose,
  onSelect,
}: {
  products: Product[];
  onClose: () => void;
  onSelect?: (p: Product, s: Size) => void;
}) {
  const [lists, setLists] = useState<GiftList[]>(read);
  const [mode, setMode] = useState<
    'home' | 'create' | 'find' | 'public' | 'build'
  >('home');
  const [mom, setMom] = useState('');
  const [phone, setPhone] = useState('');
  const [baby, setBaby] = useState('');
  const [date, setDate] = useState('');
  const [consultant, setConsultant] = useState('');
  const [guest, setGuest] = useState('');
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<GiftItem | null>(null);
  const [active, setActive] = useState<GiftList | null>(null);
  const [slugSearch, setSlugSearch] = useState('');

  const params = new URLSearchParams(location.search);
  const paramSlug = params.get('lista');

  useEffect(() => {
    if (paramSlug) {
      const found = read().find((x) => x.slug === paramSlug);
      if (found) {
        setActive(found);
        setMode(found.items.length ? 'public' : 'build');
      }
    }
  }, []);

  useEffect(() => {
    save(lists);
  }, [lists]);

  useEffect(() => {
    const listener = (e: any) => {
      if (active) include(e.detail.product, e.detail.size);
    };

    window.addEventListener('mini-luxo-gift-include', listener);
    return () =>
      window.removeEventListener('mini-luxo-gift-include', listener);
  }, [active]);

  const update = (list: GiftList) => {
    setLists((prev) => prev.map((x) => (x.id === list.id ? list : x)));
    setActive(list);
  };

  function create() {
    if (!mom.trim() || !phone.trim() || !baby.trim()) {
      alert('Informe mamãe, WhatsApp e bebê.');
      return;
    }

    const slug = slugify(`cha-do-${baby}`);

    const list: GiftList = {
      id: crypto.randomUUID(),
      slug,
      mom,
      phone,
      baby,
      date,
      consultant,
      items: [],
    };

    const merged = [...lists.filter((x) => x.slug !== slug), list];

    setLists(merged);
    setActive(list);
    setMode('build');

    window.dispatchEvent(new Event('mini-luxo-gift-mode'));
    history.replaceState(null, '', `?lista=${slug}`);
  }

  function include(p: Product, s: Size) {
    if (!active) return;

    const item: GiftItem = {
      product_id: p.id,
      product_name: p.name,
      image: p.image,
      price: p.price,
      size: s,
      status: 'DISPONIVEL',
    };

    update({
      ...active,
      items: [
        ...active.items.filter(
          (x) => !(x.product_id === p.id && x.size === s)
        ),
        item,
      ],
    });
  }

  async function reserve() {
    if (!active || !selected || !guest.trim()) {
      alert('Informe seu nome.');
      return;
    }

    const next = {
      ...active,
      items: active.items.map((x) =>
        x.product_id === selected.product_id && x.size === selected.size
          ? { ...x, status: 'RESERVADO' as const, guest, message }
          : x
      ),
    };

    update(next);

    if (configured && supabase) {
      try {
        await supabase
          .from('gift_list_items')
          .update({ status: 'RESERVADO', guest_name: guest, message })
          .eq('list_id', active.id)
          .eq('product_id', selected.product_id)
          .eq('size', selected.size);
      } catch (error) {
        console.error(error);
      }
    }

    const txt = `Olá ${active.consultant || 'consultora Mini Luxo'}! Quero presentear na lista de ${active.baby}.
Peça: ${selected.product_name}
Tamanho: ${selected.size}
Valor: ${money(selected.price)}
Convidado: ${guest}
Cartão: ${message || '—'}`;

    window.open(
      `https://wa.me/${active.phone.replace(/\D/g, '')}?text=${encodeURIComponent(txt)}`,
      '_blank'
    );

    setSelected(null);
    setGuest('');
    setMessage('');
  }

  const link = active
    ? `${location.origin}${location.pathname}?lista=${active.slug}`
    : '';

  const panel = (
    <div className="fixed inset-0 z-[70] overflow-y-auto bg-black/40 p-3 backdrop-blur-sm">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto my-5 max-w-4xl overflow-hidden rounded-3xl bg-[#FAF8F2] shadow-2xl"
      >
        {/* Cabeçalho */}
        <div className="flex items-center justify-between bg-white px-5 py-4">
          <div className="flex items-center gap-2 font-display text-xl text-[#00A8D6]">
            <Gift size={20} strokeWidth={1.5} className="text-[#C5A847]" />
            <span>
              Lista de Presentes{' '}
              <span className="text-[#C5A847]">Mini Luxo</span>
            </span>
          </div>

          <button
            onClick={onClose}
            aria-label="Fechar"
            className="rounded-full bg-slate-100 p-2 text-slate-500 transition hover:bg-slate-200"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-5">
          {/* Tela inicial */}
          {mode === 'home' && (
            <div className="grid gap-4 sm:grid-cols-2">
              <button
                onClick={() => setMode('create')}
                className="group rounded-2xl border border-[#C5A847]/40 bg-white p-7 text-left transition hover:border-[#C5A847] hover:shadow-md"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C5A847]/10">
                  <Crown
                    size={22}
                    strokeWidth={1.5}
                    className="text-[#C5A847]"
                  />
                </span>

                <h3 className="mt-3 font-bold text-slate-700">
                  Criar Minha Lista
                </h3>

                <p className="text-sm text-slate-500">Sou Mamãe</p>

                <div className="mt-3 flex items-center justify-between text-xs text-[#C5A847]">
                  <span>Selecione as peças desejadas e gere seu link exclusivo</span>
                  <ArrowRight
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 transition group-hover:translate-x-1"
                  />
                </div>
              </button>

              <button
                onClick={() => setMode('find')}
                className="group rounded-2xl border border-[#00A8D6]/30 bg-white p-7 text-left transition hover:border-[#00A8D6] hover:shadow-md"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#00A8D6]/10">
                  <Gift
                    size={22}
                    strokeWidth={1.5}
                    className="text-[#00A8D6]"
                  />
                </span>

                <h3 className="mt-3 font-bold text-slate-700">
                  Encontrar uma Lista
                </h3>

                <p className="text-sm text-slate-500">Sou Convidado</p>

                <div className="mt-3 flex items-center justify-between text-xs text-[#00A8D6]">
                  <span>Escolha um presente da lista e finalize com a consultora</span>
                  <ArrowRight
                    size={18}
                    strokeWidth={1.5}
                    className="shrink-0 transition group-hover:translate-x-1"
                  />
                </div>
              </button>
            </div>
          )}

          {/* Criar lista */}
          {mode === 'create' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <h2 className="sm:col-span-2 flex items-center gap-2 font-bold text-slate-700">
                <Crown size={20} className="text-[#C5A847]" strokeWidth={1.5} />
                Vamos criar sua lista
              </h2>

              {[
                ['Nome da Mamãe', mom, setMom],
                ['WhatsApp', phone, setPhone],
                ['Nome do Bebê', baby, setBaby],
                ['Consultora Exclusiva', consultant, setConsultant],
              ].map(([label, val, setter]: any) => (
                <label key={label} className="text-sm text-slate-600">
                  {label}
                  <input
                    value={val}
                    onChange={(e) => setter(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-[#00A8D6]"
                  />
                </label>
              ))}

              <label className="text-sm text-slate-600 sm:col-span-2">
                Data do evento
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-[#00A8D6]"
                />
              </label>

              <button
                onClick={create}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#00A8D6] p-3 font-bold text-white transition hover:bg-[#0094bd] sm:col-span-2"
              >
                Criar lista e montar
                <ArrowRight size={18} strokeWidth={1.5} />
              </button>
            </div>
          )}

          {/* Encontrar lista */}
          {mode === 'find' && (
            <div className="space-y-3">
              <label className="text-sm text-slate-600">
                Nome ou código da lista
                <input
                  value={slugSearch}
                  onChange={(e) => setSlugSearch(e.target.value)}
                  placeholder="Ex.: cha-do-heitor"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white p-3 outline-none focus:border-[#00A8D6]"
                />
              </label>

              <button
                onClick={() => {
                  const found = lists.find(
                    (x) =>
                      x.slug === slugSearch ||
                      x.baby.toLowerCase() === slugSearch.toLowerCase()
                  );

                  if (found) {
                    setActive(found);
                    setMode('public');
                  } else {
                    alert(
                      'Lista não encontrada neste dispositivo. Para busca pública, configure o banco Supabase.'
                    );
                  }
                }}
                className="flex items-center gap-2 rounded-xl bg-[#00A8D6] px-5 py-3 font-bold text-white"
              >
                <Gift size={18} strokeWidth={1.5} />
                Encontrar
              </button>

              <div className="text-xs text-slate-500">
                A pesquisa local está disponível; listas públicas compartilhadas precisam do banco Supabase.
              </div>
            </div>
          )}

          {/* Lista ativa */}
          {(mode === 'build' || mode === 'public') && active && (
            <>
              <div className="rounded-2xl border border-[#C5A847]/40 bg-white p-5 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#C5A847]/10">
                  <Crown size={24} strokeWidth={1.5} className="text-[#C5A847]" />
                </div>

                <h2 className="mt-2 font-display text-2xl">
                  Lista de Presentes • {active.baby}
                </h2>

                <p className="text-sm text-slate-600">
                  Mamãe {active.mom} ·{' '}
                  {active.date
                    ? new Date(active.date + 'T12:00:00').toLocaleDateString('pt-BR')
                    : 'Data a definir'}
                </p>

                <p className="text-xs text-[#C5A847]">
                  Consultora: {active.consultant || 'Mini Luxo'}
                </p>
              </div>

              {mode === 'build' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(link);
                      alert('Link copiado!');
                    }}
                    className="flex items-center gap-2 rounded-xl bg-[#C5A847] px-4 py-2 font-bold text-white"
                  >
                    <Copy size={16} strokeWidth={1.5} />
                    Copiar Link
                  </button>

                  <button
                    onClick={() =>
                      window.open(
                        `https://wa.me/?text=${encodeURIComponent('Minha lista de presentes: ' + link)}`,
                        '_blank'
                      )
                    }
                    className="flex items-center gap-2 rounded-xl bg-[#00A8D6] px-4 py-2 font-bold text-white"
                  >
                    <Share2 size={16} strokeWidth={1.5} />
                    Compartilhar WhatsApp
                  </button>

                  <button
                    onClick={() => setMode('public')}
                    className="rounded-xl border border-slate-200 px-4 py-2 text-slate-600"
                  >
                    Visualizar como convidado
                  </button>
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {active.items.map((i, k) => (
                  <article
                    key={`${i.product_id}-${i.size}`}
                    className="overflow-hidden rounded-2xl bg-white"
                  >
                    <div className="flex gap-3 p-3">
                      <img
                        src={i.image}
                        alt={i.product_name}
                        className="h-24 w-20 rounded-xl object-cover"
                      />

                      <div className="flex-1">
                        <b>{i.product_name}</b>
                        <p className="text-sm">
                          Tamanho {i.size} · {money(i.price)}
                        </p>

                        {i.status !== 'DISPONIVEL' && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-[#C5A847]">
                            <Check size={14} strokeWidth={1.5} />
                            Já presenteado por {i.guest}
                          </p>
                        )}

                        {mode === 'build' && (
                          <button
                            onClick={() =>
                              update({
                                ...active,
                                items: active.items.filter((_, n) => n !== k),
                              })
                            }
                            className="mt-2 flex items-center gap-1 text-xs text-red-500"
                          >
                            <Trash2 size={14} strokeWidth={1.5} />
                            Remover da lista
                          </button>
                        )}
                      </div>
                    </div>

                    {mode === 'public' && i.status === 'DISPONIVEL' && (
                      <button
                        onClick={() => setSelected(i)}
                        className="flex w-full items-center justify-center gap-2 bg-[#00A8D6] py-3 font-bold text-white"
                      >
                        <Gift size={17} strokeWidth={1.5} />
                        Presentear esta peça
                      </button>
                    )}
                  </article>
                ))}
              </div>

              {mode === 'build' && (
                <div className="mt-4 rounded-xl bg-[#C5A847]/10 p-4 text-sm text-slate-600">
                  <div className="flex items-center gap-2 font-medium text-[#C5A847]">
                    <Gift size={18} strokeWidth={1.5} />
                    Modo Montando Lista ativo
                  </div>
                  Volte à vitrine e toque em “Incluir na Lista” nas peças.
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>

      {/* Reserva de presente */}
      <AnimatePresence>
        {selected && (
          <motion.div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="w-full max-w-md rounded-2xl bg-white p-5">
              <h3 className="flex items-center gap-2 font-bold text-slate-700">
                <Gift size={19} strokeWidth={1.5} className="text-[#00A8D6]" />
                Seu presente para {active?.baby}
              </h3>

              <input
                value={guest}
                onChange={(e) => setGuest(e.target.value)}
                placeholder="Seu nome"
                className="mt-3 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#00A8D6]"
              />

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Mensagem carinhosa para o cartão"
                className="mt-3 w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#00A8D6]"
              />

              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setSelected(null)}
                  className="flex-1 rounded-xl border border-slate-200 p-3"
                >
                  Cancelar
                </button>

                <button
                  onClick={reserve}
                  className="flex-1 rounded-xl bg-[#00A8D6] p-3 font-bold text-white"
                >
                  Confirmar presente
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );

  return (
    <>
      {panel}

      {mode === 'build' && active && (
        <div className="pointer-events-none fixed top-16 left-0 right-0 z-50">
          <div className="mx-auto max-w-4xl bg-[#C5A847] px-3 py-2 text-center text-xs font-bold text-white shadow">
            Montando a lista do(a) {active.baby} • Toque nas peças para incluir
          </div>
        </div>
      )}
    </>
  );
}

export function GiftListAdmin() {
  const [lists, setLists] = useState<GiftList[]>(read);

  useEffect(() => {
    if (configured && supabase) {
      supabase
        .from('gift_lists')
        .select('*,gift_list_items(*)')
        .then(({ data }) => {
          if (data?.length) setLists(data as any);
        });
    }
  }, []);

  function action(li: GiftList, it: GiftItem, status: GiftItem['status']) {
    const next = {
      ...li,
      items: li.items.map((x) =>
        x.product_id === it.product_id && x.size === it.size
          ? { ...x, status }
          : x
      ),
    };

    setLists((prev) => prev.map((x) => (x.id === li.id ? next : x)));

    save(lists.map((x) => (x.id === li.id ? next : x)));

    if (configured && supabase) {
      supabase
        .from('gift_list_items')
        .update({ status })
        .eq('list_id', li.id)
        .eq('product_id', it.product_id)
        .eq('size', it.size);
    }
  }

  return (
    <div className="space-y-4">
      {lists.map((l) => (
        <section key={l.id} className="rounded-2xl bg-white p-4">
          <h3 className="font-bold">
            {l.baby} · Mamãe {l.mom}
          </h3>

          <p className="text-xs text-slate-500">
            {l.slug} · {l.date}
          </p>

          {l.items?.map((i) => (
            <div
              key={i.product_id + i.size}
              className="mt-3 flex items-center justify-between gap-3 border-t pt-3 text-sm"
            >
              <span>
                {i.product_name} · {i.size} · {i.guest || '—'} · {i.status}
              </span>

              <div className="flex gap-2">
                <button
                  onClick={() => action(l, i, 'PRESENTEADO')}
                  className="rounded-lg bg-[#C5A847] px-2 py-1 text-white"
                >
                  Confirmar
                </button>

                <button
                  onClick={() => action(l, i, 'DISPONIVEL')}
                  className="rounded-lg border px-2 py-1"
                >
                  Liberar
                </button>
              </div>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
