"use client";

import { useMemo } from "react";
import { useQuotationStore } from "@/store/quotation-store";
import { useInventoryStore } from "@/store/inventory-store";
import { useAuth } from "@/contexts/auth-context";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  calculateDays,
  calculateBasePrice,
  calculateImpressions,
  calculateCPM,
  calculateRevenueBreakdown,
  aggregateRevenueBreakdowns,
  getDurationDiscount,
  getLocationDiscount,
  createPartnerSelectionId,
  findPartnerBySelectionId,
  calculateLoopsPerDay,
  formatCurrency,
  formatNumber,
} from "@/lib/calculations";
import type { RevenueBreakdown, RevenueShare, AdDuration } from "@/types";
import { Calculator, User, FileText, TrendingUp, PieChart } from "lucide-react";

interface LineItem {
  groupName: string;
  partnerName: string;
  venueType: string;
  selectedDeviceCount: number;
  totalDeviceCount: number;
  basePrice: number;
  discountPercent: number;
  discountAmount: number;
  finalPrice: number;
  impressions: number;
  loopsPerDay: number;
  totalLoops: number;
  adDurationSeconds: AdDuration;
  revenueShare: RevenueShare;
}

export function PricingEngine() {
  const { isAdmin } = useAuth();
  const { inventory } = useInventoryStore();
  const {
    partnerSelections,
    customerGroupId,
    campaign,
    manualDiscountPercent,
    setManualDiscount,
    clientName,
    clientCompany,
    clientEmail,
    clientPhone,
    notes,
    setClientInfo,
  } = useQuotationStore();

  const days = calculateDays(campaign.startDate, campaign.endDate);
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

  const autoDiscountPercent = durationDiscount.percent + locationDiscount.percent;

  // Calculate line items and revenue breakdown
  const { lineItems, subtotal, totalImpressions, revenueBreakdowns } = useMemo(() => {
    const items: LineItem[] = [];
    const breakdowns: RevenueBreakdown[] = [];
    let sub = 0;
    let impressions = 0;

    partnerSelections.forEach((selection) => {
      const selectionId = createPartnerSelectionId(selection.groupId, selection.partnerId);
      const found = findPartnerBySelectionId(inventory, selectionId);
      if (!found) return;

      const { group, partner } = found;
      const selectedDeviceCount = selection.selectedDeviceCount;
      const adDuration = selection.selectedAdDuration;
      const { price } = calculateBasePrice(partner, days, selectedDeviceCount, adDuration);
      const partnerImpressions = calculateImpressions(
        partner,
        days,
        selectedDeviceCount
      );

      const discountAmount = price * (autoDiscountPercent / 100);
      const finalPrice = price - discountAmount;

      // Calculate loops per day (how many times ad plays per device)
      const loopsPerDay = calculateLoopsPerDay(
        partner.operatingHoursPerDay,
        adDuration,
        partner.maxAdsPerRotation
      );

      // Calculate total loops for entire campaign
      const totalLoops = loopsPerDay * days * selectedDeviceCount;

      // Calculate revenue breakdown for this partner
      const breakdown = calculateRevenueBreakdown(finalPrice, partner.revenueShare);
      breakdowns.push(breakdown);

      items.push({
        groupName: group.name,
        partnerName: partner.name,
        venueType: partner.venueType,
        selectedDeviceCount,
        totalDeviceCount: partner.deviceCount,
        basePrice: price,
        discountPercent: autoDiscountPercent,
        discountAmount,
        finalPrice,
        impressions: partnerImpressions,
        loopsPerDay,
        totalLoops,
        adDurationSeconds: adDuration,
        revenueShare: partner.revenueShare,
      });

      sub += price;
      impressions += partnerImpressions;
    });

    return {
      lineItems: items,
      subtotal: sub,
      totalImpressions: impressions,
      revenueBreakdowns: breakdowns,
    };
  }, [partnerSelections, inventory, days, autoDiscountPercent]);

  // Calculate totals
  const autoDiscountAmount = subtotal * (autoDiscountPercent / 100);
  const afterAutoDiscount = subtotal - autoDiscountAmount;
  const manualDiscountAmount = afterAutoDiscount * (manualDiscountPercent / 100);
  const totalDiscountAmount = autoDiscountAmount + manualDiscountAmount;
  const grandTotal = subtotal - totalDiscountAmount;
  const cpm = calculateCPM(grandTotal, totalImpressions);

  // Aggregate revenue breakdown
  const totalRevenueBreakdown = aggregateRevenueBreakdowns(revenueBreakdowns);

  // Get total devices
  const totalDevices = lineItems.reduce((sum, item) => sum + item.selectedDeviceCount, 0);

  return (
    <div className="space-y-6">
      <div className="rounded-lg border bg-slate-50 p-4">
        <p className="text-sm text-slate-600">
          Review the pricing breakdown and enter client information. You can apply
          an additional manual discount if needed.
        </p>
      </div>

      {/* Client Information */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <User className="h-4 w-4" />
            Client Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="client-name">Client Name *</Label>
              <Input
                id="client-name"
                value={clientName}
                onChange={(e) => setClientInfo({ clientName: e.target.value })}
                placeholder="Contact person name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="client-company">Company</Label>
              <Input
                id="client-company"
                value={clientCompany}
                onChange={(e) => setClientInfo({ clientCompany: e.target.value })}
                placeholder="Company name"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="client-email">Email</Label>
              <Input
                id="client-email"
                type="email"
                value={clientEmail}
                onChange={(e) => setClientInfo({ clientEmail: e.target.value })}
                placeholder="client@company.com"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="client-phone">Phone</Label>
              <Input
                id="client-phone"
                value={clientPhone}
                onChange={(e) => setClientInfo({ clientPhone: e.target.value })}
                placeholder="+62..."
              />
            </div>
          </div>
          <div className="mt-4 grid gap-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setClientInfo({ notes: e.target.value })}
              placeholder="Additional notes for this quotation..."
              rows={3}
            />
          </div>
        </CardContent>
      </Card>

      {/* Line Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <FileText className="h-4 w-4" />
            Pricing Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Partner</TableHead>
                  <TableHead>Devices</TableHead>
                  <TableHead className="text-center">Plays/Day</TableHead>
                  <TableHead className="text-center">Total Plays</TableHead>
                  <TableHead className="text-right">Base Price</TableHead>
                  <TableHead className="text-right">Discount</TableHead>
                  <TableHead className="text-right">Final Price</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{item.partnerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.groupName} - {item.venueType} ({item.adDurationSeconds}s)
                        </p>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {item.selectedDeviceCount}
                        {item.selectedDeviceCount !== item.totalDeviceCount && (
                          <span className="text-muted-foreground">/{item.totalDeviceCount}</span>
                        )}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">{formatNumber(item.loopsPerDay)}</Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant="secondary">{formatNumber(item.totalLoops)}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      {formatCurrency(item.basePrice)}
                    </TableCell>
                    <TableCell className="text-right text-green-600">
                      -{item.discountPercent}%
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(item.finalPrice)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Manual Discount */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Calculator className="h-4 w-4" />
            Additional Discount
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2 sm:items-end">
            <div className="grid gap-2">
              <Label htmlFor="manual-discount">Manual Discount (%)</Label>
              <Input
                id="manual-discount"
                type="number"
                min={0}
                max={100}
                value={manualDiscountPercent}
                onChange={(e) =>
                  setManualDiscount(
                    Math.max(0, Math.min(100, parseFloat(e.target.value) || 0))
                  )
                }
              />
              <p className="text-xs text-muted-foreground">
                Applied after automatic discounts
              </p>
            </div>
            {manualDiscountPercent > 0 && (
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-sm text-amber-800">
                  Manual discount: -{formatCurrency(manualDiscountAmount)}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Summary */}
      <Card className="border-2 border-primary">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <TrendingUp className="h-4 w-4" />
            Quotation Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex justify-between text-sm">
              <span>Subtotal ({partnerSelections.length} partners, {totalDevices} devices × {days} days)</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm text-green-600">
              <span>
                Duration Discount ({durationDiscount.label}: {durationDiscount.percent}%)
              </span>
              <span>-{formatCurrency(subtotal * (durationDiscount.percent / 100))}</span>
            </div>
            <div className="flex justify-between text-sm text-green-600">
              <span>
                Partner Discount ({locationDiscount.label}: {locationDiscount.percent}%)
              </span>
              <span>-{formatCurrency(subtotal * (locationDiscount.percent / 100))}</span>
            </div>
            {manualDiscountPercent > 0 && (
              <div className="flex justify-between text-sm text-amber-600">
                <span>Manual Discount ({manualDiscountPercent}%)</span>
                <span>-{formatCurrency(manualDiscountAmount)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-sm">
              <span>Total Discount</span>
              <span className="text-green-600">-{formatCurrency(totalDiscountAmount)}</span>
            </div>
            <Separator />
            <div className="flex justify-between text-lg font-bold">
              <span>Grand Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
          </div>

          {/* Metrics */}
          <div className="mt-6 grid gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">
                {formatNumber(lineItems.reduce((sum, item) => sum + item.totalLoops, 0))}
              </p>
              <p className="text-xs text-muted-foreground">Total Ad Plays</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">
                {formatNumber(totalImpressions)}
              </p>
              <p className="text-xs text-muted-foreground">Est. Impressions</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">
                {formatCurrency(cpm)}
              </p>
              <p className="text-xs text-muted-foreground">CPM</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-primary">
                {((totalDiscountAmount / subtotal) * 100 || 0).toFixed(1)}%
              </p>
              <p className="text-xs text-muted-foreground">Total Savings</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Revenue Breakdown - INTERNAL ONLY */}
      <Card className="border-amber-200 bg-amber-50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <PieChart className="h-4 w-4" />
            Revenue Breakdown (Internal Only)
            <Badge variant="outline" className="ml-2 text-amber-700 border-amber-400">
              Not shown in PDF
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-amber-800">
            Estimated revenue distribution based on selected partners revenue share agreements.
          </p>
          <div className={`grid gap-4 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
            <div className="rounded-lg bg-white p-4">
              <p className="text-sm text-muted-foreground">Glassbox</p>
              <p className="text-2xl font-bold text-blue-600">
                {formatCurrency(totalRevenueBreakdown.glassbox)}
              </p>
              <p className="text-xs text-muted-foreground">
                {grandTotal > 0 ? ((totalRevenueBreakdown.glassbox / grandTotal) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            <div className="rounded-lg bg-white p-4">
              <p className="text-sm text-muted-foreground">Venue Partner</p>
              <p className="text-2xl font-bold text-green-600">
                {formatCurrency(totalRevenueBreakdown.venuePartner)}
              </p>
              <p className="text-xs text-muted-foreground">
                {grandTotal > 0 ? ((totalRevenueBreakdown.venuePartner / grandTotal) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
            {isAdmin && (
              <div className="rounded-lg bg-white p-4">
                <p className="text-sm text-muted-foreground">Sales</p>
                <p className="text-2xl font-bold text-purple-600">
                  {formatCurrency(totalRevenueBreakdown.sales)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {grandTotal > 0 ? ((totalRevenueBreakdown.sales / grandTotal) * 100).toFixed(1) : 0}% of total
                </p>
              </div>
            )}
            <div className="rounded-lg bg-white p-4">
              <p className="text-sm text-muted-foreground">Partner</p>
              <p className="text-2xl font-bold text-orange-600">
                {formatCurrency(totalRevenueBreakdown.partner)}
              </p>
              <p className="text-xs text-muted-foreground">
                {grandTotal > 0 ? ((totalRevenueBreakdown.partner / grandTotal) * 100).toFixed(1) : 0}% of total
              </p>
            </div>
          </div>

          {/* Per-partner breakdown table */}
          {lineItems.length > 0 && (
            <div className="mt-4 rounded-lg border bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Partner</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">Glassbox</TableHead>
                    <TableHead className="text-right">Venue</TableHead>
                    {isAdmin && <TableHead className="text-right">Sales</TableHead>}
                    <TableHead className="text-right">Partner</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {lineItems.map((item, index) => {
                    const breakdown = calculateRevenueBreakdown(item.finalPrice, item.revenueShare);
                    return (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.partnerName}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.finalPrice)}</TableCell>
                        <TableCell className="text-right text-blue-600">
                          {formatCurrency(breakdown.glassbox)}
                          <span className="ml-1 text-xs text-muted-foreground">
                            ({item.revenueShare.glassbox}%)
                          </span>
                        </TableCell>
                        <TableCell className="text-right text-green-600">
                          {formatCurrency(breakdown.venuePartner)}
                          <span className="ml-1 text-xs text-muted-foreground">
                            ({item.revenueShare.venuePartner}%)
                          </span>
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right text-purple-600">
                            {formatCurrency(breakdown.sales)}
                            <span className="ml-1 text-xs text-muted-foreground">
                              ({item.revenueShare.sales}%)
                            </span>
                          </TableCell>
                        )}
                        <TableCell className="text-right text-orange-600">
                          {formatCurrency(breakdown.partner)}
                          <span className="ml-1 text-xs text-muted-foreground">
                            ({item.revenueShare.partner}%)
                          </span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
