import { queryOptions } from '@tanstack/react-query';
export const SHOP_DOMAIN = 'olmed-nv6vk-a2erf5ca.myshopify.com';
const ENDPOINT = `https://${SHOP_DOMAIN}/api/2026-10/graphql.json`;
const TOKEN = '0453c5794a0a91d1d5758c64d8e5efc6'; // Public Storefront token; never an Admin token.
export type Money = { amount: string; currencyCode: string };
export type Variant = { id: string; title: string; sku: string | null; barcode: string | null; availableForSale: boolean; price: Money; selectedOptions: { name: string; value: string }[] };
export type Product = { id: string; title: string; handle: string; description: string; productType: string; vendor: string; tags: string[]; images: { nodes: { url: string; altText: string | null }[] }; variants: { nodes: Variant[] } };
export type CartLine = { id: string; quantity: number; merchandise: Variant & { product: Product } };
export type Cart = { id: string; checkoutUrl: string; totalQuantity: number; cost: { totalAmount: Money; subtotalAmount: Money }; lines: { nodes: CartLine[] } };
export async function storefrontApiRequest<T>(query: string, variables: Record<string, unknown> = {}): Promise<T> {
  const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Shopify-Storefront-Access-Token': TOKEN }, body: JSON.stringify({ query, variables }) });
  if (response.status === 402) throw new Error('Dostęp do Shopify wymaga aktywnej subskrypcji. Sprawdź ustawienia rozliczeń w panelu Shopify.');
  if (!response.ok) throw new Error('Nie udało się połączyć z Shopify. Spróbuj ponownie.');
  const result = await response.json() as { data?: T; errors?: { message: string }[] };
  if (result.errors?.length || !result.data) throw new Error(result.errors?.map(e => e.message).join(', ') || 'Shopify nie zwróciło danych.');
  return result.data;
}
const PRODUCT_FIELDS = `id title handle description productType vendor tags images(first: 8) { nodes { url altText } } variants(first: 100) { nodes { id title sku barcode availableForSale price { amount currencyCode } selectedOptions { name value } } }`;
export const productsQuery = () => queryOptions({ queryKey: ['shopify', 'products'], staleTime: 60_000, queryFn: async () => (await storefrontApiRequest<{ products: { nodes: Product[] } }>(`query { products(first: 100, query: "-tag:olmed-reservation-service") { nodes { ${PRODUCT_FIELDS} } } }`)).products.nodes });
export const productQuery = (handle: string) => queryOptions({ queryKey: ['shopify', 'product', handle], staleTime: 60_000, queryFn: async () => (await storefrontApiRequest<{ product: Product | null }>(`query($handle: String!) { product(handle: $handle) { ${PRODUCT_FIELDS} } }`, { handle })).product });
const CART_FIELDS = `id checkoutUrl totalQuantity cost { totalAmount { amount currencyCode } subtotalAmount { amount currencyCode } } lines(first: 100) { nodes { id quantity merchandise { ... on ProductVariant { id title sku barcode availableForSale price { amount currencyCode } selectedOptions { name value } product { ${PRODUCT_FIELDS} } } } } }`;
type Payload = { cart: Cart | null; userErrors: { message: string }[] };
export async function mutateCart(operation: 'cartCreate' | 'cartLinesAdd' | 'cartLinesUpdate' | 'cartLinesRemove' | 'cartSelectedDeliveryOptionsUpdate', variables: Record<string, unknown>): Promise<Cart> {
  const signatures = { cartCreate: ['$input: CartInput!', 'input: $input'], cartLinesAdd: ['$cartId: ID!, $lines: [CartLineInput!]!', 'cartId: $cartId, lines: $lines'], cartLinesUpdate: ['$cartId: ID!, $lines: [CartLineUpdateInput!]!', 'cartId: $cartId, lines: $lines'], cartLinesRemove: ['$cartId: ID!, $lineIds: [ID!]!', 'cartId: $cartId, lineIds: $lineIds'], cartSelectedDeliveryOptionsUpdate: ['$cartId: ID!, $selectedDeliveryOptions: [CartSelectedDeliveryOptionInput!]!', 'cartId: $cartId, selectedDeliveryOptions: $selectedDeliveryOptions'] };
  const [signature, args] = signatures[operation];
  const data = await storefrontApiRequest<Record<string, Payload>>(`mutation(${signature}) { ${operation}(${args}) { cart { ${CART_FIELDS} } userErrors { message } } }`, variables);
  const payload = data[operation];
  if (payload?.userErrors.length) throw new Error(payload.userErrors.map(e => e.message).join(', '));
  if (!payload?.cart) throw new Error('Cart not found');
  return payload.cart;
}
export async function readCart(id: string) { return (await storefrontApiRequest<{ cart: Cart | null }>(`query($id: ID!) { cart(id: $id) { ${CART_FIELDS} } }`, { id })).cart; }
export function checkoutUrl(value: string) { const url = new URL(value); if (url.protocol !== 'https:' || !url.hostname.endsWith('.myshopify.com')) throw new Error('Nieprawidłowy adres płatności Shopify.'); url.searchParams.set('channel', 'online_store'); return url.toString(); }
export function money(value: Money) { return new Intl.NumberFormat('pl-PL', { style: 'currency', currency: value.currencyCode }).format(Number(value.amount)); }
