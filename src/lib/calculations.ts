import type {
  CampaignConfig,
  CustomerGroup,
  Partner,
  Inventory,
  LocationGroup,
  Quotation,
  QuotationLineItem,
  QuotationSummary,
  RevenueBreakdown,
  RevenueShare,
  PartnerSelection,
  AdDuration,
} from "@/types";

// Calculate number of days between two dates
export function calculateDays(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  return diffDays;
}

// Calculate weeks (rounded up)
export function calculateWeeks(days: number): number {
  return Math.ceil(days / 7);
}

// Calculate months (30 days per month)
export function calculateMonths(days: number): number {
  return Math.ceil(days / 30);
}

// Format currency in IDR
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

// Format number with thousand separators
export function formatNumber(num: number): string {
  return new Intl.NumberFormat("id-ID").format(Math.round(num));
}

// Get duration multiplier (base rate is for 30s)
export function getDurationMultiplier(adDuration: AdDuration): number {
  return adDuration / 30; // 15s = 0.5, 30s = 1, 45s = 1.5, 60s = 2
}

// Get the best rate based on duration for a partner
export function calculateBasePrice(
  partner: Partner,
  days: number,
  selectedDeviceCount?: number,
  adDuration: AdDuration = 30
): { price: number; rateType: string } {
  const { rateCard } = partner;
  const deviceCount = selectedDeviceCount ?? partner.deviceCount;
  const durationMultiplier = getDurationMultiplier(adDuration);

  // Calculate cost using each rate (per device), adjusted for ad duration
  const dailyCost = rateCard.perDay * durationMultiplier * days * deviceCount;
  const weeklyCost = rateCard.perWeek * durationMultiplier * calculateWeeks(days) * deviceCount;
  const monthlyCost = rateCard.perMonth * durationMultiplier * calculateMonths(days) * deviceCount;

  // Find the best (lowest) rate
  const rates = [
    { price: dailyCost, rateType: "daily" },
    { price: weeklyCost, rateType: "weekly" },
    { price: monthlyCost, rateType: "monthly" },
  ];

  return rates.reduce((best, current) =>
    current.price < best.price ? current : best
  );
}

// Calculate loops per day (how many times an ad plays per device per day)
export function calculateLoopsPerDay(
  operatingHoursPerDay: number,
  adDurationSeconds: AdDuration,
  maxAdsPerRotation: number
): number {
  // Total seconds in operating day
  const operatingSeconds = operatingHoursPerDay * 60 * 60;
  // Duration of one complete rotation cycle (all ads in rotation use same duration)
  const rotationDurationSeconds = adDurationSeconds * maxAdsPerRotation;
  // Number of complete rotations (loops) per day
  return Math.floor(operatingSeconds / rotationDurationSeconds);
}

// Calculate rotation duration in seconds
export function calculateRotationDuration(
  adDurationSeconds: AdDuration,
  maxAdsPerRotation: number
): number {
  return adDurationSeconds * maxAdsPerRotation;
}

// Get duration discount based on customer group and number of days
export function getDurationDiscount(
  customerGroup: CustomerGroup,
  days: number
): { percent: number; label: string } {
  const tier = customerGroup.durationDiscounts.find(
    (t) => days >= t.minDays && days <= t.maxDays
  );
  return tier
    ? { percent: tier.discountPercent, label: tier.label }
    : { percent: 0, label: "No discount" };
}

// Get location discount based on customer group and number of partners
export function getLocationDiscount(
  customerGroup: CustomerGroup,
  partnerCount: number
): { percent: number; label: string } {
  const tier = customerGroup.locationDiscounts.find(
    (t) =>
      partnerCount >= t.minLocations &&
      (t.maxLocations === null || partnerCount <= t.maxLocations)
  );
  return tier
    ? { percent: tier.discountPercent, label: tier.label }
    : { percent: 0, label: "No discount" };
}

// Calculate estimated impressions for a partner (1 slot booking)
export function calculateImpressions(
  partner: Partner,
  days: number,
  selectedDeviceCount?: number
): number {
  const deviceCount = selectedDeviceCount ?? partner.deviceCount;
  // Each booking = 1 slot, so share = 1 / maxAdsPerRotation
  const slotShare = 1 / partner.maxAdsPerRotation;
  return partner.dailyImpressions * deviceCount * days * slotShare;
}

