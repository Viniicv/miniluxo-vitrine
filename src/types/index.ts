export const SIZES = ['RN','P','M','G','1 ano','2 anos','4 anos'] as const;
export type Size = typeof SIZES[number];
export type Category = 'Maternidade'|'Batizado'|'Vestidos'|'Conjuntos'|'Macacões';
export type Variant = { id?:string; size:Size; stock:number };
export type Product = { id:string; name:string; category:Category; price:number; badge?:string|null; image:string; active:boolean; variants:Variant[] };
export type CartItem = { product:Product; size:Size; quantity:number };
