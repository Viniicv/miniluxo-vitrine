
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Gift, Crown, Store } from 'lucide-react';

export default function Header({
  count,
  onCart,
  onGiftList,
  onAdmin,
  showAdmin = false,
}: {
  count: number;
  onCart: () => void;
  onGiftList: () => void;
  onAdmin?: () => void;
  showAdmin?: boolean;
}) {
  return (
    <header className="sticky top-0 z-50 h-16 border-b border-[#C5A847]/10 bg-[#FAF8F2]/85 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-3 sm:px-4">

        {/* Logo */}
        <a href="/" className="shrink-0 leading-tight">
          <div className="font-display text-xl italic sm:text-2xl">
            <span className="text-[#C5A847]">Mini</span>{' '}
            <span className="text-[#00A8D6]">Luxo</span>
            <Crown
              className="ml-1.5 inline-block -mt-1 h-4 w-4 text-[#C5A847]"
              strokeWidth={1.75}
            />
          </div>
          <p className="hidden text-[9px] uppercase tracking-[.16em] text-slate-400 sm:block">
            Baby Store • Since 2017
          </p>
        </a>

        {/* Menu */}
        <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex">
          <a href="#colecao" className="hover:text-[#00A8D6]">Coleção</a>
          <a href="#colecao" className="hover:text-[#00A8D6]">Maternidade</a>
          <a href="#colecao" className="hover:text-[#00A8D6]">Batizado</a>
          <a href="#colecao" className="hover:text-[#00A8D6]">Kits</a>
        </nav>

        {/* Ações */}
        <div className="flex items-center gap-2 sm:gap-3">

          {/* Retorno administrativo - apenas sessão administrativa */}
          {showAdmin && onAdmin && (
            <button
              onClick={onAdmin}
              className="flex items-center gap-1 rounded-full border border-[#00A8D6]/30 bg-[#00A8D6]/5 px-2.5 py-2 text-xs font-semibold text-[#0086AD] transition hover:bg-[#00A8D6]/10"
            >
              <Store size={15} strokeWidth={1.5} />
              <span className="hidden sm:inline">Painel</span>
            </button>
          )}

          {/* Lista de presentes */}
          <motion.button
            onClick={onGiftList}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-1.5 rounded-full border border-[#C5A847]/60 bg-[#C5A847]/10 px-2.5 py-2 text-xs font-semibold text-[#9b7b20] transition hover:bg-[#C5A847]/20 sm:px-3"
          >
            <Gift size={16} strokeWidth={1.5} />
            <span className="whitespace-nowrap">
              <span className="hidden sm:inline">Lista de Presentes</span>
              <span className="sm:hidden">Presentes</span>
            </span>
          </motion.button>

          {/* Sacola */}
          <motion.button
            onClick={onCart}
            whileTap={{ scale: 0.88 }}
            aria-label="Abrir sacola"
            className="relative rounded-full p-2 text-slate-700 transition hover:bg-white"
          >
            <motion.div
              animate={count > 0 ? { scale: [1, 1.15, 1] } : { scale: 1 }}
              transition={{ duration: 0.35 }}
              key={count}
            >
              <ShoppingBag size={21} strokeWidth={1.5} />
            </motion.div>

            <AnimatePresence>
              {count > 0 && (
                <motion.span
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00A8D6] px-1 text-[10px] font-bold text-white"
                >
                  {count}
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
