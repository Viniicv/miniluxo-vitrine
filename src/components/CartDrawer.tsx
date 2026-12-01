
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

  // Dados do endereço
  const [cep, setCep] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [complement, setComplement] = useState('');
  const [cepLoading, setCepLoading] = useState(false);
  const [cepError, setCepError] = useState('');

  const [payment, setPayment] = useState('Pix');
  const [consultant, setConsultant] = useState('Atendimento Geral');
  const [busy, setBusy] = useState(false);

  const isDelivery = delivery === 'Entrega Motoboy';

  const total = items.reduce(
    (a, i) => a + i.product.price * i.quantity,
    0
  );

  // Consulta automática do CEP pelo ViaCEP
  async function searchCep(value: string) {
    const cleanCep = value.replace(/\D/g, '');

    if (cleanCep.length !== 8) return;

    setCepLoading(true);
    setCepError('');

    try {
      const response = await fetch(
        `https://viacep.com.br/ws/${cleanCep}/json/`
      );

      if (!response.ok) {
        throw new Error('Não foi possível consultar o CEP.');
      }

      const data = await response.json();

      if (data.erro) {
        setStreet('');
        setNeighborhood('');
        setCepError('CEP não encontrado.');
        return;
      }

      setStreet(data.logradouro || '');
      setNeighborhood(data.bairro || '');

      // Se o CEP retornar cidade/UF, podem ser úteis
      // posteriormente para cálculo de frete.
    } catch {
      setCepError('Erro ao consultar CEP. Preencha o endereço manualmente.');
    } finally {
      setCepLoading(false);
    }
  }

  // Digitação do CEP
  function handleCepChange(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 8);

    const formatted =
      digits.length > 5
        ? `${digits.slice(0, 5)}-${digits.slice(5)}`
        : digits;

    setCep(formatted);
    setCepError('');

    // Limpa endereço anterior ao trocar CEP
    setStreet('');
    setNeighborhood('');

    if (digits.length === 8) {
      searchCep(digits);
    }
  }

  async function checkout() {
    if (!name.trim() || !phone.trim()) {
      alert('Informe seu nome e WhatsApp para continuar.');
      return;
    }

    if (!items.length) return;

    if (
      isDelivery &&
      (!cep.trim() ||
        cep.replace(/\D/g, '').length !== 8 ||
        !street.trim() ||
        !number.trim() ||
        !neighborhood.trim())
    ) {
      alert('Preencha corretamente o CEP, rua, número e bairro.');
      return;
    }

    const deliveryDetails = isDelivery
      ? `Entrega Motoboy | CEP: ${cep} | Rua: ${street}, Nº ${number} | Bairro: ${neighborhood}${complement ? ` | Complemento: ${complement}` : ''} | Frete a combinar`
      : delivery;

    const selectedConsultant =
      consultants[consultant as keyof typeof consultants];

    if (!selectedConsultant) {
      alert('O WhatsApp da consultora não está configurado.');
      return;
    }

    setBusy(true);

    try {
      // Registrar reserva no Supabase
      if (configured && supabase) {
        const payload = {
          customer_name: name,
          customer_phone: phone,
          baby_info: baby || null,
          delivery: deliveryDetails,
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
            `• ${i.product.name} | Tam: ${i.size} | ${i.quantity}x | ${money(i.product.price * i.quantity)}`
        )
        .join('\n');

      // Mensagem do pedido
      const msg = `Olá! Quero reservar na Mini Luxo Baby Store.

Cliente: ${name}
WhatsApp: ${phone}${baby ? `\nBebê: ${baby}` : ''}

${lines}

Total dos produtos: ${money(total)}
${
  isDelivery
    ? `\nENTREGA MOTOBOY:\nCEP: ${cep}\nRua: ${street}\nNúmero: ${number}\nBairro: ${neighborhood}${complement ? `\nComplemento: ${complement}` : ''}\nFrete: A combinar com a consultora`
    : `\nRetirada: ${delivery}`
}

Pagamento: ${payment}
Consultora: ${consultant}

Aguardo confirmação!`;

      const encodedMessage = encodeURIComponent(msg);

      let target = '';

      if (selectedConsultant.startsWith('http')) {
        target = `${selectedConsultant}&text=${encodedMessage}`;
      } else {
        target = `https://wa.me/${selectedConsultant.replace(/\D/g, '')}?text=${encodedMessage}`;
      }

      window.open(target, '_blank', 'noopener,noreferrer');

      onClear();
      onClose();
    } catch (e: any) {
      alert(e?.message || 'Não foi possível reservar. Tente novamente.');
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
            <label className="text-xs text-slate-500">
              Entrega
            </label>

            <select
              value={delivery}
              onChange={(e) => {
                setDelivery(e.target.value);

                if (e.target.value !== 'Entrega Motoboy') {
                  setCep('');
                  setStreet('');
                  setNumber('');
                  setNeighborhood('');
                  setComplement('');
                  setCepError('');
                }
              }}
              className="w-full rounded-xl border p-3 text-sm"
            >
              <option value="Retirada na Loja (Av. Acrísio Cruz, 204)">
                Retirada na Loja (Av. Acrísio Cruz, 204)
              </option>

              <option value="Entrega Motoboy">
                Entrega Motoboy
              </option>
            </select>

            {/* Endereço para motoboy */}
            {isDelivery && (
              <div className="space-y-3 rounded-xl border border-[#00A8D6]/20 bg-[#00A8D6]/5 p-3">
                <p className="text-sm font-semibold text-slate-700">
                  Endereço para entrega
                </p>

                {/* CEP */}
                <div>
                  <input
                    value={cep}
                    onChange={(e) => handleCepChange(e.target.value)}
                    onBlur={() => searchCep(cep)}
                    placeholder="CEP *"
                    inputMode="numeric"
                    maxLength={9}
                    className="w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-luxo-blue"
                  />

                  {cepLoading && (
                    <p className="mt-1 text-xs text-slate-500">
                      Consultando CEP...
                    </p>
                  )}

                  {cepError && (
                    <p className="mt-1 text-xs text-red-500">
                      {cepError}
                    </p>
                  )}
                </div>

                {/* Rua */}
                <input
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Rua / Avenida *"
                  className="w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-luxo-blue"
                />

                {/* Número */}
                <input
                  value={number}
                  onChange={(e) => setNumber(e.target.value)}
                  placeholder="Número *"
                  className="w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-luxo-blue"
                />

                {/* Bairro */}
                <input
                  value={neighborhood}
                  onChange={(e) => setNeighborhood(e.target.value)}
                  placeholder="Bairro *"
                  className="w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-luxo-blue"
                />

                {/* Complemento */}
                <input
                  value={complement}
                  onChange={(e) => setComplement(e.target.value)}
                  placeholder="Complemento (opcional)"
                  className="w-full rounded-xl border bg-white p-3 text-sm outline-none focus:border-luxo-blue"
                />

                <p className="text-xs text-slate-500">
                  O valor da entrega será confirmado pela consultora.
                </p>
              </div>
            )}

            {/* Pagamento */}
            <label className="text-xs text-slate-500">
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
            <label className="text-xs text-slate-500">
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
            <span>Total dos produtos</span>
            <span className="text-luxo-blue">{money(total)}</span>
          </div>

          {isDelivery && (
            <p className="text-center text-xs text-slate-500">
              Frete não incluso. Valor a confirmar com a consultora.
            </p>
          )}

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
