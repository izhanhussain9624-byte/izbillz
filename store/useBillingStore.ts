import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BillItem } from '../types';

interface BillingState {
  clientId: string | null;
  items: BillItem[];
  taxEnabled: boolean;
  setClientId: (id: string | null) => void;
  addItem: (item: BillItem) => void;
  updateItem: (index: number, item: Partial<BillItem>) => void;
  removeItem: (index: number) => void;
  setTaxEnabled: (enabled: boolean) => void;
  clearDraft: () => void;
}

export const useBillingStore = create<BillingState>()(
  persist(
    (set) => ({
      clientId: null,
      items: [],
      taxEnabled: false,
      setClientId: (id) => set({ clientId: id }),
      addItem: (item) => set((state) => ({ items: [...state.items, item] })),
      updateItem: (index, newItem) =>
        set((state) => {
          const newItems = [...state.items];
          newItems[index] = { ...newItems[index], ...newItem };
          return { items: newItems };
        }),
      removeItem: (index) =>
        set((state) => ({
          items: state.items.filter((_, i) => i !== index),
        })),
      setTaxEnabled: (enabled) => set({ taxEnabled: enabled }),
      clearDraft: () => set({ clientId: null, items: [], taxEnabled: false }),
    }),
    {
      name: 'billing-draft-storage',
    }
  )
);
