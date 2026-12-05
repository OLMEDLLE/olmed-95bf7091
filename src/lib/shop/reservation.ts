import { mutateCart, readCart, storefrontApiRequest, type Cart, type Variant } from './shopify';

export const RESERVATION_FEE = 1;
export const RESERVATION_HOURS = 48;
export const RESERVATION_TAG = 'olmed-reservation-service';
const RESERVATION_HANDLE = 'rezerwacja-czesci-odbior-osobisty-2-dni';
export const PICKUP_ADDRESS = 'OLMED · Rynek II 17, Łęczna';
export type PickupPayment = 'cash' | 'card' | 'online';
type DeliveryGroup = { id: string; deliveryOptions: { handle: string; deliveryMethodType: string }[] };
const paymentNames: Record<PickupPayment, string> = {
  cash: 'Gotówka przy odbiorze', card: 'Karta przy odbiorze', online: 'Produkty opłacone online',
};

// The fee is a real Shopify service. A paid service order is a request for staff
// to hold the listed parts; it cannot reserve physical variant inventory itself.
export async function preparePickupReservation(cartId: string, payment: PickupPayment): Promise<Cart> {
  const cart = await readCart(cartId);
  if (!cart?.totalQuantity || !cart.lines.nodes.length) throw new Error('Koszyk jest pusty. Dodaj części do rezerwacji.');
  if (cart.lines.nodes.reduce((sum, line) => sum + line.quantity, 0) !== cart.totalQuantity) throw new Error('Koszyk jest zbyt duży do rezerwacji. Podziel go na mniejsze zamówienia.');
  if (cart.lines.nodes.some(line => !line.merchandise.availableForSale || line.merchandise.product.tags.includes(RESERVATION_TAG))) throw new Error('Część produktów jest niedostępna lub koszyk zawiera już opłatę rezerwacyjną. Odśwież koszyk.');
  if (cart.cost.subtotalAmount.currencyCode !== 'PLN') throw new Error('Rezerwacja za 1 zł jest dostępna wyłącznie dla koszyka w PLN.');
  const { product: service } = await storefrontApiRequest<{ product: { tags: string[]; variants: { nodes: Pick<Variant, 'id' | 'availableForSale' | 'price'>[] } } | null }>(
    'query($handle: String!) { product(handle: $handle) { tags variants(first: 1) { nodes { id availableForSale price { amount currencyCode } } } } }', { handle: RESERVATION_HANDLE },
  );
  const fee = service?.variants.nodes[0];
  if (!service?.tags.includes(RESERVATION_TAG) || !fee?.availableForSale || fee.price.currencyCode !== 'PLN' || Number(fee.price.amount) !== RESERVATION_FEE) throw new Error('Opłata rezerwacyjna 1 zł jest chwilowo niedostępna. Skontaktuj się z OLMED.');
  const parts = cart.lines.nodes.map(line => ({
    variantId: line.merchandise.id, sku: line.merchandise.sku,
    title: line.merchandise.product.title, variant: line.merchandise.title,
    quantity: line.quantity, price: line.merchandise.price,
  }));
  const input = {
    lines: [
      ...(payment === 'online' ? parts.map(part => ({ merchandiseId: part.variantId, quantity: part.quantity })) : []),
      { merchandiseId: fee.id, quantity: 1 },
    ],
    buyerIdentity: { countryCode: 'PL', ...(payment === 'online' ? { preferences: { delivery: { deliveryMethod: ['PICK_UP'] } } } : {}) },
    attributes: [
      { key: 'olmed_reservation_hours', value: String(RESERVATION_HOURS) },
      { key: 'olmed_reservation_fee_pln', value: String(RESERVATION_FEE) },
      { key: 'olmed_pickup_payment', value: payment },
      { key: 'olmed_pickup_address', value: PICKUP_ADDRESS },
      { key: 'olmed_source_cart', value: cart.id },
      ...parts.map((part, index) => ({ key: `olmed_part_${index + 1}`, value: JSON.stringify(part) })),
    ],
    note: `Rezerwacja części na 2 dni (48 godzin od opłacenia), opłata dodatkowa 1 zł. ${PICKUP_ADDRESS}. ${paymentNames[payment]}. ${payment === 'online' ? 'Produkty płatne w tym zamówieniu.' : 'Produkty płatne osobno, w pełnej cenie przy odbiorze.'} OLMED potwierdza stan i ręcznie odkłada części; opłata nie blokuje automatycznie magazynu.`,
  };
  let reservation = await mutateCart('cartCreate', { input });
  if (payment === 'online') {
    const data = await storefrontApiRequest<{ cart: { deliveryGroups: { nodes: DeliveryGroup[] } } | null }>(
      'query($id: ID!) { cart(id: $id) { deliveryGroups(first: 100) { nodes { id deliveryOptions { handle deliveryMethodType } } } } }', { id: reservation.id },
    );
    const groups = data.cart?.deliveryGroups.nodes;
    const options = groups?.map(group => ({ deliveryGroupId: group.id, deliveryOptionHandle: group.deliveryOptions.find(option => option.deliveryMethodType === 'PICK_UP')?.handle }));
    if (!options?.length || options.some(option => !option.deliveryOptionHandle)) throw new Error('Płatność za produkty online z odbiorem osobistym wymaga włączenia odbioru w Shopify. Wybierz na razie gotówkę lub kartę przy odbiorze.');
    reservation = await mutateCart('cartSelectedDeliveryOptionsUpdate', { cartId: reservation.id, selectedDeliveryOptions: options });
  }
  if (reservation.cost.totalAmount.currencyCode !== 'PLN' || (payment !== 'online' && Number(reservation.cost.totalAmount.amount) !== RESERVATION_FEE)) throw new Error('Shopify zwróciło inną kwotę niż 1 zł. Nie uruchomiono płatności. Skontaktuj się z OLMED.');
  return reservation;
}