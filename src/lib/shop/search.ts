import type { Product } from './shopify';
export function normalize(text: string) { return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l'); }
export function smartTerms(text: string) {
  const value = normalize(text);
  if (/klock|kloc|hamulc.*przod/.test(value)) return ['klock'];
  if (/tarcze|tarcz/.test(value)) return ['tarcz'];
  if (/filtr.*kabin|kabin.*filtr/.test(value)) return ['filtr', 'kabin'];
  if (/filtr.*olej|olej.*filtr/.test(value)) return ['filtr', 'olej'];
  if (/zarow|zaruw|h7/.test(value)) return ['h7'];
  if (/wycier/.test(value)) return ['wycier'];
  if (/dot\s*4|plyn.*hamul/.test(value)) return ['dot'];
  if (/olej|5w.?30/.test(value)) return ['olej'];
  return value.split(/\s+/).filter(Boolean);
}
export function matchesProduct(product: Product, text: string) {
  if (!text.trim()) return true;
  const haystack = normalize([product.title, product.productType, product.vendor, ...product.tags, ...product.variants.nodes.flatMap(v => [v.sku || '', v.barcode || ''])].join(' '));
  return smartTerms(text).every(term => haystack.includes(term));
}
export function cartNotFound(message: string) { return /cart not found|does not exist|expired/i.test(message); }
