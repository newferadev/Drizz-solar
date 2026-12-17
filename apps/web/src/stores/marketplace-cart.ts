import { create } from "zustand";
import { persist } from "zustand/middleware";

interface MarketplaceCartState {
  items: Record<string, number>;
  add: (productId: string, max: number, amount?: number) => void;
  setQuantity: (productId: string, quantity: number, max: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
}

/** Cart shared by the marketplace list and each product detail page. */
export const useMarketplaceCart = create<MarketplaceCartState>()(
  persist(
    (set) => ({
      items: {},
      add: (productId, max, amount = 1) =>
        set((state) => {
          const current = state.items[productId] ?? 0;
          const next = Math.min(max, current + amount);
          if (next <= 0) return state;
          return { items: { ...state.items, [productId]: next } };
        }),
      setQuantity: (productId, quantity, max) =>
        set((state) => {
          if (quantity <= 0) {
            const { [productId]: _removed, ...rest } = state.items;
            return { items: rest };
          }
          return { items: { ...state.items, [productId]: Math.min(max, quantity) } };
        }),
      remove: (productId) =>
        set((state) => {
          const { [productId]: _removed, ...rest } = state.items;
          return { items: rest };
        }),
      clear: () => set({ items: {} }),
    }),
    { name: "drizz-marketplace-cart" },
  ),
);
