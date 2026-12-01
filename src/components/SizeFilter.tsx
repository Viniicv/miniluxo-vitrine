
import { motion } from 'framer-motion';
import { SIZES, type Size } from '../types';

export default function SizeFilter({
  size,
  setSize,
}: {
  size: Size | 'Todos';
  setSize: (s: Size | 'Todos') => void;
}) {
  const opts = ['Todos', ...SIZES];

  return (
    <div className="flex gap-2 overflow-x-auto pb-1">
      {opts.map((s) => (
        <motion.button
          whileTap={{ scale: 0.94 }}
          key={s}
          onClick={() => setSize(s as Size | 'Todos')}
          className={`relative shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold ${
            size === s
              ? 'text-white'
              : 'border border-slate-100 bg-white text-slate-600'
          }`}
        >
          {size === s && (
            <motion.span
              layoutId="size-pill"
              className="absolute inset-0 rounded-full bg-[#00A8D6]"
              transition={{
                type: 'spring',
                stiffness: 400,
                damping: 30,
              }}
            />
          )}

          <span className="relative z-10">{s}</span>
        </motion.button>
      ))}
    </div>
  );
}
