import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  Inventory,
  LocationGroup,
  Partner,
  CustomerGroup,
  DurationDiscountTier,
  LocationDiscountTier,
} from "@/types";
import defaultInventory from "@/data/inventory.json";

interface InventoryState {
  inventory: Inventory;
  setInventory: (inventory: Inventory) => void;
  resetToDefault: () => void;

  // Location Group CRUD
  addLocationGroup: (group: LocationGroup) => void;
  updateLocationGroup: (id: string, group: Partial<LocationGroup>) => void;
  deleteLocationGroup: (id: string) => void;

  // Partner CRUD
  addPartner: (groupId: string, partner: Partner) => void;
  updatePartner: (groupId: string, partnerId: string, partner: Partial<Partner>) => void;
  deletePartner: (groupId: string, partnerId: string) => void;

  // Customer Group CRUD
  addCustomerGroup: (group: CustomerGroup) => void;
  updateCustomerGroup: (id: string, group: Partial<CustomerGroup>) => void;
  deleteCustomerGroup: (id: string) => void;

  // Discount Tier CRUD
  addDurationDiscount: (groupId: string, tier: DurationDiscountTier) => void;
  updateDurationDiscount: (groupId: string, tierId: string, tier: Partial<DurationDiscountTier>) => void;
  deleteDurationDiscount: (groupId: string, tierId: string) => void;
  addLocationDiscount: (groupId: string, tier: LocationDiscountTier) => void;
  updateLocationDiscount: (groupId: string, tierId: string, tier: Partial<LocationDiscountTier>) => void;
  deleteLocationDiscount: (groupId: string, tierId: string) => void;
}

export const useInventoryStore = create<InventoryState>()(
  persist(
    (set) => ({
      inventory: defaultInventory as Inventory,

      setInventory: (inventory) => set({ inventory }),

      resetToDefault: () => set({ inventory: defaultInventory as Inventory }),

      // Location Group CRUD
      addLocationGroup: (group) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            locationGroups: [...state.inventory.locationGroups, group],
          },
        })),

      updateLocationGroup: (id, updates) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            locationGroups: state.inventory.locationGroups.map((g) =>
              g.id === id ? { ...g, ...updates } : g
            ),
          },
        })),

      deleteLocationGroup: (id) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            locationGroups: state.inventory.locationGroups.filter(
              (g) => g.id !== id
            ),
          },
        })),

      // Partner CRUD
      addPartner: (groupId, partner) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            locationGroups: state.inventory.locationGroups.map((g) =>
              g.id === groupId
                ? { ...g, partners: [...g.partners, partner] }
                : g
            ),
          },
        })),

      updatePartner: (groupId, partnerId, updates) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            locationGroups: state.inventory.locationGroups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    partners: g.partners.map((p) =>
                      p.id === partnerId ? { ...p, ...updates } : p
                    ),
                  }
                : g
            ),
          },
        })),

      deletePartner: (groupId, partnerId) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            locationGroups: state.inventory.locationGroups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    partners: g.partners.filter((p) => p.id !== partnerId),
                  }
                : g
            ),
          },
        })),

      // Customer Group CRUD
      addCustomerGroup: (group) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: [...state.inventory.customerGroups, group],
          },
        })),

      updateCustomerGroup: (id, updates) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === id ? { ...g, ...updates } : g
            ),
          },
        })),

      deleteCustomerGroup: (id) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.filter(
              (g) => g.id !== id
            ),
          },
        })),

      // Duration Discount Tier CRUD
      addDurationDiscount: (groupId, tier) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === groupId
                ? { ...g, durationDiscounts: [...g.durationDiscounts, tier] }
                : g
            ),
          },
        })),

      updateDurationDiscount: (groupId, tierId, updates) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    durationDiscounts: g.durationDiscounts.map((t) =>
                      t.id === tierId ? { ...t, ...updates } : t
                    ),
                  }
                : g
            ),
          },
        })),

      deleteDurationDiscount: (groupId, tierId) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    durationDiscounts: g.durationDiscounts.filter(
                      (t) => t.id !== tierId
                    ),
                  }
                : g
            ),
          },
        })),

      // Location Discount Tier CRUD
      addLocationDiscount: (groupId, tier) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === groupId
                ? { ...g, locationDiscounts: [...g.locationDiscounts, tier] }
                : g
            ),
          },
        })),

      updateLocationDiscount: (groupId, tierId, updates) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    locationDiscounts: g.locationDiscounts.map((t) =>
                      t.id === tierId ? { ...t, ...updates } : t
                    ),
                  }
                : g
            ),
          },
        })),

      deleteLocationDiscount: (groupId, tierId) =>
        set((state) => ({
          inventory: {
            ...state.inventory,
            customerGroups: state.inventory.customerGroups.map((g) =>
              g.id === groupId
                ? {
                    ...g,
                    locationDiscounts: g.locationDiscounts.filter(
                      (t) => t.id !== tierId
                    ),
                  }
                : g
            ),
          },
        })),
    }),
    {
      name: "gb-inventory-storage",
    }
  )
);