// Calculate CPM (cost per thousand impressions)
export function calculateCPM(totalCost: number, impressions: number): number {
  if (impressions === 0) return 0;
  return (totalCost / impressions) * 1000;
}

// Calculate revenue breakdown for a given amount and revenue share
export function calculateRevenueBreakdown(
  amount: number,
  revenueShare: RevenueShare
): RevenueBreakdown {
  return {
    glassbox: (amount * revenueShare.glassbox) / 100,
    venuePartner: (amount * revenueShare.venuePartner) / 100,
    sales: (amount * revenueShare.sales) / 100,
    partner: (amount * revenueShare.partner) / 100,
    total: amount,
  };
}

// Aggregate revenue breakdowns
export function aggregateRevenueBreakdowns(
  breakdowns: RevenueBreakdown[]
): RevenueBreakdown {
  return breakdowns.reduce(
    (acc, curr) => ({
      glassbox: acc.glassbox + curr.glassbox,
      venuePartner: acc.venuePartner + curr.venuePartner,
      sales: acc.sales + curr.sales,
      partner: acc.partner + curr.partner,
      total: acc.total + curr.total,
    }),
    { glassbox: 0, venuePartner: 0, sales: 0, partner: 0, total: 0 }
  );
}

// Generate quotation number: GLB-YYYY-MM-XXXX
export function generateQuotationNumber(existingQuotations: Quotation[]): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const prefix = `GLB-${year}-${month}-`;

  const monthQuotations = existingQuotations.filter((q) =>
    q.quotationNumber.startsWith(prefix)
  );

  let maxNum = 0;
  monthQuotations.forEach((q) => {
    const numStr = q.quotationNumber.slice(prefix.length);
    const num = parseInt(numStr, 10);
    if (!isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  });

  const nextNum = String(maxNum + 1).padStart(4, "0");
  return `${prefix}${nextNum}`;
}

// Parse partner selection ID
export function parsePartnerSelectionId(id: string): {
  groupId: string;
  partnerId: string;
} {
  const [groupId, partnerId] = id.split(":");
  return { groupId, partnerId };
}

// Create partner selection ID
export function createPartnerSelectionId(
  groupId: string,
  partnerId: string
): string {
  return `${groupId}:${partnerId}`;
}

// Find partner by selection ID
export function findPartnerBySelectionId(
  inventory: Inventory,
  selectionId: string
): {
  group: LocationGroup;
  partner: Partner;
} | null {
  const { groupId, partnerId } = parsePartnerSelectionId(selectionId);

  const group = inventory.locationGroups.find((g) => g.id === groupId);
  if (!group) return null;

  const partner = group.partners.find((p) => p.id === partnerId);
  if (!partner) return null;

  return { group, partner };
}

