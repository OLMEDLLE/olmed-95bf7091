import { useState } from 'react';
import { Banknote, CreditCard, Globe, MapPin, Clock3, Loader2, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { checkoutUrl, money, type Cart } from '@/lib/shop/shopify';
import { PICKUP_ADDRESS, preparePickupReservation, type PickupPayment } from '@/lib/shop/reservation';

const paymentOptions = [
  { value: 'cash', label: 'Gotówka przy odbiorze', icon: Banknote },
  { value: 'card', label: 'Karta przy odbiorze', icon: CreditCard },
  { value: 'online', label: 'Produkty opłacone online', icon: Globe },
] as const;

export function PickupReservation({ cart, disabled, onPreparingChange }: { cart: Cart; disabled: boolean; onPreparingChange: (preparing: boolean) => void }) {
  const [payment, setPayment] = useState<PickupPayment>('cash');
  const [preparing, setPreparing] = useState(false);
  const [error, setError] = useState('');
  const [prepared, setPrepared] = useState<{ signature: string; cart: Cart } | null>(null);
  const signature = JSON.stringify([cart.id, cart.lines.nodes.map(line => [line.id, line.quantity, line.merchandise.price]), cart.cost, payment]);
  const ready = prepared?.signature === signature ? prepared.cart : null;
  async function prepare() {
    if (disabled || preparing) return;
    setPreparing(true); onPreparingChange(true); setError('');
    try { setPrepared({ signature, cart: await preparePickupReservation(cart.id, payment) }); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Nie udało się przygotować rezerwacji. Spróbuj ponownie.'); }
    finally { setPreparing(false); onPreparingChange(false); }
  }
  function openPayment() {
    if (!ready || disabled || preparing) return;
    try {
      const tab = window.open(checkoutUrl(ready.checkoutUrl), '_blank', 'noopener,noreferrer');
      // With noopener browsers may return null even after opening successfully.
      void tab;
      setError('');
    } catch { setError('Nie udało się otworzyć płatności Shopify. Spróbuj ponownie.'); }
  }
  return <section aria-labelledby="pickup-title" className="border-t border-border pt-5">
    <div className="flex items-start justify-between gap-3">
      <div><h3 id="pickup-title" className="flex items-center gap-2 font-semibold"><MapPin className="size-4 text-primary" />Odbiór osobisty</h3><p className="mt-2 text-xs text-muted-foreground">{PICKUP_ADDRESS}</p></div>
      <span className="shrink-0 text-lg font-bold text-primary">1 zł</span>
    </div>
    <p className="mt-3 flex items-center gap-2 text-xs"><Clock3 className="size-4 shrink-0 text-primary" />Rezerwacja na 2 dni · dodatkowa opłata</p>
    <p className="mt-2 text-xs leading-5 text-muted-foreground">48 godzin od opłacenia rezerwacji. Cena produktów nie jest pomniejszana o 1 zł. Dostępność części potwierdza OLMED — opłata nie blokuje automatycznie magazynu.</p>
    <p className="mb-3 mt-4 text-sm font-medium">Płatność za produkty</p>
    <RadioGroup aria-label="Płatność za produkty przy odbiorze osobistym" value={payment} disabled={disabled || preparing} onValueChange={value => { if (value === 'cash' || value === 'card' || value === 'online') { setPayment(value); setError(''); } }} className="gap-3">
      {paymentOptions.map(option => <label key={option.value} htmlFor={`pickup-${option.value}`} className="flex cursor-pointer items-center gap-3 text-sm"><RadioGroupItem id={`pickup-${option.value}`} value={option.value} /><option.icon className="size-4 shrink-0 text-muted-foreground" /><span>{option.label}</span></label>)}
    </RadioGroup>
    <p className="mt-3 text-xs leading-5 text-muted-foreground">{payment === 'online' ? 'Produkty i opłata 1 zł w jednej płatności. Odbiór osobisty musi być dostępny w Shopify.' : 'Teraz płacisz tylko 1 zł online; pełną cenę produktów płacisz przy odbiorze.'} Karta i BLIK online zależą od konfiguracji Shopify; BLIK nie jest jeszcze włączony.</p>
    {ready && <div className="mt-4 flex items-center justify-between gap-3 text-sm"><span>Do zapłaty online</span><strong>{money(ready.cost.totalAmount)}</strong></div>}
    {error && <p role="alert" className="mt-3 text-xs leading-5 text-destructive">{error}</p>}
    <Button className="mt-4 h-auto min-h-10 w-full whitespace-normal py-2.5" variant={ready ? 'default' : 'outline'} disabled={disabled || preparing} onClick={() => { if (ready) openPayment(); else void prepare(); }}>
      {preparing ? <Loader2 className="animate-spin" /> : ready ? <ExternalLink /> : <Clock3 />}
      {preparing ? 'Przygotowywanie rezerwacji…' : ready ? `Zapłać ${money(ready.cost.totalAmount)} w Shopify` : payment === 'online' ? 'Przygotuj płatność z odbiorem' : 'Zarezerwuj na 2 dni — 1 zł'}
    </Button>
    {ready && <p role="status" className="mt-3 text-xs leading-5 text-muted-foreground">Płatność gotowa. To nie jest jeszcze opłacona rezerwacja. Szczegóły części i sposób płatności trafią do zamówienia Shopify po zakupie.</p>}
  </section>;
}