import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft } from 'lucide-react';
import { ShopShell } from '@/components/shop/ShopShell';

export const Route = createFileRoute('/sklep-informacje')({
  component: ShopInformation,
  head: () => ({
    meta: [
      { title: 'Informacje o sklepie — OLMED Łęczna' },
      { name: 'description', content: 'Informacje o demonstracyjnym sklepie OLMED Łęczna, dostawie, płatnościach i kontakcie ze sprzedawcą.' },
      { property: 'og:title', content: 'Informacje o sklepie — OLMED Łęczna' },
      { property: 'og:description', content: 'Status sklepu OLMED, dostawa, płatności i kontakt.' },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary' },
      { name: 'robots', content: 'noindex,follow' },
    ],
    links: [{ rel: 'canonical', href: 'https://olmed.lovable.app/sklep-informacje' }],
  }),
});

function ShopInformation() {
  return <ShopShell><main className="mx-auto max-w-3xl px-5 py-10">
    <Link to="/sklep" className="mb-8 inline-flex items-center gap-2 text-sm text-muted-foreground"><ArrowLeft className="size-4" />Wróć do katalogu</Link>
    <h1 className="text-3xl font-bold">Informacje o sklepie OLMED</h1>
    <div className="mt-8 space-y-8 text-sm leading-7">
      <section><h2 className="text-xl font-semibold">Status sklepu i regulamin</h2><p className="mt-3 text-muted-foreground">Sklep jest wersją demonstracyjną. Przykładowe produkty i ceny nie stanowią oferty. Nie składaj rzeczywistych zamówień. Regulamin oraz pełne dane sprzedawcy wymagają zatwierdzenia przed uruchomieniem sprzedaży.</p></section>
      <section><h2 className="text-xl font-semibold">Dostawa i płatności</h2><p className="mt-3 text-muted-foreground">Dostępne metody dostawy i płatności zależą od konfiguracji Shopify. InPost i BLIK nie są jeszcze skonfigurowane. Warunki wysyłki wymagają potwierdzenia przed uruchomieniem sprzedaży.</p></section>
      <section><h2 className="text-xl font-semibold">Odbiór osobisty i rezerwacja na 2 dni</h2><p className="mt-3 text-muted-foreground">Odbiór: OLMED, Rynek II 17, Łęczna. Dodatkowa opłata za rezerwację wynosi 1 zł i nie jest odliczana od ceny produktów. Rezerwacja obejmuje 2 dni (48 godzin od opłacenia). Za produkty można zapłacić gotówką lub kartą przy odbiorze. Płatność za produkty online z odbiorem jest dostępna tylko wtedy, gdy Shopify udostępnia odbiór osobisty; karta i BLIK zależą od konfiguracji płatności.</p><p className="mt-3 text-muted-foreground">Opłata i lista części trafiają do zamówienia w Shopify po zakupie. OLMED potwierdza dostępność i ręcznie odkłada części; nie ma automatycznej blokady magazynu ani automatycznego zwalniania części po 48 godzinach. Samo przygotowanie płatności nie potwierdza rezerwacji. Sklep nadal jest testowy.</p></section>
      <section><h2 className="text-xl font-semibold">Prywatność i informacje o cenach</h2><p className="mt-3 text-muted-foreground">Ceny oraz dostępność katalogu pochodzą z Shopify i nie potwierdzają stanu magazynu stacjonarnego. Polityka prywatności sklepu wymaga zatwierdzenia przed uruchomieniem sprzedaży.</p></section>
      <section><h2 className="text-xl font-semibold">Kontakt z OLMED</h2><p className="mt-3 text-muted-foreground">OLMED · Rynek II 17, Łęczna<br /><a href="tel:+48817521644" className="underline">81 752 16 44</a><br /><a href="mailto:olmedok@wp.pl" className="underline">olmedok@wp.pl</a></p></section>
    </div>
  </main></ShopShell>;
}