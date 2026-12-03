import { useEffect } from 'react';
import { useShopCart } from '@/stores/shopCart';
export function useShopCartSync() {
  useEffect(() => {
    void Promise.resolve(useShopCart.persist?.rehydrate()).then(() => useShopCart.getState().syncCart());
    const sync = () => { if (document.visibilityState === 'visible') void useShopCart.getState().syncCart(); };
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
}