// Calculate full quotation
export function calculateQuotation(
  inventory: Inventory,
  partnerSelections: PartnerSelection[],
  customerGroupId: string,
  campaign: CampaignConfig,
  manualDiscountPercent: number,
  clientInfo: {
    clientName: string;
    clientCompany?: string;
    clientEmail?: string;
    clientPhone?: string;
  },
  notes: string,
  existingQuotations: Quotation[]
): Quotation {
  const days = calculateDays(campaign.startDate, campaign.endDate);
  const customerGroup = inventory.customerGroups.find(
    (g) => g.id === customerGroupId
  );

  if (!customerGroup) {
    throw new Error("Customer group not found");
  }

  const partnerCount = partnerSelections.length;

  // Get discount tiers
  const durationDiscount = getDurationDiscount(customerGroup, days);
  const locationDiscount = getLocationDiscount(customerGroup, partnerCount);

  // Build line items
  const lineItems: QuotationLineItem[] = [];
  const revenueBreakdowns: RevenueBreakdown[] = [];
  let subtotal = 0;
  let totalImpressions = 0;

  partnerSelections.forEach((selection) => {
    const selectionId = createPartnerSelectionId(selection.groupId, selection.partnerId);
    const found = findPartnerBySelectionId(inventory, selectionId);
    if (!found) return;

    const { group, partner } = found;
    const selectedDeviceCount = selection.selectedDeviceCount;
    const adDuration = selection.selectedAdDuration;

    const { price } = calculateBasePrice(partner, days, selectedDeviceCount, adDuration);
    const impressions = calculateImpressions(
      partner,
      days,
      selectedDeviceCount
    );

    // Calculate loops per day for this partner (how many times ad plays per device)
    const loopsPerDay = calculateLoopsPerDay(
      partner.operatingHoursPerDay,
      adDuration,
      partner.maxAdsPerRotation
    );

    // Calculate total loops for entire campaign
    const totalLoops = loopsPerDay * days * selectedDeviceCount;

    // Apply combined discount (duration + location)
    const combinedDiscountPercent =
      durationDiscount.percent + locationDiscount.percent;
    const discountAmount = price * (combinedDiscountPercent / 100);
    const finalPrice = price - discountAmount;

    // Calculate revenue breakdown for this line item
    const breakdown = calculateRevenueBreakdown(finalPrice, partner.revenueShare);
    revenueBreakdowns.push(breakdown);

    lineItems.push({
      locationGroupName: group.name,
      partnerName: partner.name,
      venueType: partner.venueType,
      selectedDeviceCount,
      totalDeviceCount: partner.deviceCount,
      daysCount: days,
      adDurationSeconds: adDuration,
      basePrice: price,
      discountPercent: combinedDiscountPercent,
      discountAmount,
      finalPrice,
      loopsPerDay,
      totalLoops,
      estimatedViews: impressions,
      revenueShare: partner.revenueShare,
    });

    subtotal += price;
    totalImpressions += impressions;
  });

  // Calculate summary
  const durationDiscountAmount = subtotal * (durationDiscount.percent / 100);
  const locationDiscountAmount = subtotal * (locationDiscount.percent / 100);
  const totalAutoDiscount = durationDiscountAmount + locationDiscountAmount;

  const afterAutoDiscount = subtotal - totalAutoDiscount;
  const manualDiscountAmount = afterAutoDiscount * (manualDiscountPercent / 100);
  const totalDiscount = totalAutoDiscount + manualDiscountAmount;
  const grandTotal = subtotal - totalDiscount;

  const cpm = calculateCPM(grandTotal, totalImpressions);

  // Aggregate revenue breakdowns
  const revenueBreakdown = aggregateRevenueBreakdowns(revenueBreakdowns);

  const summary: QuotationSummary = {
    subtotal,
    durationDiscount: durationDiscountAmount,
    locationDiscount: locationDiscountAmount,
    manualDiscount: manualDiscountAmount,
    totalDiscount,
    grandTotal,
    totalImpressions,
    cpm,
    revenueBreakdown,
  };

  // Generate quotation
  const quotationNumber = generateQuotationNumber(existingQuotations);
  const quotationId = `q-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

  return {
    id: quotationId,
    quotationNumber,
    createdAt: new Date().toISOString(),
    clientName: clientInfo.clientName,
    clientCompany: clientInfo.clientCompany,
    clientEmail: clientInfo.clientEmail,
    clientPhone: clientInfo.clientPhone,
    customerGroupId,
    campaign,
    selectedPartners: partnerSelections.map((selection) => {
      const selectionId = createPartnerSelectionId(selection.groupId, selection.partnerId);
      const found = findPartnerBySelectionId(inventory, selectionId);
      if (!found) throw new Error("Invalid partner selection");
      return {
        locationGroupId: found.group.id,
        locationGroupName: found.group.name,
        partnerId: found.partner.id,
        partnerName: found.partner.name,
        venueType: found.partner.venueType,
        totalDeviceCount: found.partner.deviceCount,
        selectedDeviceCount: selection.selectedDeviceCount,
        selectedAdDuration: selection.selectedAdDuration,
        revenueShare: found.partner.revenueShare,
      };
    }),
    lineItems,
    summary,
    manualDiscountPercent,
    notes,
    status: "draft",
  };
}
