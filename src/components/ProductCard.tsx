
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ShoppingBag, Eye, Gift } from 'lucide-react';
import type { Product, Size } from '../types';

const money = (v: number) =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

export default function ProductCard({
  product,
  preferredSize,
  onAdd,
  onQuickView,
  giftMode = false,
  onGift,
}: {
  product: Product;
  preferredSize: Size | 'Todos';
  onAdd: (p: Product, s: Size) => void;
  onQuickView: (p: Product, s: Size) => void;
  giftMode?: boolean;
  onGift?: (p: Product, s: Size) => void;
}) {
  const available = product.variants.filter((v) => v.stock > 0);

  const [picked, setPicked] = useState<Size>(
    available.find((v) => v.size === preferredSize)?.size ||
      available[0]?.size ||
      'RN'
  );

  const [added, setAdded] = useState(false);
  const [giftAdded, setGiftAdded] = useState(false);

  const variant = product.variants.find((v) => v.size === picked);

  const badge =
    preferredSize !== 'Todos' && variant?.stock === 1
      ? 'Última peça'
      : product.badge;

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 22 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -6 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100/80 bg-white shadow-sm hover:shadow-xl hover:shadow-slate-200/50"
    >
      {/* Foto */}
      <div className="relative aspect-[4/5] overflow-hidden bg-stone-100">
        <button
          onClick={() => onQuickView(product, picked)}
          className="h-full w-full"
          aria-label={`Ver detalhes de ${product.name}`}
        >
          <motion.img
            whileHover={{ scale: 1.06 }}
            transition={{ duration: 0.6 }}
            src={product.image}
            alt={product.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
        </button>

        {badge && (
          <span className="absolute left-3 top-3 rounded-full bg-white/90 px-3 py-1 text-[10px] text-slate-700 shadow-sm backdrop-blur">
            {badge}
          </span>
        )}

        <button
          onClick={() => onQuickView(product, picked)}
          aria-label="Ver detalhes"
          className="absolute bottom-3 right-3 hidden rounded-full bg-white/90 p-2 text-slate-700 shadow-md backdrop-blur transition group-hover:block"
        >
          <Eye size={17} />
        </button>
      </div>

      {/* Informações */}
      <div className="flex flex-1 flex-col p-4">
        <h3 className="text-sm font-semibold leading-snug text-slate-800">
          {product.name}
        </h3>

        <p className="mt-1 font-extrabold text-[#00A8D6]">
          {money(product.price)}
        </p>

        {/* Tamanhos */}
        <div className="mb-4 mt-3 flex flex-wrap gap-1.5">
          {available.map((v) => (
            <motion.button
              whileTap={{ scale: 0.9 }}
              key={v.size}
              onClick={() => {
                setPicked(v.size);
                setGiftAdded(false);
              }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs transition ${
                picked === v.size
                  ? 'border-[#C5A847] bg-[#00A8D6] text-white shadow-sm'
                  : 'border-slate-200 text-slate-600 hover:border-[#00A8D6]'
              }`}
            >
              {v.size}
            </motion.button>
          ))}
        </div>

        {/* Lista de Presentes */}
        <AnimatePresence>
          {giftMode && (
            <motion.button
              key="gift-button"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => {
                if (!variant || variant.stock <= 0) return;
                onGift?.(product, picked);
                setGiftAdded(true);
                window.setTimeout(() => setGiftAdded(false), 1500);
              }}
              disabled={!variant || variant.stock <= 0}
              className="mb-2 flex w-full items-center justify-center gap-2 rounded-xl border border-[#C5A847] bg-[#C5A847]/10 py-2.5 text-xs font-bold text-[#9b7b20] transition hover:bg-[#C5A847]/20 disabled:opacity-40"
            >
              <AnimatePresence mode="wait">
                <motion.span
                  key={giftAdded ? 'gift-added' : 'gift'}
                  initial={{ opacity: 0, y: 3 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -3 }}
                  className="flex items-center gap-2"
                >
                  {giftAdded ? (
                    <>
                      <Check size={15} />
                      Incluído na Lista
                    </>
                  ) : (
                    <>
                      <Gift size={15} />
                      Incluir na Lista
                    </>
                  )}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          )}
        </AnimatePresence>

        {/* Sacola */}
        <motion.button
          whileTap={{ scale: 0.98 }}
          disabled={!variant || variant.stock <= 0}
          onClick={() => {
            onAdd(product, picked);
            setAdded(true);
            window.setTimeout(() => setAdded(false), 1500);
          }}
          className="mt-auto flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A8D6] py-3 text-sm font-bold text-white transition hover:brightness-95 disabled:bg-slate-300"
        >
          <AnimatePresence mode="wait">
            <motion.span
              key={added ? 'added' : 'add'}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              className="flex items-center gap-2"
            >
              {added ? (
                <>
                  <Check size={16} />
                  Adicionado
                </>
              ) : (
                <>
                  <ShoppingBag size={16} />
                  Adicionar à Sacola
                </>
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </motion.article>
  );
}
