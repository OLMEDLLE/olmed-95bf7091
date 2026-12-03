import { Link } from '@tanstack/react-router';
import { Package, Plus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { money, type Product } from '@/lib/shop/shopify';
import { useShopCart } from '@/stores/shopCart';
export function ProductImage({ product, large = false }: { product: Product; large?: boolean }) {
  const image = product.images.nodes[0];
  return <div className={`flex items-center justify-center overflow-hidden bg-surface ${large ? 'aspect-square' : 'aspect-[4/3]'}`}>{image ? <img src={image.url} alt={image.altText || product.title} loading="lazy" width={600} height={450} className="size-full object-contain"/> : <div className="flex flex-col items-center gap-3 text-muted-foreground"><Package className={large ? 'size-20' : 'size-12'} strokeWidth={1}/><span className="text-xs">Zdjęcie jeszcze niedodane</span></div>}</div>;
}
export function ProductCard({ product }: { product: Product }) {
  const variant = product.variants.nodes[0];
  const { busy, syncing, addItem } = useShopCart();
  return <article className="group flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-card transition-colors hover:border-primary/50"><Link to="/produkt/$handle" params={{ handle: product.handle }} aria-label={`Zobacz: ${product.title}`}><ProductImage product={product}/></Link><div className="flex flex-1 flex-col p-5"><p className="mb-2 text-[10px] uppercase tracking-widest text-muted-foreground">{product.productType}</p><Link to="/produkt/$handle" params={{ handle: product.handle }}><h2 className="min-h-12 text-base font-semibold leading-6">{product.title}</h2></Link><p className="mt-3 text-xs text-muted-foreground">SKU: {variant?.sku || '—'}</p><p className="mt-2 text-xs text-muted-foreground">{variant?.availableForSale ? (variant.quantityAvailable === null ? 'Dostępny w katalogu testowym' : `Dostępne w Shopify: ${variant.quantityAvailable} szt.`) : 'Niedostępny'}</p><div className="mt-auto flex items-end justify-between gap-3 pt-5"><div><span className="text-xs text-muted-foreground">Cena testowa</span><p className="text-xl font-bold">{variant ? money(variant.price) : '—'}</p></div><Button size="icon" aria-label={`Dodaj do koszyka: ${product.title}`} disabled={!variant?.availableForSale || busy || syncing} onClick={() => { if (variant) void addItem(variant); }}>{busy ? <Loader2 className="animate-spin"/> : <Plus/>}</Button></div></div></article>;
}
