import { afterEach, expect, test } from 'bun:test';
import { productsQuery, productQuery, readCart, mutateCart } from './shopify';

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test('catalog, product and cart requests work without inventory-read access', async () => {
  const queries = [];
  globalThis.fetch = async (_input, init) => {
    const body = JSON.parse(String(init?.body));
    queries.push(body.query);
    const cart = { id: 'cart-test', totalQuantity: 1 };
    return Response.json({ data: { products: { nodes: [] }, product: null, cart, cartCreate: { cart, userErrors: [] } } });
  };
  await productsQuery().queryFn();
  await productQuery('test-product').queryFn();
  await readCart('cart-test');
  await mutateCart('cartCreate', { input: { lines: [] } });
  expect(queries).toHaveLength(4);
  for (const query of queries) {
    expect(query).not.toContain('quantityAvailable');
    expect(query).toContain('availableForSale');
  }
});