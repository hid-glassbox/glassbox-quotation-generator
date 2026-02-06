"use client";

import { useQuotationStore } from "@/store/quotation-store";
import { useInventoryStore } from "@/store/inventory-store";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { calculateDays, getDurationDiscount, getLocationDiscount } from "@/lib/calculations";
import { Calendar, Users, Percent } from "lucide-react";

export function CampaignConfig() {
  const { inventory } = useInventoryStore();
  const {
    campaign,
    setCampaign,
    customerGroupId,
    setCustomerGroupId,
    partnerSelections,
  } = useQuotationStore();

  const days = calculateDays(campaign.startDate, campaign.endDate);
  const weeks = Math.ceil(days / 7);
  const months = Math.ceil(days / 30);

  const customerGroup = inventory.customerGroups.find(
    (g) => g.id === customerGroupId
  );

  const partnerCount = partnerSelections.length;

  const durationDiscount = customerGroup
    ? getDurationDiscount(customerGroup, days)
    : { percent: 0, label: "N/A" };
  const locationDiscount = customerGroup
    ? getLocationDiscount(customerGroup, partnerCount)
    : { percent: 0, label: "N/A" };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-slate-50 p-4">
        <p className="text-sm text-slate-600">
          Configure the campaign duration and customer group.
          Discounts are automatically calculated based on your selections.
          Each booking reserves 1 ad slot per location.
        </p>
      </div>

      {/* Customer Group */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            Customer Group
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="customer-group">Select Customer Type</Label>
              <Select
                value={customerGroupId}
                onValueChange={setCustomerGroupId}
              >
                <SelectTrigger id="customer-group">
                  <SelectValue placeholder="Select customer group" />
                </SelectTrigger>
                <SelectContent>
                  {inventory.customerGroups.map((group) => (
                    <SelectItem key={group.id} value={group.id}>
                      {group.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {customerGroup && (
                <p className="text-sm text-muted-foreground">
                  {customerGroup.description}
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Campaign Duration */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calendar className="h-4 w-4" />
            Campaign Duration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="start-date">Start Date</Label>
              <Input
                id="start-date"
                type="date"
                value={campaign.startDate}
                onChange={(e) => setCampaign({ startDate: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="end-date">End Date</Label>
              <Input
                id="end-date"
                type="date"
                value={campaign.endDate}
                min={campaign.startDate}
                onChange={(e) => setCampaign({ endDate: e.target.value })}
              />
            </div>
          </div>

          {/* Duration Summary */}
          <div className="mt-4 rounded-lg bg-slate-100 p-3">
            <div className="flex flex-wrap gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">Days:</span>{" "}
                <span className="font-medium">{days}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Weeks:</span>{" "}
                <span className="font-medium">{weeks}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Months:</span>{" "}
                <span className="font-medium">{months}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Discount Preview */}
      <Card className="border-primary/20 bg-primary/5">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Percent className="h-4 w-4" />
            Automatic Discounts
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg bg-white p-3">
              <p className="text-sm text-muted-foreground">Duration Discount</p>
              <p className="text-2xl font-bold text-green-600">
                {durationDiscount.percent}%
              </p>
              <p className="text-xs text-muted-foreground">
                {durationDiscount.label}
              </p>
            </div>
            <div className="rounded-lg bg-white p-3">
              <p className="text-sm text-muted-foreground">Partner Discount</p>
              <p className="text-2xl font-bold text-green-600">
                {locationDiscount.percent}%
              </p>
              <p className="text-xs text-muted-foreground">
                {locationDiscount.label} ({partnerCount} partner{partnerCount !== 1 ? "s" : ""})
              </p>
            </div>
          </div>
          <div className="mt-3 rounded bg-white p-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">Combined Automatic Discount</span>
              <span className="text-xl font-bold text-green-600">
                {durationDiscount.percent + locationDiscount.percent}%
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
