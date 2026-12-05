import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Phone, ShoppingBag, Moon, Sun, ArrowUpRight, Package, Minus, Plus, Trash2, ExternalLink, Loader2, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useShopCart } from '@/stores/shopCart';
import { money, checkoutUrl } from '@/lib/shop/shopify';
import logo from '@/assets/logo-olmed.png';
import { Advisor } from '@/components/ai/Advisor';
import { PickupReservation } from '@/components/shop/PickupReservation';
export function ShopShell({ children }: { children: ReactNode }) {
  const [light, setLight] = useState(false);
  const cart = useShopCart(s => s.cart);
  useEffect(() => { document.body.dataset['storeTheme'] = light ? 'light' : 'dark'; return () => { delete document.body.dataset['storeTheme']; }; }, [light]);
  return <div className="shop-experience min-h-screen bg-background text-foreground">
    <div className="border-b border-border bg-surface text-xs text-muted-foreground"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-5 py-2.5"><span>OLMED · Rynek II 17, Łęczna</span><a href="tel:+48817521644" className="flex items-center gap-2"><Phone className="size-3"/>81 752 16 44</a></div></div>
    <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur-xl"><div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-4">
      <Link to="/sklep" className="flex min-w-0 items-center gap-3"><img src={logo} alt="OLMED" width={44} height={44} className="size-11 rounded-md"/><span className="font-display text-xl font-bold">OLMED<span className="ml-2 text-xs font-normal text-muted-foreground">SKLEP</span></span></Link>
      <nav aria-label="Nawigacja sklepu" className="hidden items-center gap-8 text-sm md:flex"><Link to="/sklep">Katalog części</Link><Link to="/">Warsztat i OSKP <ArrowUpRight className="inline size-3.5"/></Link></nav>
      <div className="flex gap-2"><Button variant="ghost" size="icon" aria-label={light ? 'Włącz ciemny motyw' : 'Włącz jasny motyw'} title="Zmień motyw" onClick={() => setLight(!light)}>{light ? <Moon/> : <Sun/>}</Button><Button variant="outline" className="relative" aria-label={`Otwórz koszyk (${cart?.totalQuantity || 0})`} onClick={() => useShopCart.getState().setOpen(true)}><ShoppingBag/><span className="hidden sm:inline">Koszyk</span><span className="min-w-4 text-center">{cart?.totalQuantity || 0}</span></Button></div>
    </div></header>
    {children}
    <footer className="border-t border-border bg-surface px-5 py-10"><div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-3"><div><div className="font-display text-xl font-bold">OLMED Łęczna</div><p className="mt-3 text-sm text-muted-foreground">Piotr i Radosław Medyńscy<br/>Rynek II 17, Łęczna<br/>Pn–Pt 7:00–17:00 · Sob 7:00–14:00</p></div><div className="flex flex-col items-start gap-3 text-sm"><Link to="/">Warsztat i stacja kontroli pojazdów</Link><a href="tel:+48817521644">81 752 16 44</a><a href="mailto:olmedok@wp.pl">olmedok@wp.pl</a></div><div className="flex flex-col items-start gap-3 text-sm"><Link to="/sklep-informacje">Regulamin · dostawa · płatności</Link><Link to="/sklep-informacje">Prywatność i informacje o cenach</Link><p className="text-xs text-muted-foreground">Wersja demonstracyjna sklepu.<br/>Przykładowe produkty i ceny nie stanowią oferty.</p></div></div></footer>
    <CartDrawer/><Advisor/>
  </div>;
}
function CartDrawer() {
  const { cart, open, setOpen, busy: cartBusy, syncing, error, updateQuantity, removeItem, syncCart } = useShopCart();
  const [reservationBusy, setReservationBusy] = useState(false);
  const busy = cartBusy || reservationBusy;
  const [checkoutError, setCheckoutError] = useState('');
  useEffect(() => { if (open) void syncCart(); }, [open, syncCart]);
  return <Sheet open={open} onOpenChange={setOpen}><SheetContent className="flex h-[100dvh] w-full flex-col sm:max-w-lg"><SheetHeader><SheetTitle>Twój koszyk</SheetTitle><SheetDescription>{cart?.totalQuantity || 0} szt. · katalog demonstracyjny</SheetDescription></SheetHeader>
    <div className="min-h-0 flex-1 overflow-y-auto py-6">{!cart?.totalQuantity ? <div className="flex h-full flex-col items-center justify-center gap-4 text-muted-foreground"><ShoppingBag className="size-12"/><p>Koszyk jest pusty</p><Button variant="outline" onClick={() => setOpen(false)}>Wróć do katalogu</Button></div> : <div className="space-y-6">{cart.lines.nodes.map(line => <div key={line.id} className="border-b border-border pb-5"><Link to="/produkt/$handle" params={{ handle: line.merchandise.product.handle }} onClick={() => setOpen(false)} className="font-medium">{line.merchandise.product.title}</Link><p className="mt-1 text-xs text-muted-foreground">{line.merchandise.sku} · {line.merchandise.selectedOptions.filter(o => o.value !== 'Default Title').map(o => o.value).join(' / ')}</p><div className="mt-3 flex items-center justify-between gap-3"><div className="flex items-center gap-2"><Button size="icon" variant="outline" disabled={busy || syncing} aria-label={`Zmniejsz ilość: ${line.merchandise.product.title}`} onClick={() => void updateQuantity(line.id, line.quantity - 1)}><Minus/></Button><span className="w-8 text-center" aria-label="Ilość">{line.quantity}</span><Button size="icon" variant="outline" disabled={busy || syncing} aria-label={`Zwiększ ilość: ${line.merchandise.product.title}`} onClick={() => void updateQuantity(line.id, line.quantity + 1)}><Plus/></Button></div><span className="font-semibold">{money({ ...line.merchandise.price, amount: String(Number(line.merchandise.price.amount) * line.quantity) })}</span><Button variant="ghost" size="icon" disabled={busy || syncing} aria-label={`Usuń: ${line.merchandise.product.title}`} onClick={() => void removeItem(line.id)}><Trash2/></Button></div></div>)}
    <PickupReservation cart={cart} disabled={busy || syncing} onPreparingChange={setReservationBusy} />
    <div className="flex gap-3 text-sm text-muted-foreground"><Package className="size-5 shrink-0"/><p>Koszt i dostępne metody dostawy zostaną pokazane w Shopify. InPost i BLIK nie są jeszcze skonfigurowane.</p></div></div>}</div>
    {(error || checkoutError) && <p role="alert" className="mb-3 text-sm text-destructive">{error || checkoutError}</p>}
    {cart?.totalQuantity ? <div className="border-t border-border pt-5"><div className="mb-4 flex justify-between"><span>Suma produktów</span><strong>{money(cart.cost.subtotalAmount)}</strong></div><Button className="w-full" disabled={busy || syncing} onClick={() => { try { window.open(checkoutUrl(cart.checkoutUrl), '_blank', 'noopener,noreferrer'); } catch { setCheckoutError('Nie udało się otworzyć płatności. Odśwież koszyk.'); } }}>{busy || syncing ? <Loader2 className="animate-spin"/> : <ExternalLink/>}Przejdź do Shopify</Button><p className="mt-3 text-xs text-muted-foreground">Testowy katalog. Nie składaj rzeczywistych zamówień.</p></div> : null}
  </SheetContent></Sheet>;
}
export function ShopError({ message = 'Nie udało się załadować katalogu.' }: { message?: string }) { return <ShopShell><main className="mx-auto max-w-3xl px-5 py-24"><Wrench className="mb-6 size-10 text-primary"/><h1 className="text-3xl font-bold">Katalog OLMED chwilowo niedostępny</h1><p role="alert" className="mt-4 text-muted-foreground">{message}</p><Button variant="outline" className="mt-6" onClick={() => window.location.reload()}>Spróbuj ponownie</Button></main></ShopShell>; }
