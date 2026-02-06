// Screen/Device types
export type ScreenType = "LED" | "LCD" | "Digital Signage" | "Tablet" | "TV" | "Monitor";

// Venue types from actual inventory
export type VenueType =
  | "Bar"
  | "Bar, Billiard"
  | "Barbershop"
  | "Billiard"
  | "Bus Shelter"
  | "Coffee Shop"
  | "Coffee Shop, Billiard"
  | "Fitness Center"
  | "Hotel"
  | "Klinik Kecantikan"
  | "Restaurant"
  | "University"
  | "Other";

// Installation status
export type InstallationStatus = "Terpasang" | "Belum Terpasang";

// Device ownership
export type DeviceOwnership = "Glassbox" | "Venue Partner";

// Revenue sharing structure (percentages)
export interface RevenueShare {
  glassbox: number;
  venuePartner: number;
  sales: number;
  partner: number; // e.g., Dignistra
}

// Rate card structure
export interface RateCard {
  perDay: number;
  perWeek: number;
  perMonth: number;
}

// Available ad durations
export type AdDuration = 15 | 30 | 45 | 60;

// Partner/Venue
export interface Partner {
  id: string;
  name: string;
  venueType: VenueType;
  address: string;
  installationStatus: InstallationStatus;
  deviceCount: number;
  deviceOwnership: DeviceOwnership;
  revenueShare: RevenueShare;
  rateCard: RateCard; // perMonth is base rate for 30s slot
  dailyImpressions: number;
  // Rotation configuration per device
  maxAdsPerRotation: number; // Max advertisers per rotation (e.g., 5 for TransJakarta)
  availableAdDurations: AdDuration[]; // Available ad durations at this location [15, 30, 45, 60]
  operatingHoursPerDay: number; // Hours the device runs per day
  bookedSlots: number; // Currently booked ad slots
  notes?: string;
}

// Location group (grouping by venue type or custom grouping)
export interface LocationGroup {
  id: string;
  name: string;
  description?: string;
  partners: Partner[];
}

// Discount tier based on duration
export interface DurationDiscountTier {
  id: string;
  minDays: number;
  maxDays: number;
  label: string;
  discountPercent: number;
}

// Discount tier based on number of locations
export interface LocationDiscountTier {
  id: string;
  minLocations: number;
  maxLocations: number | null;
  label: string;
  discountPercent: number;
}

// Customer group with discount tiers
export interface CustomerGroup {
  id: string;
  name: string;
  description?: string;
  durationDiscounts: DurationDiscountTier[];
  locationDiscounts: LocationDiscountTier[];
}

// Complete inventory structure
export interface Inventory {
  locationGroups: LocationGroup[];
  customerGroups: CustomerGroup[];
}

// Campaign configuration
export interface CampaignConfig {
  startDate: string;
  endDate: string;
  // Note: Each booking = 1 slot per location. Slot duration is defined per location.
}

// Selection entry with device quantity and ad duration
export interface PartnerSelection {
  groupId: string;
  partnerId: string;
  selectedDeviceCount: number; // How many devices to book (can be less than total)
  selectedAdDuration: AdDuration; // Selected ad duration (15, 30, 45, 60 seconds)
}

// Selected partner for quotation (with actual selected count)
export interface SelectedPartner {
  locationGroupId: string;
  locationGroupName: string;
  partnerId: string;
  partnerName: string;
  venueType: VenueType;
  totalDeviceCount: number;
  selectedDeviceCount: number;
  selectedAdDuration: AdDuration;
  revenueShare: RevenueShare;
}

// Line item in quotation
export interface QuotationLineItem {
  locationGroupName: string;
  partnerName: string;
  venueType: VenueType;
  selectedDeviceCount: number;
  totalDeviceCount: number;
  daysCount: number;
  adDurationSeconds: AdDuration; // Selected ad duration
  basePrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
  // Metrics
  loopsPerDay: number; // How many times the ad plays per device per day
  totalLoops: number; // Total plays for entire campaign (loopsPerDay * days * devices)
  estimatedViews: number; // Estimated total views
  revenueShare: RevenueShare;
}

// Revenue breakdown (internal use only)
export interface RevenueBreakdown {
  glassbox: number;
  venuePartner: number;
  sales: number;
  partner: number;
  total: number;
}

// Quotation summary
export interface QuotationSummary {
  subtotal: number;
  durationDiscount: number;
  locationDiscount: number;
  manualDiscount: number;
  totalDiscount: number;
  grandTotal: number;
  totalImpressions: number;
  cpm: number;
  revenueBreakdown: RevenueBreakdown;
}

// Complete quotation
export interface Quotation {
  id: string;
  quotationNumber: string;
  createdAt: string;
  createdBy?: string; // User ID who created this quotation
  createdByName?: string; // User name for display
  clientName: string;
  clientCompany?: string;
  clientEmail?: string;
  clientPhone?: string;
  customerGroupId: string;
  campaign: CampaignConfig;
  selectedPartners: SelectedPartner[];
  lineItems: QuotationLineItem[];
  summary: QuotationSummary;
  manualDiscountPercent: number;
  notes?: string;
  termsAndConditions?: string;
  status: "draft" | "sent" | "accepted" | "rejected";
}

// Quotation builder state
export interface QuotationBuilderState {
  step: 1 | 2 | 3 | 4;
  partnerSelections: PartnerSelection[]; // Changed from string IDs to include quantity
  customerGroupId: string;
  campaign: CampaignConfig;
  manualDiscountPercent: number;
  clientName: string;
  clientCompany: string;
  clientEmail: string;
  clientPhone: string;
  notes: string;
}
