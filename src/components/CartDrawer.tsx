
import { useState } from 'react';
import { X, Minus, Plus } from 'lucide-react';
import type { CartItem, Size } from '../types';
import { configured, supabase } from '../lib/supabase';

const money = (v: number) =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

const consultants = {
  'Atendimento Geral': import.meta.env.VITE_WHATSAPP_NUMBER || '',
  'Consultora Gaby': '557999088765',
  'Consultora Eduarda': '557998961441',
  'Consultora Daniela':
    'https://api.whatsapp.com/message/4MEOPKHOWKKIJ1?autoload=1&app_absent=0',
};

export default function CartDrawer({
  items,
  onClose,
  onQty,
  onClear,
}: {
  items: CartItem[];
  onClose: () => void;
  onQty: (p: string, s: Size, q: number) => void;
  onClear: () => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [baby, setBaby] = useState('');
  const [delivery, setDelivery] = useState(
    'Retirada na Loja (Av. Acrísio Cruz, 204)'
  );
  const [payment, setPayment] = useState('Pix');
  const [consultant, setConsultant] = useState('Atendimento Geral');
  const [busy, setBusy] = useState(false);

  const total = items.reduce(
    (a, i) => a + i.product.price * i.quantity,
    0
  );

  async function checkout() {
    if (!name.trim() || !phone.trim()) {
      alert('Informe seu nome e WhatsApp para continuar.');
      return;
    }

    if (!items.length) return;

    setBusy(true);

    // Abre a janela antes do await para evitar bloqueio de popup
    const whatsappWindow = window.open(
      '',
      '_blank',
      'noopener,noreferrer'
    );

    try {
      // Registrar reserva no Supabase
      if (configured && supabase) {
        const payload = {
          customer_name: name,
          customer_phone: phone,
          baby_info: baby || null,
          delivery,
          payment,
          consultant,
          status: 'RESERVADO',
          total,
          items: items.map((i) => ({
            product_id: i.product.id,
            size: i.size,
            quantity: i.quantity,
            price: i.product.price,
            name: i.product.name,
            image: i.product.image,
          })),
        };

        const { error } = await supabase.rpc('reserve_order', {
          payload,
        });

        if (error) throw error;
      }

      // Produtos do pedido
      const lines = items
        .map(
          (i) =>
            `• ${i.product.name} | Tam: ${i.size} | ${i.quantity}x | ${money(
              i.product.price * i.quantity
            )}`
        )
        .join('\n');

      // Mensagem completa
      const msg = `Olá! Quero reservar na Mini Luxo Baby Store.

Cliente: ${name}
WhatsApp: ${phone}${baby ? `\nBebê: ${baby}` : ''}

${lines}

Total: ${money(total)}
Entrega: ${delivery}
Pagamento: ${payment}
Consultora: ${consultant}

Aguardo confirmação!`;

      const selectedConsultant =
        consultants[consultant as keyof typeof consultants];

      let target = '';

      if (consultant === 'Consultora Daniela') {
        target = `${selectedConsultant}&text=${encodeURIComponent(msg)}`;
      } else {
        const number = selectedConsultant.replace(/\D/g, '');

        if (!number) {
          throw new Error(
            'O WhatsApp do Atendimento Geral não está configurado.'
          );
        }

        target = `https://wa.me/${number}?text=${encodeURIComponent(msg)}`;
      }

      // Direcionar ao WhatsApp escolhido
      if (whatsappWindow) {
        whatsappWindow.location.href = target;
      } else {
        window.location.href = target;
      }

      onClear();
      onClose();
    } catch (e: any) {
      if (whatsappWindow) whatsappWindow.close();

      alert(
        e?.message ||
          'Não foi possível reservar. Tente novamente.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* Fundo */}
      <div
        className="fixed inset-0 z-40 bg-slate-900/40"
        onClick={onClose}
      />

      {/* Sacola */}
      <aside className="fixed right-0 top-0 z-50 h-dvh w-full max-w-md overflow-y-auto bg-luxo-cream shadow-2xl">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between border-b bg-white p-4">
          <h2 className="font-display text-2xl">Sua Sacola</h2>

          <button
            onClick={onClose}
            aria-label="Fechar sacola"
            className="rounded-full p-2 transition hover:bg-slate-100"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        <div className="space-y-4 p-4">
          {/* Produtos */}
          {items.length === 0 ? (
            <p className="py-8 text-center text-slate-500">
              Sua sacola está vazia.
            </p>
          ) : (
            items.map((i) => (
              <div
                key={`${i.product.id}-${i.size}`}
                className="flex gap-3 rounded-xl bg-white p-3"
              >
                <img
                  src={i.product.image}
                  alt={i.product.name}
                  className="h-24 w-20 rounded-lg object-cover"
                />

                <div className="flex-1">
                  <p className="text-sm font-semibold">
                    {i.product.name}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Tam: {i.size}
                  </p>

                  <p className="mt-1 text-sm font-bold text-luxo-blue">
                    {money(i.product.price * i.quantity)}
                  </p>

                  {/* Quantidade */}
                  <div className="mt-2 flex items-center gap-3">
                    <button
                      onClick={() =>
                        onQty(i.product.id, i.size, i.quantity - 1)
                      }
                      className="rounded-full border p-1 transition hover:bg-slate-100"
                      aria-label="Diminuir quantidade"
                    >
                      <Minus size={14} strokeWidth={1.5} />
                    </button>

                    <span className="text-sm">{i.quantity}</span>

                    <button
                      onClick={() =>
                        onQty(i.product.id, i.size, i.quantity + 1)
                      }
                      className="rounded-full border p-1 transition hover:bg-slate-100"
                      aria-label="Aumentar quantidade"
                    >
                      <Plus size={14} strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}

          {/* Dados da cliente */}
          <div className="space-y-3 rounded-xl bg-white p-4">
            <h3 className="font-bold">Dados para atendimento</h3>

            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nome da mamãe/cliente"
              className="w-full rounded-xl border p-3 text-sm outline-none focus:border-luxo-blue"
            />

            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Seu WhatsApp"
              inputMode="tel"
              className="w-full rounded-xl border p-3 text-sm outline-none focus:border-luxo-blue"
            />

            <input
              value={baby}
              onChange={(e) => setBaby(e.target.value)}
              placeholder="Nome/idade do bebê (opcional)"
              className="w-full rounded-xl border p-3 text-sm outline-none focus:border-luxo-blue"
            />

            {/* Entrega */}
            <label className="block text-xs text-slate-500">
              Entrega
            </label>

            <select
              value={delivery}
              onChange={(e) => setDelivery(e.target.value)}
              className="w-full rounded-xl border p-3 text-sm"
            >
              <option>
                Retirada na Loja (Av. Acrísio Cruz, 204)
              </option>
              <option>Entrega Motoboy</option>
            </select>

            {/* Pagamento */}
            <label className="block text-xs text-slate-500">
              Pagamento
            </label>

            <select
              value={payment}
              onChange={(e) => setPayment(e.target.value)}
              className="w-full rounded-xl border p-3 text-sm"
            >
              <option>Pix</option>
              <option>Link de Cartão</option>
              <option>Na Entrega</option>
            </select>

            {/* Consultora */}
            <label className="block text-xs text-slate-500">
              Escolha sua consultora
            </label>

            <select
              value={consultant}
              onChange={(e) => setConsultant(e.target.value)}
              className="w-full rounded-xl border p-3 text-sm"
            >
              <option>Atendimento Geral</option>
              <option>Consultora Gaby</option>
              <option>Consultora Eduarda</option>
              <option>Consultora Daniela</option>
            </select>
          </div>

          {/* Total */}
          <div className="flex justify-between text-lg font-bold">
            <span>Total</span>
            <span className="text-luxo-blue">{money(total)}</span>
          </div>

          {/* Finalizar */}
          <button
            disabled={!items.length || busy}
            onClick={checkout}
            className="w-full rounded-xl bg-luxo-blue py-4 font-bold text-white transition hover:opacity-90 disabled:opacity-50"
          >
            {busy ? 'Reservando…' : 'Finalizar no WhatsApp'}
          </button>

          <p className="text-center text-[10px] text-slate-500">
            {configured
              ? 'Reserva de estoque e registro de pedido habilitados.'
              : 'Modo demonstração: pedido não será registrado no banco.'}
          </p>
        </div>
      </aside>
    </>
  );
}
