import { useState } from 'react';
import { Bot, Send, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { useNavigate } from '@tanstack/react-router';
import { normalize } from '@/lib/shop/search';
export function Advisor() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<{ from: 'you' | 'advisor'; text: string }[]>([]);
  const navigate = useNavigate();
  function send(value: string) {
    if (!value.trim()) return;
    const normalized = normalize(value);
    const answer = /vin|pasow|audi|bmw|rocznik/.test(normalized) ? 'To demonstracja: nie sprawdzam VIN ani zgodności części z pojazdem. Podaj model i numer części w rozmowie z OLMED: 81 752 16 44. Wyniki katalogu pokazują kategorię, nie potwierdzone dopasowanie.' : /pacz|dotrz|wysyl|dostaw/.test(normalized) ? 'Nie mam dostępu do zamówień ani śledzenia przesyłek. Termin i koszt dostawy wymagają konfiguracji sklepu. Skontaktuj się z OLMED, aby potwierdzić szczegóły.' : /olej/.test(normalized) ? 'Olej dobiera się według normy producenta, silnika i instrukcji auta — sama lepkość 5W-30 nie wystarcza. Mogę pokazać kategorię olejów, ale nie potwierdzę zgodności z Twoim pojazdem.' : 'Mogę skierować Cię do kategorii w katalogu demonstracyjnym. Nie potwierdzam dostępności w sklepie stacjonarnym ani zgodności części. W doborze pomoże OLMED: 81 752 16 44.';
    setMessages(previous => [...previous, { from: 'you', text: value }, { from: 'advisor', text: answer }]); setText('');
  }
  return <><Button className="fixed bottom-5 right-5 z-40 gap-2 shadow-elevated" aria-label="Otwórz Asystenta AI OLMED" onClick={() => setOpen(true)}><Bot/><span className="hidden sm:inline">Asystent OLMED</span></Button><Sheet open={open} onOpenChange={setOpen}><SheetContent className="flex h-[100dvh] w-full flex-col sm:max-w-lg"><SheetHeader><SheetTitle>Asystent AI OLMED</SheetTitle><SheetDescription>Demonstracja · bez sprawdzania VIN i zamówień</SheetDescription></SheetHeader><div className="flex-1 overflow-y-auto py-5"><p className="mb-5 text-sm text-muted-foreground">W czym mogę pomóc?</p><div className="flex flex-wrap gap-2">{['Sprawdź pasowanie po VIN', 'Kiedy dotrze moja paczka?', 'Pomoc w doborze oleju'].map(prompt => <Button key={prompt} variant="outline" size="sm" className="h-auto whitespace-normal py-2" onClick={() => send(prompt)}>{prompt}</Button>)}</div><div className="mt-6 space-y-4" aria-live="polite">{messages.map((message, index) => <div key={index} className={message.from === 'you' ? 'ml-8 border-l-2 border-primary bg-secondary p-4 text-sm' : 'mr-4 border-l-2 border-border p-4 text-sm leading-relaxed'}><span className="mb-2 block text-xs text-muted-foreground">{message.from === 'you' ? 'Ty' : 'OLMED · demonstracja'}</span>{message.text}</div>)}</div>{messages.length > 0 && <Button variant="secondary" className="mt-5" onClick={() => { void navigate({ to: '/sklep', search: { q: text || messages.filter(m => m.from === 'you').at(-1)?.text || '' } }); setOpen(false); }}>Pokaż wyniki katalogu</Button>}</div><form className="flex gap-2 border-t border-border pt-4" onSubmit={event => { event.preventDefault(); send(text); }}><Input aria-label="Wiadomość do asystenta" placeholder="Napisz, jakiej części szukasz…" value={text} maxLength={500} onChange={event => setText(event.target.value)}/><Button size="icon" type="submit" aria-label="Wyślij wiadomość" disabled={!text.trim()}><Send/></Button></form><a href="tel:+48817521644" className="mt-3 flex items-center gap-2 text-xs text-muted-foreground"><Phone className="size-3"/>Porozmawiaj z OLMED: 81 752 16 44</a></SheetContent></Sheet></>;
}
