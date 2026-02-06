"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useInventoryStore } from "@/store/inventory-store";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Monitor,
  MapPin,
  Users,
  RotateCcw,
  Building2,
  Percent,
} from "lucide-react";
import type { Partner, CustomerGroup, DurationDiscountTier, LocationDiscountTier, VenueType, InstallationStatus, DeviceOwnership, AdDuration } from "@/types";
import { Checkbox as CheckboxPrimitive } from "@/components/ui/checkbox";
import { formatCurrency } from "@/lib/calculations";

function generateId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const VENUE_TYPES: VenueType[] = [
  "Bar", "Bar, Billiard", "Barbershop", "Billiard", "Bus Shelter",
  "Coffee Shop", "Coffee Shop, Billiard", "Fitness Center", "Hotel",
  "Klinik Kecantikan", "Restaurant", "University", "Other"
];

export default function AdminPage() {
  const router = useRouter();
  const { user, isLoading, isAdmin } = useAuth();
  const {
    inventory,
    addLocationGroup,
    updateLocationGroup,
    deleteLocationGroup,
    addPartner,
    updatePartner,
    deletePartner,
    addCustomerGroup,
    updateCustomerGroup,
    deleteCustomerGroup,
    addDurationDiscount,
    updateDurationDiscount,
    deleteDurationDiscount,
    addLocationDiscount,
    updateLocationDiscount,
    deleteLocationDiscount,
    resetToDefault,
  } = useInventoryStore();

  // Redirect if not logged in or not admin
  useEffect(() => {
    if (!isLoading && (!user || !isAdmin)) {
      router.push("/");
    }
  }, [user, isLoading, isAdmin, router]);

  // Dialog states
  const [newGroupDialog, setNewGroupDialog] = useState(false);
  const [editGroupDialog, setEditGroupDialog] = useState<string | null>(null);
  const [newPartnerDialog, setNewPartnerDialog] = useState<string | null>(null);
  const [editPartnerDialog, setEditPartnerDialog] = useState<{groupId: string; partnerId: string} | null>(null);

  const [newCustomerGroupDialog, setNewCustomerGroupDialog] = useState(false);
  const [editCustomerGroupDialog, setEditCustomerGroupDialog] = useState<string | null>(null);
  const [newDurationTierDialog, setNewDurationTierDialog] = useState<string | null>(null);
  const [newLocationTierDialog, setNewLocationTierDialog] = useState<string | null>(null);

  // Form states
  const [groupForm, setGroupForm] = useState({ name: "", description: "" });
  const [partnerForm, setPartnerForm] = useState({
    name: "",
    venueType: "Coffee Shop" as VenueType,
    address: "",
    installationStatus: "Belum Terpasang" as InstallationStatus,
    deviceCount: 1,
    deviceOwnership: "Venue Partner" as DeviceOwnership,
    revenueGlassbox: 40,
    revenueVenuePartner: 50,
    revenueSales: 10,
    revenuePartner: 0,
    perMonth: 200000,
    dailyImpressions: 3000,
    operatingHoursPerDay: 12,
    maxAdsPerRotation: 8,
    availableAdDurations: [15, 30, 45, 60] as AdDuration[],
  });
  const [customerGroupForm, setCustomerGroupForm] = useState({ name: "", description: "" });
  const [durationTierForm, setDurationTierForm] = useState({
    minDays: 1,
    maxDays: 30,
    label: "",
    discountPercent: 0,
  });
  const [locationTierForm, setLocationTierForm] = useState({
    minLocations: 1,
    maxLocations: 5,
    label: "",
    discountPercent: 0,
  });

  // Location Group handlers
  const handleAddGroup = () => {
    if (!groupForm.name) return;
    addLocationGroup({
      id: generateId("group"),
      name: groupForm.name,
      description: groupForm.description,
      partners: [],
    });
    setGroupForm({ name: "", description: "" });
    setNewGroupDialog(false);
  };

  const handleUpdateGroup = (id: string) => {
    if (!groupForm.name) return;
    updateLocationGroup(id, { name: groupForm.name, description: groupForm.description });
    setEditGroupDialog(null);
    setGroupForm({ name: "", description: "" });
  };

  // Partner handlers
  const handleAddPartner = (groupId: string) => {
    if (!partnerForm.name) return;
    const newPartner: Partner = {
      id: generateId("partner"),
      name: partnerForm.name,
      venueType: partnerForm.venueType,
      address: partnerForm.address,
      installationStatus: partnerForm.installationStatus,
      deviceCount: partnerForm.deviceCount,
      deviceOwnership: partnerForm.deviceOwnership,
      revenueShare: {
        glassbox: partnerForm.revenueGlassbox,
        venuePartner: partnerForm.revenueVenuePartner,
        sales: partnerForm.revenueSales,
        partner: partnerForm.revenuePartner,
      },
      rateCard: {
        perDay: Math.round(partnerForm.perMonth / 30),
        perWeek: Math.round(partnerForm.perMonth / 4),
        perMonth: partnerForm.perMonth,
      },
      dailyImpressions: partnerForm.dailyImpressions,
      maxAdsPerRotation: partnerForm.maxAdsPerRotation,
      availableAdDurations: partnerForm.availableAdDurations,
      operatingHoursPerDay: partnerForm.operatingHoursPerDay,
      bookedSlots: 0,
    };
    addPartner(groupId, newPartner);
    resetPartnerForm();
    setNewPartnerDialog(null);
  };

  const handleUpdatePartner = (groupId: string, partnerId: string) => {
    updatePartner(groupId, partnerId, {
      name: partnerForm.name,
      venueType: partnerForm.venueType,
      address: partnerForm.address,
      installationStatus: partnerForm.installationStatus,
      deviceCount: partnerForm.deviceCount,
      deviceOwnership: partnerForm.deviceOwnership,
      revenueShare: {
        glassbox: partnerForm.revenueGlassbox,
        venuePartner: partnerForm.revenueVenuePartner,
        sales: partnerForm.revenueSales,
        partner: partnerForm.revenuePartner,
      },
      rateCard: {
        perDay: Math.round(partnerForm.perMonth / 30),
        perWeek: Math.round(partnerForm.perMonth / 4),
        perMonth: partnerForm.perMonth,
      },
      dailyImpressions: partnerForm.dailyImpressions,
      operatingHoursPerDay: partnerForm.operatingHoursPerDay,
      maxAdsPerRotation: partnerForm.maxAdsPerRotation,
      availableAdDurations: partnerForm.availableAdDurations,
    });
    resetPartnerForm();
    setEditPartnerDialog(null);
  };

  const resetPartnerForm = () => {
    setPartnerForm({
      name: "",
      venueType: "Coffee Shop",
      address: "",
      installationStatus: "Belum Terpasang",
      deviceCount: 1,
      deviceOwnership: "Venue Partner",
      revenueGlassbox: 40,
      revenueVenuePartner: 50,
      revenueSales: 10,
      revenuePartner: 0,
      perMonth: 200000,
      dailyImpressions: 3000,
      operatingHoursPerDay: 12,
      maxAdsPerRotation: 8,
      availableAdDurations: [15, 30, 45, 60],
    });
  };

  const loadPartnerForEdit = (groupId: string, partnerId: string) => {
    const group = inventory.locationGroups.find(g => g.id === groupId);
    const partner = group?.partners.find(p => p.id === partnerId);
    if (partner) {
      setPartnerForm({
        name: partner.name,
        venueType: partner.venueType,
        address: partner.address,
        installationStatus: partner.installationStatus,
        deviceCount: partner.deviceCount,
        deviceOwnership: partner.deviceOwnership,
        revenueGlassbox: partner.revenueShare.glassbox,
        revenueVenuePartner: partner.revenueShare.venuePartner,
        revenueSales: partner.revenueShare.sales,
        revenuePartner: partner.revenueShare.partner,
        perMonth: partner.rateCard.perMonth,
        dailyImpressions: partner.dailyImpressions,
        operatingHoursPerDay: partner.operatingHoursPerDay,
        maxAdsPerRotation: partner.maxAdsPerRotation,
        availableAdDurations: partner.availableAdDurations,
      });
    }
  };

  // Customer Group handlers
  const handleAddCustomerGroup = () => {
    if (!customerGroupForm.name) return;
    addCustomerGroup({
      id: generateId("cg"),
      name: customerGroupForm.name,
      description: customerGroupForm.description,
      durationDiscounts: [],
      locationDiscounts: [],
    });
    setCustomerGroupForm({ name: "", description: "" });
    setNewCustomerGroupDialog(false);
  };

  const handleAddDurationTier = (groupId: string) => {
    addDurationDiscount(groupId, {
      id: generateId("dt"),
      ...durationTierForm,
    });
    setDurationTierForm({ minDays: 1, maxDays: 30, label: "", discountPercent: 0 });
    setNewDurationTierDialog(null);
  };

  const handleAddLocationTier = (groupId: string) => {
    addLocationDiscount(groupId, {
      id: generateId("lt"),
      minLocations: locationTierForm.minLocations,
      maxLocations: locationTierForm.maxLocations || null,
      label: locationTierForm.label,
      discountPercent: locationTierForm.discountPercent,
    });
    setLocationTierForm({ minLocations: 1, maxLocations: 5, label: "", discountPercent: 0 });
    setNewLocationTierDialog(null);
  };

  const totalPartners = inventory.locationGroups.reduce((sum, g) => sum + g.partners.length, 0);
  const totalDevices = inventory.locationGroups.reduce(
    (sum, g) => sum + g.partners.reduce((s, p) => s + p.deviceCount, 0), 0
  );

  // Show loading
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render if not admin
  if (!user || !isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
              </Link>
              <div>
                <h1 className="text-xl font-bold">Admin - Inventory Management</h1>
                <p className="text-sm text-slate-600">
                  Manage partners, locations, and customer groups
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={resetToDefault}>
              <RotateCcw className="mr-2 h-4 w-4" />
              Reset to Default
            </Button>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        {/* Stats */}
        <div className="mb-6 grid gap-4 sm:grid-cols-4">
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-500/10">
                <Building2 className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{inventory.locationGroups.length}</p>
                <p className="text-sm text-slate-600">Venue Types</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500/10">
                <MapPin className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalPartners}</p>
                <p className="text-sm text-slate-600">Partners</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/10">
                <Monitor className="h-5 w-5 text-purple-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{totalDevices}</p>
                <p className="text-sm text-slate-600">Total Devices</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center gap-4 p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-orange-500/10">
                <Users className="h-5 w-5 text-orange-500" />
              </div>
              <div>
                <p className="text-2xl font-bold">{inventory.customerGroups.length}</p>
                <p className="text-sm text-slate-600">Customer Groups</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="partners">
          <TabsList className="mb-4">
            <TabsTrigger value="partners">Partners & Venues</TabsTrigger>
            <TabsTrigger value="customers">Customer Groups</TabsTrigger>
          </TabsList>

          {/* Partners Tab */}
          <TabsContent value="partners">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Partners by Venue Type</CardTitle>
                  <CardDescription>
                    Manage partners grouped by venue type
                  </CardDescription>
                </div>
                <Dialog open={newGroupDialog} onOpenChange={setNewGroupDialog}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setGroupForm({ name: "", description: "" })}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Venue Type
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Venue Type Group</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label>Name</Label>
                        <Input
                          value={groupForm.name}
                          onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })}
                          placeholder="e.g., Coffee Shop"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Description</Label>
                        <Textarea
                          value={groupForm.description}
                          onChange={(e) => setGroupForm({ ...groupForm, description: e.target.value })}
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button onClick={handleAddGroup}>Add</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <Accordion type="multiple" className="w-full">
                  {inventory.locationGroups.map((group) => {
                    const groupDevices = group.partners.reduce((s, p) => s + p.deviceCount, 0);
                    return (
                      <AccordionItem key={group.id} value={group.id}>
                        <AccordionTrigger className="hover:no-underline">
                          <div className="flex items-center gap-3">
                            <span className="font-semibold">{group.name}</span>
                            <Badge variant="secondary">
                              {group.partners.length} partners, {groupDevices} devices
                            </Badge>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent>
                          <div className="space-y-4 pl-4">
                            {/* Group Actions */}
                            <div className="flex gap-2">
                              <Dialog
                                open={newPartnerDialog === group.id}
                                onOpenChange={(open) => {
                                  if (open) {
                                    resetPartnerForm();
                                    setNewPartnerDialog(group.id);
                                  } else {
                                    setNewPartnerDialog(null);
                                  }
                                }}
                              >
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <Plus className="mr-2 h-3 w-3" />
                                    Add Partner
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-lg">
                                  <DialogHeader>
                                    <DialogTitle>Add Partner to {group.name}</DialogTitle>
                                  </DialogHeader>
                                  <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
                                    <div className="grid gap-2">
                                      <Label>Partner Name *</Label>
                                      <Input
                                        value={partnerForm.name}
                                        onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                                        placeholder="e.g., Cafe ABC"
                                      />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="grid gap-2">
                                        <Label>Venue Type</Label>
                                        <Select
                                          value={partnerForm.venueType}
                                          onValueChange={(v) => setPartnerForm({ ...partnerForm, venueType: v as VenueType })}
                                        >
                                          <SelectTrigger><SelectValue /></SelectTrigger>
                                          <SelectContent>
                                            {VENUE_TYPES.map(t => (
                                              <SelectItem key={t} value={t}>{t}</SelectItem>
                                            ))}
                                          </SelectContent>
                                        </Select>
                                      </div>
                                      <div className="grid gap-2">
                                        <Label>Device Count</Label>
                                        <Input
                                          type="number"
                                          min={1}
                                          value={partnerForm.deviceCount}
                                          onChange={(e) => setPartnerForm({ ...partnerForm, deviceCount: parseInt(e.target.value) || 1 })}
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label>Address</Label>
                                      <Input
                                        value={partnerForm.address}
                                        onChange={(e) => setPartnerForm({ ...partnerForm, address: e.target.value })}
                                      />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="grid gap-2">
                                        <Label>Installation Status</Label>
                                        <Select
                                          value={partnerForm.installationStatus}
                                          onValueChange={(v) => setPartnerForm({ ...partnerForm, installationStatus: v as InstallationStatus })}
                                        >
                                          <SelectTrigger><SelectValue /></SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="Terpasang">Terpasang</SelectItem>
                                            <SelectItem value="Belum Terpasang">Belum Terpasang</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>
                                      <div className="grid gap-2">
                                        <Label>Device Ownership</Label>
                                        <Select
                                          value={partnerForm.deviceOwnership}
                                          onValueChange={(v) => setPartnerForm({ ...partnerForm, deviceOwnership: v as DeviceOwnership })}
                                        >
                                          <SelectTrigger><SelectValue /></SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="Glassbox">Glassbox</SelectItem>
                                            <SelectItem value="Venue Partner">Venue Partner</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="grid gap-2">
                                        <Label>Rate per Month (Rp)</Label>
                                        <Input
                                          type="number"
                                          value={partnerForm.perMonth}
                                          onChange={(e) => setPartnerForm({ ...partnerForm, perMonth: parseInt(e.target.value) || 0 })}
                                        />
                                      </div>
                                      <div className="grid gap-2">
                                        <Label>Daily Impressions</Label>
                                        <Input
                                          type="number"
                                          value={partnerForm.dailyImpressions}
                                          onChange={(e) => setPartnerForm({ ...partnerForm, dailyImpressions: parseInt(e.target.value) || 0 })}
                                        />
                                      </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="grid gap-2">
                                        <Label>Operating Hours/Day</Label>
                                        <Input
                                          type="number"
                                          min={1}
                                          max={24}
                                          value={partnerForm.operatingHoursPerDay}
                                          onChange={(e) => setPartnerForm({ ...partnerForm, operatingHoursPerDay: parseInt(e.target.value) || 12 })}
                                        />
                                      </div>
                                      <div className="grid gap-2">
                                        <Label>Max Ads/Rotation</Label>
                                        <Input
                                          type="number"
                                          min={1}
                                          max={20}
                                          value={partnerForm.maxAdsPerRotation}
                                          onChange={(e) => setPartnerForm({ ...partnerForm, maxAdsPerRotation: parseInt(e.target.value) || 8 })}
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label>Available Ad Durations</Label>
                                      <div className="flex gap-4">
                                        {([15, 30, 45, 60] as AdDuration[]).map((duration) => (
                                          <label key={duration} className="flex items-center gap-2 cursor-pointer">
                                            <CheckboxPrimitive
                                              checked={partnerForm.availableAdDurations.includes(duration)}
                                              onCheckedChange={(checked) => {
                                                if (checked) {
                                                  setPartnerForm({
                                                    ...partnerForm,
                                                    availableAdDurations: [...partnerForm.availableAdDurations, duration].sort((a, b) => a - b) as AdDuration[],
                                                  });
                                                } else {
                                                  setPartnerForm({
                                                    ...partnerForm,
                                                    availableAdDurations: partnerForm.availableAdDurations.filter((d) => d !== duration),
                                                  });
                                                }
                                              }}
                                            />
                                            <span className="text-sm">{duration}s</span>
                                          </label>
                                        ))}
                                      </div>
                                      <p className="text-xs text-muted-foreground">
                                        Rate card is for 30s slot. Other durations: 15s=50%, 45s=150%, 60s=200%
                                      </p>
                                    </div>
                                    <div className="border-t pt-4">
                                      <Label className="mb-2 block">Revenue Share (%)</Label>
                                      <div className="grid grid-cols-4 gap-2">
                                        <div>
                                          <Label className="text-xs">Glassbox</Label>
                                          <Input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={partnerForm.revenueGlassbox}
                                            onChange={(e) => setPartnerForm({ ...partnerForm, revenueGlassbox: parseInt(e.target.value) || 0 })}
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Venue</Label>
                                          <Input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={partnerForm.revenueVenuePartner}
                                            onChange={(e) => setPartnerForm({ ...partnerForm, revenueVenuePartner: parseInt(e.target.value) || 0 })}
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Sales</Label>
                                          <Input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={partnerForm.revenueSales}
                                            onChange={(e) => setPartnerForm({ ...partnerForm, revenueSales: parseInt(e.target.value) || 0 })}
                                          />
                                        </div>
                                        <div>
                                          <Label className="text-xs">Partner</Label>
                                          <Input
                                            type="number"
                                            min={0}
                                            max={100}
                                            value={partnerForm.revenuePartner}
                                            onChange={(e) => setPartnerForm({ ...partnerForm, revenuePartner: parseInt(e.target.value) || 0 })}
                                          />
                                        </div>
                                      </div>
                                      <p className="mt-1 text-xs text-muted-foreground">
                                        Total: {partnerForm.revenueGlassbox + partnerForm.revenueVenuePartner + partnerForm.revenueSales + partnerForm.revenuePartner}%
                                        {(partnerForm.revenueGlassbox + partnerForm.revenueVenuePartner + partnerForm.revenueSales + partnerForm.revenuePartner) !== 100 && (
                                          <span className="text-red-500"> (should be 100%)</span>
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button onClick={() => handleAddPartner(group.id)}>Add Partner</Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => {
                                  if (confirm("Delete this venue type group?")) {
                                    deleteLocationGroup(group.id);
                                  }
                                }}
                              >
                                <Trash2 className="mr-2 h-3 w-3" />
                                Delete Group
                              </Button>
                            </div>

                            {/* Partners Table */}
                            {group.partners.length > 0 && (
                              <div className="rounded-lg border">
                                <Table>
                                  <TableHeader>
                                    <TableRow>
                                      <TableHead>Partner</TableHead>
                                      <TableHead>Devices</TableHead>
                                      <TableHead>Status</TableHead>
                                      <TableHead className="text-right">Rate/Month</TableHead>
                                      <TableHead>Revenue Share</TableHead>
                                      <TableHead className="w-20"></TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {group.partners.map((partner) => (
                                      <TableRow key={partner.id}>
                                        <TableCell>
                                          <div>
                                            <p className="font-medium">{partner.name}</p>
                                            <p className="text-xs text-muted-foreground">{partner.address}</p>
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <Badge variant="outline">{partner.deviceCount}</Badge>
                                        </TableCell>
                                        <TableCell>
                                          <Badge variant={partner.installationStatus === "Terpasang" ? "default" : "secondary"}>
                                            {partner.installationStatus}
                                          </Badge>
                                        </TableCell>
                                        <TableCell className="text-right">
                                          {formatCurrency(partner.rateCard.perMonth)}
                                        </TableCell>
                                        <TableCell>
                                          <div className="text-xs">
                                            <span className="text-blue-600">GB:{partner.revenueShare.glassbox}%</span>
                                            {partner.revenueShare.venuePartner > 0 && <span className="text-green-600"> VP:{partner.revenueShare.venuePartner}%</span>}
                                            {partner.revenueShare.sales > 0 && <span className="text-purple-600"> S:{partner.revenueShare.sales}%</span>}
                                            {partner.revenueShare.partner > 0 && <span className="text-orange-600"> P:{partner.revenueShare.partner}%</span>}
                                          </div>
                                        </TableCell>
                                        <TableCell>
                                          <div className="flex gap-1">
                                            <Dialog
                                              open={editPartnerDialog?.partnerId === partner.id}
                                              onOpenChange={(open) => {
                                                if (open) {
                                                  loadPartnerForEdit(group.id, partner.id);
                                                  setEditPartnerDialog({ groupId: group.id, partnerId: partner.id });
                                                } else {
                                                  setEditPartnerDialog(null);
                                                }
                                              }}
                                            >
                                              <DialogTrigger asChild>
                                                <Button variant="ghost" size="sm">
                                                  <Pencil className="h-3 w-3" />
                                                </Button>
                                              </DialogTrigger>
                                              <DialogContent className="max-w-lg">
                                                <DialogHeader>
                                                  <DialogTitle>Edit Partner</DialogTitle>
                                                </DialogHeader>
                                                <div className="grid gap-4 py-4 max-h-[60vh] overflow-y-auto">
                                                  {/* Same form fields as add */}
                                                  <div className="grid gap-2">
                                                    <Label>Partner Name</Label>
                                                    <Input
                                                      value={partnerForm.name}
                                                      onChange={(e) => setPartnerForm({ ...partnerForm, name: e.target.value })}
                                                    />
                                                  </div>
                                                  <div className="grid grid-cols-2 gap-4">
                                                    <div className="grid gap-2">
                                                      <Label>Device Count</Label>
                                                      <Input
                                                        type="number"
                                                        min={1}
                                                        value={partnerForm.deviceCount}
                                                        onChange={(e) => setPartnerForm({ ...partnerForm, deviceCount: parseInt(e.target.value) || 1 })}
                                                      />
                                                    </div>
                                                    <div className="grid gap-2">
                                                      <Label>Rate per Month</Label>
                                                      <Input
                                                        type="number"
                                                        value={partnerForm.perMonth}
                                                        onChange={(e) => setPartnerForm({ ...partnerForm, perMonth: parseInt(e.target.value) || 0 })}
                                                      />
                                                    </div>
                                                  </div>
                                                  <div className="grid gap-2">
                                                    <Label>Address</Label>
                                                    <Input
                                                      value={partnerForm.address}
                                                      onChange={(e) => setPartnerForm({ ...partnerForm, address: e.target.value })}
                                                    />
                                                  </div>
                                                  <div className="grid grid-cols-2 gap-4">
                                                    <div className="grid gap-2">
                                                      <Label>Installation Status</Label>
                                                      <Select
                                                        value={partnerForm.installationStatus}
                                                        onValueChange={(v) => setPartnerForm({ ...partnerForm, installationStatus: v as InstallationStatus })}
                                                      >
                                                        <SelectTrigger><SelectValue /></SelectTrigger>
                                                        <SelectContent>
                                                          <SelectItem value="Terpasang">Terpasang</SelectItem>
                                                          <SelectItem value="Belum Terpasang">Belum Terpasang</SelectItem>
                                                        </SelectContent>
                                                      </Select>
                                                    </div>
                                                    <div className="grid gap-2">
                                                      <Label>Daily Impressions</Label>
                                                      <Input
                                                        type="number"
                                                        value={partnerForm.dailyImpressions}
                                                        onChange={(e) => setPartnerForm({ ...partnerForm, dailyImpressions: parseInt(e.target.value) || 0 })}
                                                      />
                                                    </div>
                                                  </div>
                                                  <div className="grid grid-cols-2 gap-4">
                                                    <div className="grid gap-2">
                                                      <Label>Hours/Day</Label>
                                                      <Input
                                                        type="number"
                                                        min={1}
                                                        max={24}
                                                        value={partnerForm.operatingHoursPerDay}
                                                        onChange={(e) => setPartnerForm({ ...partnerForm, operatingHoursPerDay: parseInt(e.target.value) || 12 })}
                                                      />
                                                    </div>
                                                    <div className="grid gap-2">
                                                      <Label>Max Ads</Label>
                                                      <Input
                                                        type="number"
                                                        min={1}
                                                        max={20}
                                                        value={partnerForm.maxAdsPerRotation}
                                                        onChange={(e) => setPartnerForm({ ...partnerForm, maxAdsPerRotation: parseInt(e.target.value) || 8 })}
                                                      />
                                                    </div>
                                                  </div>
                                                  <div className="grid gap-2">
                                                    <Label>Ad Durations</Label>
                                                    <div className="flex gap-4">
                                                      {([15, 30, 45, 60] as AdDuration[]).map((duration) => (
                                                        <label key={duration} className="flex items-center gap-2 cursor-pointer">
                                                          <CheckboxPrimitive
                                                            checked={partnerForm.availableAdDurations.includes(duration)}
                                                            onCheckedChange={(checked) => {
                                                              if (checked) {
                                                                setPartnerForm({
                                                                  ...partnerForm,
                                                                  availableAdDurations: [...partnerForm.availableAdDurations, duration].sort((a, b) => a - b) as AdDuration[],
                                                                });
                                                              } else {
                                                                setPartnerForm({
                                                                  ...partnerForm,
                                                                  availableAdDurations: partnerForm.availableAdDurations.filter((d) => d !== duration),
                                                                });
                                                              }
                                                            }}
                                                          />
                                                          <span className="text-sm">{duration}s</span>
                                                        </label>
                                                      ))}
                                                    </div>
                                                  </div>
                                                  <div className="border-t pt-4">
                                                    <Label className="mb-2 block">Revenue Share (%)</Label>
                                                    <div className="grid grid-cols-4 gap-2">
                                                      <div>
                                                        <Label className="text-xs">Glassbox</Label>
                                                        <Input
                                                          type="number"
                                                          min={0}
                                                          max={100}
                                                          value={partnerForm.revenueGlassbox}
                                                          onChange={(e) => setPartnerForm({ ...partnerForm, revenueGlassbox: parseInt(e.target.value) || 0 })}
                                                        />
                                                      </div>
                                                      <div>
                                                        <Label className="text-xs">Venue</Label>
                                                        <Input
                                                          type="number"
                                                          min={0}
                                                          max={100}
                                                          value={partnerForm.revenueVenuePartner}
                                                          onChange={(e) => setPartnerForm({ ...partnerForm, revenueVenuePartner: parseInt(e.target.value) || 0 })}
                                                        />
                                                      </div>
                                                      <div>
                                                        <Label className="text-xs">Sales</Label>
                                                        <Input
                                                          type="number"
                                                          min={0}
                                                          max={100}
                                                          value={partnerForm.revenueSales}
                                                          onChange={(e) => setPartnerForm({ ...partnerForm, revenueSales: parseInt(e.target.value) || 0 })}
                                                        />
                                                      </div>
                                                      <div>
                                                        <Label className="text-xs">Partner</Label>
                                                        <Input
                                                          type="number"
                                                          min={0}
                                                          max={100}
                                                          value={partnerForm.revenuePartner}
                                                          onChange={(e) => setPartnerForm({ ...partnerForm, revenuePartner: parseInt(e.target.value) || 0 })}
                                                        />
                                                      </div>
                                                    </div>
                                                  </div>
                                                </div>
                                                <DialogFooter>
                                                  <Button onClick={() => handleUpdatePartner(group.id, partner.id)}>
                                                    Save Changes
                                                  </Button>
                                                </DialogFooter>
                                              </DialogContent>
                                            </Dialog>
                                            <Button
                                              variant="ghost"
                                              size="sm"
                                              onClick={() => {
                                                if (confirm("Delete this partner?")) {
                                                  deletePartner(group.id, partner.id);
                                                }
                                              }}
                                            >
                                              <Trash2 className="h-3 w-3 text-destructive" />
                                            </Button>
                                          </div>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            )}

                            {group.partners.length === 0 && (
                              <p className="text-sm text-muted-foreground">
                                No partners yet. Click &quot;Add Partner&quot; to add one.
                              </p>
                            )}
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    );
                  })}
                </Accordion>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Customer Groups Tab */}
          <TabsContent value="customers">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Customer Groups</CardTitle>
                  <CardDescription>
                    Manage customer groups and their discount tiers
                  </CardDescription>
                </div>
                <Dialog open={newCustomerGroupDialog} onOpenChange={setNewCustomerGroupDialog}>
                  <DialogTrigger asChild>
                    <Button onClick={() => setCustomerGroupForm({ name: "", description: "" })}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add Customer Group
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Add Customer Group</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="grid gap-2">
                        <Label>Name *</Label>
                        <Input
                          value={customerGroupForm.name}
                          onChange={(e) => setCustomerGroupForm({ ...customerGroupForm, name: e.target.value })}
                          placeholder="e.g., Premium"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Description</Label>
                        <Textarea
                          value={customerGroupForm.description}
                          onChange={(e) => setCustomerGroupForm({ ...customerGroupForm, description: e.target.value })}
                          placeholder="Description for this customer group"
                        />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button onClick={handleAddCustomerGroup}>Add Customer Group</Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {inventory.customerGroups.map((group) => (
                    <Card key={group.id}>
                      <CardHeader className="py-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                              <Users className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <CardTitle className="text-lg">{group.name}</CardTitle>
                              <CardDescription>{group.description}</CardDescription>
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setCustomerGroupForm({ name: group.name, description: group.description || "" });
                                setEditCustomerGroupDialog(group.id);
                              }}
                            >
                              <Pencil className="mr-2 h-3 w-3" />
                              Edit
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                if (confirm("Delete this customer group?")) {
                                  deleteCustomerGroup(group.id);
                                }
                              }}
                            >
                              <Trash2 className="mr-2 h-3 w-3" />
                              Delete
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-0">
                        <div className="grid gap-6 md:grid-cols-2">
                          {/* Duration Discounts */}
                          <div>
                            <div className="mb-2 flex items-center justify-between">
                              <h4 className="font-medium">Duration Discounts</h4>
                              <Dialog
                                open={newDurationTierDialog === group.id}
                                onOpenChange={(open) => {
                                  if (open) {
                                    setDurationTierForm({ minDays: 1, maxDays: 30, label: "", discountPercent: 0 });
                                    setNewDurationTierDialog(group.id);
                                  } else {
                                    setNewDurationTierDialog(null);
                                  }
                                }}
                              >
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <Plus className="mr-1 h-3 w-3" />
                                    Add Tier
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Add Duration Discount Tier</DialogTitle>
                                  </DialogHeader>
                                  <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                      <Label>Label</Label>
                                      <Input
                                        value={durationTierForm.label}
                                        onChange={(e) => setDurationTierForm({ ...durationTierForm, label: e.target.value })}
                                        placeholder="e.g., 1 month"
                                      />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="grid gap-2">
                                        <Label>Min Days</Label>
                                        <Input
                                          type="number"
                                          min={1}
                                          value={durationTierForm.minDays}
                                          onChange={(e) => setDurationTierForm({ ...durationTierForm, minDays: parseInt(e.target.value) || 1 })}
                                        />
                                      </div>
                                      <div className="grid gap-2">
                                        <Label>Max Days</Label>
                                        <Input
                                          type="number"
                                          min={1}
                                          value={durationTierForm.maxDays}
                                          onChange={(e) => setDurationTierForm({ ...durationTierForm, maxDays: parseInt(e.target.value) || 1 })}
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label>Discount %</Label>
                                      <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={durationTierForm.discountPercent}
                                        onChange={(e) => setDurationTierForm({ ...durationTierForm, discountPercent: parseInt(e.target.value) || 0 })}
                                      />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button onClick={() => handleAddDurationTier(group.id)}>Add Tier</Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </div>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Duration</TableHead>
                                  <TableHead className="text-right">Discount</TableHead>
                                  <TableHead className="w-12"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {group.durationDiscounts.map((tier) => (
                                  <TableRow key={tier.id}>
                                    <TableCell>
                                      <div>
                                        <p className="font-medium">{tier.label}</p>
                                        <p className="text-xs text-muted-foreground">
                                          {tier.minDays} - {tier.maxDays} days
                                        </p>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right font-medium text-green-600">
                                      {tier.discountPercent}%
                                    </TableCell>
                                    <TableCell>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          if (confirm("Delete this tier?")) {
                                            deleteDurationDiscount(group.id, tier.id);
                                          }
                                        }}
                                      >
                                        <Trash2 className="h-3 w-3 text-destructive" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>

                          {/* Location Discounts */}
                          <div>
                            <div className="mb-2 flex items-center justify-between">
                              <h4 className="font-medium">Partner Count Discounts</h4>
                              <Dialog
                                open={newLocationTierDialog === group.id}
                                onOpenChange={(open) => {
                                  if (open) {
                                    setLocationTierForm({ minLocations: 1, maxLocations: 5, label: "", discountPercent: 0 });
                                    setNewLocationTierDialog(group.id);
                                  } else {
                                    setNewLocationTierDialog(null);
                                  }
                                }}
                              >
                                <DialogTrigger asChild>
                                  <Button variant="outline" size="sm">
                                    <Plus className="mr-1 h-3 w-3" />
                                    Add Tier
                                  </Button>
                                </DialogTrigger>
                                <DialogContent>
                                  <DialogHeader>
                                    <DialogTitle>Add Partner Count Discount Tier</DialogTitle>
                                  </DialogHeader>
                                  <div className="grid gap-4 py-4">
                                    <div className="grid gap-2">
                                      <Label>Label</Label>
                                      <Input
                                        value={locationTierForm.label}
                                        onChange={(e) => setLocationTierForm({ ...locationTierForm, label: e.target.value })}
                                        placeholder="e.g., 3-5 partners"
                                      />
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div className="grid gap-2">
                                        <Label>Min Partners</Label>
                                        <Input
                                          type="number"
                                          min={1}
                                          value={locationTierForm.minLocations}
                                          onChange={(e) => setLocationTierForm({ ...locationTierForm, minLocations: parseInt(e.target.value) || 1 })}
                                        />
                                      </div>
                                      <div className="grid gap-2">
                                        <Label>Max Partners (0 = unlimited)</Label>
                                        <Input
                                          type="number"
                                          min={0}
                                          value={locationTierForm.maxLocations}
                                          onChange={(e) => setLocationTierForm({ ...locationTierForm, maxLocations: parseInt(e.target.value) || 0 })}
                                        />
                                      </div>
                                    </div>
                                    <div className="grid gap-2">
                                      <Label>Discount %</Label>
                                      <Input
                                        type="number"
                                        min={0}
                                        max={100}
                                        value={locationTierForm.discountPercent}
                                        onChange={(e) => setLocationTierForm({ ...locationTierForm, discountPercent: parseInt(e.target.value) || 0 })}
                                      />
                                    </div>
                                  </div>
                                  <DialogFooter>
                                    <Button onClick={() => handleAddLocationTier(group.id)}>Add Tier</Button>
                                  </DialogFooter>
                                </DialogContent>
                              </Dialog>
                            </div>
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Partners</TableHead>
                                  <TableHead className="text-right">Discount</TableHead>
                                  <TableHead className="w-12"></TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {group.locationDiscounts.map((tier) => (
                                  <TableRow key={tier.id}>
                                    <TableCell>
                                      <div>
                                        <p className="font-medium">{tier.label}</p>
                                        <p className="text-xs text-muted-foreground">
                                          {tier.minLocations} - {tier.maxLocations ?? "unlimited"}
                                        </p>
                                      </div>
                                    </TableCell>
                                    <TableCell className="text-right font-medium text-green-600">
                                      {tier.discountPercent}%
                                    </TableCell>
                                    <TableCell>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => {
                                          if (confirm("Delete this tier?")) {
                                            deleteLocationDiscount(group.id, tier.id);
                                          }
                                        }}
                                      >
                                        <Trash2 className="h-3 w-3 text-destructive" />
                                      </Button>
                                    </TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}

                  {inventory.customerGroups.length === 0 && (
                    <p className="py-8 text-center text-muted-foreground">
                      No customer groups yet. Click &quot;Add Customer Group&quot; to create one.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
