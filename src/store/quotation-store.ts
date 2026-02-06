import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Quotation, CampaignConfig, PartnerSelection, AdDuration } from "@/types";

interface QuotationState {
  // Builder state
  step: 1 | 2 | 3 | 4;
  partnerSelections: PartnerSelection[]; // Partner selections with device count
  customerGroupId: string;
  campaign: CampaignConfig;
  manualDiscountPercent: number;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientPhone: string;
  notes: string;

  // Saved quotations
  quotations: Quotation[];

  // Actions
  setStep: (step: 1 | 2 | 3 | 4) => void;
  nextStep: () => void;
  prevStep: () => void;
  togglePartnerSelection: (groupId: string, partnerId: string, maxDevices: number, defaultAdDuration: AdDuration) => void;
  updatePartnerDeviceCount: (groupId: string, partnerId: string, count: number) => void;
  updatePartnerAdDuration: (groupId: string, partnerId: string, duration: AdDuration) => void;
  setPartnerSelections: (selections: PartnerSelection[]) => void;
  setCustomerGroupId: (id: string) => void;
  setCampaign: (campaign: Partial<CampaignConfig>) => void;
  setManualDiscount: (percent: number) => void;
  setClientInfo: (info: {
    clientName?: string;
    clientCompany?: string;
    clientEmail?: string;
    clientPhone?: string;
    notes?: string;
  }) => void;
  resetBuilder: () => void;

  // Quotation management
  saveQuotation: (quotation: Quotation) => void;
  updateQuotation: (id: string, quotation: Partial<Quotation>) => void;
  deleteQuotation: (id: string) => void;
  getQuotation: (id: string) => Quotation | undefined;
}

const getDefaultCampaign = (): CampaignConfig => {
  const today = new Date();
  const nextMonth = new Date(today);
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  return {
    startDate: today.toISOString().split("T")[0],
    endDate: nextMonth.toISOString().split("T")[0],
  };
};

export const useQuotationStore = create<QuotationState>()(
  persist(
    (set, get) => ({
      // Initial builder state
      step: 1,
      partnerSelections: [],
      customerGroupId: "standard",
      campaign: getDefaultCampaign(),
      manualDiscountPercent: 0,
      clientName: "",
      clientCompany: "",
      clientEmail: "",
      clientPhone: "",
      notes: "",

      // Saved quotations
      quotations: [],

      // Actions
      setStep: (step) => set({ step }),

      nextStep: () =>
        set((state) => ({
          step: Math.min(state.step + 1, 4) as 1 | 2 | 3 | 4,
        })),

      prevStep: () =>
        set((state) => ({
          step: Math.max(state.step - 1, 1) as 1 | 2 | 3 | 4,
        })),

      togglePartnerSelection: (groupId, partnerId, maxDevices, defaultAdDuration) =>
        set((state) => {
          const existing = state.partnerSelections.find(
            (s) => s.groupId === groupId && s.partnerId === partnerId
          );
          if (existing) {
            return {
              partnerSelections: state.partnerSelections.filter(
                (s) => !(s.groupId === groupId && s.partnerId === partnerId)
              ),
            };
          } else {
            return {
              partnerSelections: [
                ...state.partnerSelections,
                { groupId, partnerId, selectedDeviceCount: maxDevices, selectedAdDuration: defaultAdDuration },
              ],
            };
          }
        }),

      updatePartnerDeviceCount: (groupId, partnerId, count) =>
        set((state) => ({
          partnerSelections: state.partnerSelections.map((s) =>
            s.groupId === groupId && s.partnerId === partnerId
              ? { ...s, selectedDeviceCount: count }
              : s
          ),
        })),

      updatePartnerAdDuration: (groupId, partnerId, duration) =>
        set((state) => ({
          partnerSelections: state.partnerSelections.map((s) =>
            s.groupId === groupId && s.partnerId === partnerId
              ? { ...s, selectedAdDuration: duration }
              : s
          ),
        })),

      setPartnerSelections: (selections) => set({ partnerSelections: selections }),

      setCustomerGroupId: (id) => set({ customerGroupId: id }),

      setCampaign: (campaign) =>
        set((state) => ({
          campaign: { ...state.campaign, ...campaign },
        })),

      setManualDiscount: (percent) => set({ manualDiscountPercent: percent }),

      setClientInfo: (info) =>
        set((state) => ({
          clientName: info.clientName ?? state.clientName,
          clientCompany: info.clientCompany ?? state.clientCompany,
          clientEmail: info.clientEmail ?? state.clientEmail,
          clientPhone: info.clientPhone ?? state.clientPhone,
          notes: info.notes ?? state.notes,
        })),

      resetBuilder: () =>
        set({
          step: 1,
          partnerSelections: [],
          customerGroupId: "standard",
          campaign: getDefaultCampaign(),
          manualDiscountPercent: 0,
          clientName: "",
          clientCompany: "",
          clientEmail: "",
          clientPhone: "",
          notes: "",
        }),

      // Quotation management
      saveQuotation: (quotation) =>
        set((state) => ({
          quotations: [...state.quotations, quotation],
        })),

      updateQuotation: (id, updates) =>
        set((state) => ({
          quotations: state.quotations.map((q) =>
            q.id === id ? { ...q, ...updates } : q
          ),
        })),

      deleteQuotation: (id) =>
        set((state) => ({
          quotations: state.quotations.filter((q) => q.id !== id),
        })),

      getQuotation: (id) => get().quotations.find((q) => q.id === id),
    }),
    {
      name: "gb-quotation-storage",
    }
  )
);
