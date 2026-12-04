import { createFileRoute, Link, notFound } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { ArrowLeft, Loader2, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ProductImage } from '@/components/shop/ProductCard';
import { ShopShell, ShopError } from '@/components/shop/ShopShell';
import { money, productQuery } from '@/lib/shop/shopify';
import { useShopCart } from '@/stores/shopCart';

export const Route = createFileRoute('/produkt/$handle')({
  loader: async ({ context, params }) => {
    const product = await context.queryClient.ensureQueryData(productQuery(params.handle));
    if (!product) throw notFound();
    return product;
  },
  component: ProductPage,
  errorComponent: ({ error }) => <ShopError message={error instanceof Error ? error.message : 'Nie udało się załadować produktu.'} />,
  notFoundComponent: () => <ShopError message="Nie znaleziono produktu w katalogu OLMED." />,
  pendingComponent: () => <div role="status" className="mx-auto max-w-7xl px-5 py-24">Ładowanie produktu OLMED…</div>,
  head: ({ loaderData }) => {
    const title = loaderData ? `${loaderData.title} — Sklep OLMED Łęczna` : 'Produkt niedostępny — Sklep OLMED Łęczna';
    const description = loaderData?.description || 'Szczegóły części samochodowej w demonstracyjnym katalogu OLMED Łęczna.';
    return {
      meta: [
        { title }, { name: 'description', content: description },
        { property: 'og:title', content: title }, { property: 'og:description', content: description },
        { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'robots', content: 'noindex,follow' },
      ],
      links: loaderData ? [{ rel: 'canonical', href: `https://olmed.lovable.app/produkt/${encodeURIComponent(loaderData.handle)}` }] : [],
    };
  },
});

function ProductPage() {
  const { handle } = Route.useParams();
  const { data: product } = useSuspenseQuery(productQuery(handle));
  const [variantId, setVariantId] = useState('');
  const { busy, syncing, addItem } = useShopCart();
  if (!product) return <ShopError message="Nie znaleziono produktu w katalogu OLMED." />;
  const variant = product.variants.nodes.find(item => item.id === variantId) || product.variants.nodes[0];
  return <ShopShell><main className="mx-auto max-w-7xl px-5 py-10">
    <Link to="/sklep" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" />Wróć do katalogu</Link>
    <div className="grid items-start gap-8 md:grid-cols-2">
      <ProductImage product={product} large />
      <div className="min-w-0">
        <p className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">{product.productType}</p>
        <h1 className="break-words text-3xl font-bold leading-tight">{product.title}</h1>
        <p className="mt-5 whitespace-pre-line text-sm leading-7 text-muted-foreground">{product.description}</p>
        {product.variants.nodes.length > 1 && <label className="mt-6 block text-sm">Wariant<select className="shop-select mt-2 w-full" value={variant?.id || ''} onChange={event => setVariantId(event.target.value)}>{product.variants.nodes.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
        <p className="mt-6 text-xs text-muted-foreground">SKU: {variant?.sku || '—'}</p>
        <p className="mt-3 text-sm text-muted-foreground">{variant?.availableForSale ? 'Dostępny w katalogu Shopify' : 'Niedostępny'}</p>
        <p className="mt-6 text-xs text-muted-foreground">Cena testowa</p>
        <p className="mt-1 text-2xl font-bold">{variant ? money(variant.price) : '—'}</p>
        <Button className="mt-6 w-full sm:w-auto" disabled={!variant?.availableForSale || busy || syncing} onClick={() => { if (variant) void addItem(variant); }}>{busy ? <Loader2 className="animate-spin" /> : <ShoppingBag />}Dodaj do koszyka</Button>
        <p className="mt-5 text-xs leading-5 text-muted-foreground">Katalog demonstracyjny. Dopasowanie części do pojazdu potwierdź telefonicznie: <a href="tel:+48817521644" className="underline">81 752 16 44</a>. Nie składaj rzeczywistych zamówień.</p>
      </div>
    </div>
  </main></ShopShell>;
}