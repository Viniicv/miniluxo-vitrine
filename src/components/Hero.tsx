
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';

export default function Hero({ onBrowse }: { onBrowse: () => void }) {
  return (
    <section className="mx-auto mt-3 grid max-w-6xl overflow-hidden rounded-3xl bg-[#FAF8F2] md:mt-5 md:min-h-[380px] md:grid-cols-2">
      <div className="flex flex-col justify-center px-6 py-10 sm:px-10 md:py-14">
        <motion.span
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-4 inline-flex w-fit rounded-full border border-[#C5A847]/40 bg-[#C5A847]/10 px-3 py-1 text-xs font-semibold tracking-wide text-[#9b7b20]"
        >
          Encanto em cada detalhe
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-3xl font-bold leading-tight text-slate-800 sm:text-4xl lg:text-5xl"
        >
          Pequenos looks,
          <span className="block text-[#00A8D6]">
            grandes momentos.
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
          className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base"
        >
          Descubra peças delicadas, confortáveis e cheias de carinho para acompanhar cada momento especial do seu bebê.
        </motion.p>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={onBrowse}
          className="mt-7 flex w-fit items-center gap-2 rounded-xl bg-[#00A8D6] px-6 py-3 font-semibold text-white shadow-md transition hover:brightness-95"
        >
          Explorar coleção
          <ArrowRight size={18} />
        </motion.button>
      </div>

      <div className="relative min-h-[260px] overflow-hidden md:min-h-full">
        <motion.img
          initial={{ scale: 1.08, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 1 }}
          src="https://images.unsplash.com/photo-1519689680058-324335c77eba?auto=format&fit=crop&w=1600&q=85"
          alt="Coleção delicada para bebê"
          className="absolute inset-0 h-full w-full object-cover"
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent" />

        <div className="absolute bottom-4 right-4 rounded-2xl border border-white/50 bg-white/80 px-4 py-3 shadow-lg backdrop-blur-md">
          <p className="text-xs font-medium text-slate-500">
            Mini Luxo
          </p>
          <p className="text-sm font-bold text-[#00A8D6]">
            Amor em forma de vestir
          </p>
        </div>
      </div>
    </section>
  );
}
