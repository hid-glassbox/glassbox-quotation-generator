"use client";

import { useState } from "react";
import { useInventoryStore } from "@/store/inventory-store";
import { useQuotationStore } from "@/store/quotation-store";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatCurrency, calculateLoopsPerDay, calculateRotationDuration } from "@/lib/calculations";
import { Monitor, MapPin, Search, Building2, Clock, Timer } from "lucide-react";
import type { PartnerSelection, AdDuration } from "@/types";

export function LocationSelector() {
  const { inventory } = useInventoryStore();
  const {
    partnerSelections,
    togglePartnerSelection,
    updatePartnerDeviceCount,
    updatePartnerAdDuration,
    setPartnerSelections,
  } = useQuotationStore();
  const [searchTerm, setSearchTerm] = useState("");

  const findSelection = (groupId: string, partnerId: string): PartnerSelection | undefined => {
    return partnerSelections.find(
      (s) => s.groupId === groupId && s.partnerId === partnerId
    );
  };

  const isSelected = (groupId: string, partnerId: string) => {
    return !!findSelection(groupId, partnerId);
  };

  const handleGroupToggle = (groupId: string, checked: boolean) => {
    const group = inventory.locationGroups.find((g) => g.id === groupId);
    if (!group) return;

    if (checked) {
      // Add all partners in group with their full device counts and default ad duration
      const newSelections: PartnerSelection[] = group.partners.map((partner) => ({
        groupId,
        partnerId: partner.id,
        selectedDeviceCount: partner.deviceCount,
        selectedAdDuration: partner.availableAdDurations[0] as AdDuration, // Default to first available
      }));

      // Merge with existing selections (avoid duplicates)
      const existingNotInGroup = partnerSelections.filter(
        (s) => s.groupId !== groupId
      );
      setPartnerSelections([...existingNotInGroup, ...newSelections]);
    } else {
      // Remove all partners from this group
      setPartnerSelections(
        partnerSelections.filter((s) => s.groupId !== groupId)
      );
    }
  };

  const isGroupSelected = (groupId: string) => {
    const group = inventory.locationGroups.find((g) => g.id === groupId);
    if (!group || group.partners.length === 0) return false;

    return group.partners.every((partner) =>
      isSelected(groupId, partner.id)
    );
  };

  const isGroupPartiallySelected = (groupId: string) => {
    const group = inventory.locationGroups.find((g) => g.id === groupId);
    if (!group) return false;

    const selected = group.partners.filter((partner) =>
      isSelected(groupId, partner.id)
    ).length;

    return selected > 0 && selected < group.partners.length;
  };

  const getGroupDeviceCount = (groupId: string) => {
    const group = inventory.locationGroups.find((g) => g.id === groupId);
    if (!group) return 0;
    return group.partners.reduce((sum, p) => sum + p.deviceCount, 0);
  };

  const getSelectedDeviceCount = () => {
    return partnerSelections.reduce((sum, s) => sum + s.selectedDeviceCount, 0);
  };

  const handleDeviceCountChange = (
    groupId: string,
    partnerId: string,
    maxDevices: number,
    value: string
  ) => {
    const numValue = parseInt(value) || 0;
    const clampedValue = Math.max(1, Math.min(maxDevices, numValue));
    updatePartnerDeviceCount(groupId, partnerId, clampedValue);
  };

  // Filter partners by search term
  const filteredGroups = inventory.locationGroups.map((group) => ({
    ...group,
    partners: group.partners.filter(
      (partner) =>
        searchTerm === "" ||
        partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        partner.address.toLowerCase().includes(searchTerm.toLowerCase())
    ),
  })).filter((group) => group.partners.length > 0);

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-slate-50 p-4">
        <p className="text-sm text-slate-600">
          Select partners/venues for your advertising campaign. You can choose how many devices to book at each location.
        </p>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search by partner name or location..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="pl-10"
        />
      </div>

      <Accordion type="multiple" defaultValue={inventory.locationGroups.slice(0, 3).map((g) => g.id)}>
        {filteredGroups.map((group) => (
          <AccordionItem key={group.id} value={group.id} className="mb-2 rounded-lg border">
            <AccordionTrigger className="px-4 hover:no-underline">
              <div className="flex items-center gap-3">
                <Checkbox
                  checked={isGroupSelected(group.id)}
                  data-state={isGroupPartiallySelected(group.id) ? "indeterminate" : undefined}
                  onCheckedChange={(checked) =>
                    handleGroupToggle(group.id, checked as boolean)
                  }
                  onClick={(e) => e.stopPropagation()}
                  className={isGroupPartiallySelected(group.id) ? "data-[state=indeterminate]:bg-primary/50" : ""}
                />
                <div className="flex h-8 w-8 items-center justify-center rounded bg-primary/10">
                  <Building2 className="h-4 w-4 text-primary" />
                </div>
                <div className="text-left">
                  <p className="font-semibold">{group.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {group.partners.length} partners, {getGroupDeviceCount(group.id)} devices
                  </p>
                </div>
              </div>
            </AccordionTrigger>
            <AccordionContent className="px-4 pb-4">
              <div className="space-y-2 pl-11">
                {group.partners.map((partner) => {
                  const selection = findSelection(group.id, partner.id);
                  const selected = !!selection;
                  const selectedDuration = selection?.selectedAdDuration ?? partner.availableAdDurations[0] as AdDuration;
                  const loopsPerDay = calculateLoopsPerDay(
                    partner.operatingHoursPerDay,
                    selectedDuration,
                    partner.maxAdsPerRotation
                  );
                  const rotationDuration = calculateRotationDuration(
                    selectedDuration,
                    partner.maxAdsPerRotation
                  );
                  const availableSlots = partner.maxAdsPerRotation - partner.bookedSlots;
                  const isFullyBooked = availableSlots <= 0;

                  return (
                    <div
                      key={partner.id}
                      className={`rounded-lg border p-3 transition-colors ${
                        selected ? "border-primary bg-primary/5" : ""
                      } ${isFullyBooked ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={selected}
                            onCheckedChange={() =>
                              togglePartnerSelection(
                                group.id,
                                partner.id,
                                partner.deviceCount,
                                partner.availableAdDurations[0] as AdDuration
                              )
                            }
                            className="mt-1"
                            disabled={isFullyBooked && !selected}
                          />
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium">{partner.name}</p>
                              {isFullyBooked && (
                                <Badge variant="destructive" className="text-xs">
                                  Fully Booked
                                </Badge>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <MapPin className="h-3 w-3" />
                              {partner.address}
                            </div>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <Badge variant="outline" className="text-xs">
                                {partner.deviceCount} device{partner.deviceCount > 1 ? "s" : ""}
                              </Badge>
                              <Badge
                                variant={availableSlots > 0 ? "outline" : "destructive"}
                                className="text-xs"
                              >
                                {availableSlots} of {partner.maxAdsPerRotation} slots available
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                <Timer className="mr-1 h-3 w-3" />
                                {partner.availableAdDurations.join("s, ")}s
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                <Clock className="mr-1 h-3 w-3" />
                                {loopsPerDay} loops/day
                              </Badge>
                              <Badge
                                variant={partner.installationStatus === "Terpasang" ? "default" : "secondary"}
                                className="text-xs"
                              >
                                {partner.installationStatus}
                              </Badge>
                            </div>
                            <p className="mt-1 text-xs text-muted-foreground">
                              Rotation: {(rotationDuration / 60).toFixed(1)} min cycle • {loopsPerDay} rotations/day • {partner.operatingHoursPerDay}h/day
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">
                            {formatCurrency(partner.rateCard.perMonth)}
                          </p>
                          <p className="text-xs text-muted-foreground">/device/month (30s)</p>
                        </div>
                      </div>

                      {/* Selection options - only shown when selected */}
                      {selected && (
                        <div className="mt-3 space-y-2 rounded bg-slate-50 p-3">
                          {/* Device count selector */}
                          <div className="flex items-center gap-3">
                            <Monitor className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">Devices:</span>
                            <Input
                              type="number"
                              min={1}
                              max={partner.deviceCount}
                              value={selection.selectedDeviceCount}
                              onChange={(e) =>
                                handleDeviceCountChange(
                                  group.id,
                                  partner.id,
                                  partner.deviceCount,
                                  e.target.value
                                )
                              }
                              className="h-8 w-20"
                            />
                            <span className="text-sm text-muted-foreground">
                              of {partner.deviceCount}
                            </span>
                          </div>
                          {/* Ad duration selector */}
                          <div className="flex items-center gap-3">
                            <Timer className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">Ad Duration:</span>
                            <Select
                              value={String(selection.selectedAdDuration)}
                              onValueChange={(value) =>
                                updatePartnerAdDuration(
                                  group.id,
                                  partner.id,
                                  parseInt(value) as AdDuration
                                )
                              }
                            >
                              <SelectTrigger className="h-8 w-24">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {partner.availableAdDurations.map((duration) => (
                                  <SelectItem key={duration} value={String(duration)}>
                                    {duration}s
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <span className="text-sm text-muted-foreground">
                              = {selection.selectedAdDuration === 15 ? "50%" : selection.selectedAdDuration === 30 ? "100%" : selection.selectedAdDuration === 45 ? "150%" : "200%"} rate
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>

      {filteredGroups.length === 0 && (
        <p className="py-8 text-center text-muted-foreground">
          No partners found matching your search.
        </p>
      )}

      {/* Selection Summary */}
      <div className="rounded-lg border bg-primary/5 p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">Selected Partners</p>
            <p className="text-sm text-muted-foreground">
              {partnerSelections.length} partner(s), {getSelectedDeviceCount()} device(s)
            </p>
          </div>
          {partnerSelections.length > 0 && (
            <button
              onClick={() => setPartnerSelections([])}
              className="text-sm text-primary hover:underline"
            >
              Clear All
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
