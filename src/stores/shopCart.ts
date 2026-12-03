import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mutateCart, readCart, type Cart, type Variant } from '@/lib/shop/shopify';
import { cartNotFound } from '@/lib/shop/search';
type State = { cart: Cart | null; busy: boolean; syncing: boolean; error: string | null; open: boolean; setOpen: (open: boolean) => void; addItem: (variant: Variant, quantity?: number) => Promise<void>; updateQuantity: (lineId: string, quantity: number) => Promise<void>; removeItem: (lineId: string) => Promise<void>; syncCart: () => Promise<void> };
export const useShopCart = create<State>()(persist((set, get) => ({
  cart: null, busy: false, syncing: false, error: null, open: false,
  setOpen: open => set({ open }),
  addItem: async (variant, quantity = 1) => {
    await useShopCart.persist?.rehydrate();
    if (get().busy || get().syncing || !variant.availableForSale) return;
    set({ busy: true, error: null });
    try {
      const existing = get().cart;
      const line = existing?.lines.nodes.find(l => l.merchandise.id === variant.id);
      const cart = !existing ? await mutateCart('cartCreate', { input: { lines: [{ merchandiseId: variant.id, quantity }] } }) : line ? await mutateCart('cartLinesUpdate', { cartId: existing.id, lines: [{ id: line.id, quantity: line.quantity + quantity }] }) : await mutateCart('cartLinesAdd', { cartId: existing.id, lines: [{ merchandiseId: variant.id, quantity }] });
      set({ cart, open: true });
    } catch (error) { const message = error instanceof Error ? error.message : 'Nie udało się dodać produktu.'; set({ error: message, ...(cartNotFound(message) ? { cart: null } : {}) }); }
    finally { set({ busy: false }); }
  },
  updateQuantity: async (lineId, quantity) => {
    if (quantity <= 0) return get().removeItem(lineId);
    const cart = get().cart; if (!cart || get().busy || get().syncing) return;
    set({ busy: true, error: null });
    try { set({ cart: await mutateCart('cartLinesUpdate', { cartId: cart.id, lines: [{ id: lineId, quantity }] }) }); }
    catch (error) { const message = error instanceof Error ? error.message : 'Nie udało się zmienić ilości.'; set({ error: message, ...(cartNotFound(message) ? { cart: null } : {}) }); }
    finally { set({ busy: false }); }
  },
  removeItem: async lineId => {
    const cart = get().cart; if (!cart || get().busy || get().syncing) return;
    set({ busy: true, error: null });
    try { const updated = await mutateCart('cartLinesRemove', { cartId: cart.id, lineIds: [lineId] }); set({ cart: updated.totalQuantity ? updated : null }); }
    catch (error) { const message = error instanceof Error ? error.message : 'Nie udało się usunąć produktu.'; set({ error: message, ...(cartNotFound(message) ? { cart: null } : {}) }); }
    finally { set({ busy: false }); }
  },
  syncCart: async () => {
    const cart = get().cart; if (!cart || get().syncing || get().busy) return;
    set({ syncing: true });
    try { const updated = await readCart(cart.id); set({ cart: updated?.totalQuantity ? updated : null, error: null }); }
    catch (error) { set({ error: error instanceof Error ? error.message : 'Nie udało się odświeżyć koszyka.' }); }
    finally { set({ syncing: false }); }
  },
}), { name: 'olmed-shopify-cart', storage: createJSONStorage(() => localStorage), skipHydration: true, partialize: state => ({ cart: state.cart }) }));
