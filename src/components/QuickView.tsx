
import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, ShoppingBag } from 'lucide-react';
import type { Product, Size } from '../types';

const money = (v: number) =>
  v.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });

export default function QuickView({
  product,
  initialSize,
  onClose,
  onAdd,
}: {
  product: Product | null;
  initialSize: Size;
  onClose: () => void;
  onAdd: (p: Product, s: Size) => void;
}) {
  const [size, setSize] = useState(initialSize);

  useEffect(() => {
    if (product) setSize(initialSize);
  }, [product, initialSize]);

  return (
    <AnimatePresence>
      {product && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <button
            aria-label="Fechar"
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            onClick={onClose}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 18 }}
            transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            className="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FAF8F2] shadow-2xl md:grid-cols-2"
          >
            <button
              onClick={onClose}
              className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-2 text-slate-700"
            >
              <X size={18} />
            </button>

            <div className="max-h-[45vh] overflow-hidden md:max-h-none">
              <img
                src={product.image}
                alt={product.name}
                className="h-full min-h-[260px] w-full object-cover"
              />
            </div>

            <div className="flex flex-col p-5 sm:p-7">
              <p className="text-[10px] uppercase tracking-[.2em] text-[#C5A847]">
                Mini Luxo • Loja 204
              </p>

              <h2 className="mt-2 font-display text-2xl italic text-slate-800">
                {product.name}
              </h2>

              <p className="mt-2 text-lg font-extrabold text-[#00A8D6]">
                {money(product.price)}
              </p>

              <p className="mt-4 text-sm leading-relaxed text-slate-600">
                Uma escolha delicada para momentos especiais. Acabamento
                cuidadosamente selecionado, conforto e carinho em cada detalhe.
              </p>

              <p className="mt-4 text-xs font-semibold text-[#00A8D6]">
                ✦ Pronta entrega na Loja 204*
              </p>

              <p className="mt-1 text-[10px] text-slate-400">
                *Disponibilidade conforme estoque do tamanho.
              </p>

              <div className="mt-5">
                <p className="mb-2 text-xs font-bold text-slate-600">
                  Selecione o tamanho
                </p>

                <div className="flex flex-wrap gap-2">
                  {product.variants
                    .filter((v) => v.stock > 0)
                    .map((v) => (
                      <button
                        key={v.size}
                        onClick={() => setSize(v.size)}
                        className={`rounded-full border px-3 py-2 text-xs font-semibold ${
                          size === v.size
                            ? 'border-[#C5A847] bg-[#00A8D6] text-white'
                            : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        {v.size}
                      </button>
                    ))}
                </div>
              </div>

              <button
                disabled={!product.variants.some(
                  (v) => v.size === size && v.stock > 0
                )}
                onClick={() => {
                  onAdd(product, size);
                  onClose();
                }}
                className="mt-auto flex items-center justify-center gap-2 rounded-xl bg-[#00A8D6] py-3.5 text-sm font-bold text-white disabled:bg-slate-300"
              >
                <ShoppingBag size={17} />
                Adicionar à Sacola
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
