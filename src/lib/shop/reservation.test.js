import { afterEach, expect, test } from 'bun:test';
import { preparePickupReservation } from './reservation';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });
const price = { amount: '100.00', currencyCode: 'PLN' };
const source = { id: 'source-cart', totalQuantity: 3, cost: { subtotalAmount: { ...price, amount: '300.00' } }, lines: { nodes: [{ id: 'part-line', quantity: 3, merchandise: { id: 'part-variant', sku: 'PART-1', title: 'Default Title', availableForSale: true, price, product: { title: 'Filtr', tags: [] } } }] } };
function mockShopify({ feeAmount = '1.0', pickup = false, total = '1.0' } = {}) {
  const requests = [];
  globalThis.fetch = async (_url, init) => {
    const request = JSON.parse(String(init?.body)); requests.push(request);
    if (request.query.includes('deliveryGroups')) return Response.json({ data: { cart: { deliveryGroups: { nodes: [{ id: 'group', deliveryOptions: [{ handle: pickup ? 'pickup-option' : 'shipping-option', deliveryMethodType: pickup ? 'PICK_UP' : 'SHIPPING' }] }] } } } });
    if (request.query.includes('cartSelectedDeliveryOptionsUpdate')) return Response.json({ data: { cartSelectedDeliveryOptionsUpdate: { cart: { id: 'reservation-cart', cost: { totalAmount: { amount: total, currencyCode: 'PLN' } } }, userErrors: [] } } });
    if (request.query.includes('cartCreate')) return Response.json({ data: { cartCreate: { cart: { id: 'reservation-cart', cost: { totalAmount: { amount: total, currencyCode: 'PLN' } } }, userErrors: [] } } });
    if (request.query.includes('product(handle:')) return Response.json({ data: { product: { tags: ['olmed-reservation-service'], variants: { nodes: [{ id: 'fee-variant', availableForSale: true, price: { amount: feeAmount, currencyCode: 'PLN' } }] } } } });
    return Response.json({ data: { cart: structuredClone(source) } });
  };
  return requests;
}
test('reservation costs exactly 1 PLN once per basket; all product prices remain payable separately', async () => {
  const requests = mockShopify();
  const result = await preparePickupReservation(source.id, 'cash');
  const input = requests.find(request => request.query.includes('cartCreate'))?.variables.input;
  expect(input.lines).toEqual([{ merchandiseId: 'fee-variant', quantity: 1 }]);
  expect(result.cost.totalAmount).toEqual({ amount: '1.0', currencyCode: 'PLN' });
  expect(JSON.parse(input.attributes.find(attribute => attribute.key === 'olmed_part_1').value)).toMatchObject({ variantId: 'part-variant', quantity: 3, price: { amount: '100.00', currencyCode: 'PLN' } });
});
test('reservation duration is exactly two days, 48 hours', async () => {
  const requests = mockShopify();
  await preparePickupReservation(source.id, 'cash');
  const attributes = requests.find(request => request.query.includes('cartCreate'))?.variables.input.attributes;
  expect(attributes.find(attribute => attribute.key === 'olmed_reservation_hours').value).toBe('48');
});
test('cash and card at pickup are recorded without charging product prices online', async () => {
  for (const payment of ['cash', 'card']) {
    const requests = mockShopify();
    await preparePickupReservation(source.id, payment);
    const input = requests.find(request => request.query.includes('cartCreate'))?.variables.input;
    expect(input.attributes.find(attribute => attribute.key === 'olmed_pickup_payment').value).toBe(payment);
    expect(input.lines).toEqual([{ merchandiseId: 'fee-variant', quantity: 1 }]);
  }
});
test('online pickup charges all products plus one fee and selects Shopify pickup, not shipping', async () => {
  const requests = mockShopify({ pickup: true, total: '301.0' });
  const result = await preparePickupReservation(source.id, 'online');
  const input = requests.find(request => request.query.includes('cartCreate'))?.variables.input;
  expect(input.lines).toEqual([{ merchandiseId: 'part-variant', quantity: 3 }, { merchandiseId: 'fee-variant', quantity: 1 }]);
  expect(result.cost.totalAmount.amount).toBe('301.0');
  expect(requests.find(request => request.query.includes('cartSelectedDeliveryOptionsUpdate'))?.variables.selectedDeliveryOptions).toEqual([{ deliveryGroupId: 'group', deliveryOptionHandle: 'pickup-option' }]);
});
test('online pickup fails closed when Shopify offers shipping only', async () => {
  const requests = mockShopify({ total: '301.0' });
  await expect(preparePickupReservation(source.id, 'online')).rejects.toThrow('włączenia odbioru');
  expect(requests.some(request => request.query.includes('cartSelectedDeliveryOptionsUpdate'))).toBe(false);
});
test('changed Shopify fee or checkout total cannot silently charge more than 1 PLN', async () => {
  const requests = mockShopify({ feeAmount: '2.0' });
  await expect(preparePickupReservation(source.id, 'cash')).rejects.toThrow('1 zł');
  expect(requests.some(request => request.query.includes('cartCreate'))).toBe(false);
  mockShopify({ total: '2.0' });
  await expect(preparePickupReservation(source.id, 'card')).rejects.toThrow('inną kwotę');
});