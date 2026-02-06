"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useQuotationStore } from "@/store/quotation-store";
import { useInventoryStore } from "@/store/inventory-store";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency, formatNumber, calculateRevenueBreakdown } from "@/lib/calculations";
import {
  ArrowLeft,
  Printer,
  Copy,
  Check,
  PieChart,
} from "lucide-react";
import Image from "next/image";
import type { Quotation, VenueType } from "@/types";

// Get venue type color classes
function getVenueTypeColors(venueType: VenueType): string {
  const colors: Record<string, string> = {
    "Bus Shelter": "bg-blue-100 text-blue-800 border-blue-200",
    "Hotel": "bg-purple-100 text-purple-800 border-purple-200",
    "Coffee Shop": "bg-amber-100 text-amber-800 border-amber-200",
    "Restaurant": "bg-orange-100 text-orange-800 border-orange-200",
    "Bar": "bg-red-100 text-red-800 border-red-200",
    "Billiard": "bg-green-100 text-green-800 border-green-200",
    "University": "bg-indigo-100 text-indigo-800 border-indigo-200",
    "Fitness Center": "bg-teal-100 text-teal-800 border-teal-200",
    "Barbershop": "bg-slate-100 text-slate-800 border-slate-200",
  };
  return colors[venueType] || "bg-slate-100 text-slate-700 border-slate-200";
}

export default function QuotationViewPage() {
  const params = useParams();
  const router = useRouter();
  const { user, isLoading, isAdmin } = useAuth();
  const { quotations, updateQuotation } = useQuotationStore();
  const { inventory } = useInventoryStore();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [copied, setCopied] = useState(false);

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    const found = quotations.find((q) => q.id === params.id);
    if (found) {
      // Check if sales user is trying to view someone else's quotation
      if (!isLoading && user && !isAdmin && found.createdBy !== user.id) {
        router.push("/quotation/list");
        return;
      }
      setQuotation(found);
    }
  }, [params.id, quotations, user, isAdmin, isLoading, router]);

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

  if (!user) {
    return null;
  }

  if (!quotation) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold">Quotation Not Found</h2>
          <p className="mb-4 text-muted-foreground">
            The quotation you&apos;re looking for doesn&apos;t exist.
          </p>
          <Link href="/quotation/list">
            <Button>View All Quotations</Button>
          </Link>
        </div>
      </div>
    );
  }

  const handlePrint = () => {
    window.print();
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStatusChange = (status: string) => {
    updateQuotation(quotation.id, {
      status: status as Quotation["status"],
    });
    setQuotation({ ...quotation, status: status as Quotation["status"] });
  };

  const customerGroup = inventory.customerGroups.find(
    (g) => g.id === quotation.customerGroupId
  );

  const campaignDays =
    Math.ceil(
      (new Date(quotation.campaign.endDate).getTime() -
        new Date(quotation.campaign.startDate).getTime()) /
        (1000 * 60 * 60 * 24)
    ) + 1;

  const totalDevices = quotation.selectedPartners.reduce(
    (sum, p) => sum + p.selectedDeviceCount,
    0
  );

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Actions Bar - Hidden on Print */}
      <div className="no-print border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Link href="/quotation/list">
                <Button variant="ghost" size="sm">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
              </Link>
              <div>
                <h1 className="text-lg font-bold">{quotation.quotationNumber}</h1>
                <p className="text-sm text-muted-foreground">
                  Created {new Date(quotation.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={quotation.status}
                onValueChange={handleStatusChange}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="sm" onClick={handleCopyLink}>
                {copied ? (
                  <Check className="mr-2 h-4 w-4" />
                ) : (
                  <Copy className="mr-2 h-4 w-4" />
                )}
                {copied ? "Copied!" : "Copy Link"}
              </Button>
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="mr-2 h-4 w-4" />
                Print / PDF
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Internal Revenue Breakdown - Hidden on Print */}
      <div className="no-print container mx-auto px-4 py-4">
        <Card className="border-amber-200 bg-amber-50">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <PieChart className="h-4 w-4" />
              Revenue Breakdown (Internal Only - Not Printed)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`grid gap-4 sm:grid-cols-2 ${isAdmin ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
              <div className="rounded-lg bg-white p-4">
                <p className="text-sm text-muted-foreground">Glassbox</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(quotation.summary.revenueBreakdown.glassbox)}
                </p>
              </div>
              <div className="rounded-lg bg-white p-4">
                <p className="text-sm text-muted-foreground">Venue Partner</p>
                <p className="text-2xl font-bold text-green-600">
                  {formatCurrency(quotation.summary.revenueBreakdown.venuePartner)}
                </p>
              </div>
              {isAdmin && (
                <div className="rounded-lg bg-white p-4">
                  <p className="text-sm text-muted-foreground">Sales</p>
                  <p className="text-2xl font-bold text-purple-600">
                    {formatCurrency(quotation.summary.revenueBreakdown.sales)}
                  </p>
                </div>
              )}
              <div className="rounded-lg bg-white p-4">
                <p className="text-sm text-muted-foreground">Partner</p>
                <p className="text-2xl font-bold text-orange-600">
                  {formatCurrency(quotation.summary.revenueBreakdown.partner)}
                </p>
              </div>
            </div>

            {/* Per-partner breakdown */}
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
                  {quotation.lineItems.map((item, index) => {
                    const breakdown = calculateRevenueBreakdown(item.finalPrice, item.revenueShare);
                    return (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{item.partnerName}</TableCell>
                        <TableCell className="text-right">{formatCurrency(item.finalPrice)}</TableCell>
                        <TableCell className="text-right text-blue-600">
                          {formatCurrency(breakdown.glassbox)}
                        </TableCell>
                        <TableCell className="text-right text-green-600">
                          {formatCurrency(breakdown.venuePartner)}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-right text-purple-600">
                            {formatCurrency(breakdown.sales)}
                          </TableCell>
                        )}
                        <TableCell className="text-right text-orange-600">
                          {formatCurrency(breakdown.partner)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quotation Document - Printable */}
      <div className="container mx-auto px-4 py-6 print:py-0">
        <div className="quotation-page mx-auto max-w-4xl rounded-lg bg-white p-8 shadow-lg print:shadow-none print:max-w-full">
          {/* Header */}
          <div className="mb-8 flex items-start justify-between">
            <div>
              <Image
                src="/logo.svg"
                alt="Glassbox"
                width={180}
                height={60}
                className="mb-2"
                priority
              />
              <p className="text-sm text-muted-foreground">
                Digital Out-of-Home Advertising
              </p>
            </div>
            <div className="text-right">
              <h2 className="text-2xl font-bold text-primary">QUOTATION</h2>
              <p className="font-mono text-lg">{quotation.quotationNumber}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Date: {new Date(quotation.createdAt).toLocaleDateString("id-ID")}
              </p>
            </div>
          </div>

          <Separator className="mb-6" />

          {/* Client Info */}
          <div className="mb-8 grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">
                Bill To
              </h3>
              <p className="text-lg font-semibold">{quotation.clientName}</p>
              {quotation.clientCompany && (
                <p className="text-muted-foreground">{quotation.clientCompany}</p>
              )}
              {quotation.clientEmail && (
                <p className="text-sm">{quotation.clientEmail}</p>
              )}
              {quotation.clientPhone && (
                <p className="text-sm">{quotation.clientPhone}</p>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">
                Campaign Details
              </h3>
              <div className="space-y-1 text-sm">
                <p>
                  <span className="text-muted-foreground">Period:</span>{" "}
                  {new Date(quotation.campaign.startDate).toLocaleDateString("id-ID")} -{" "}
                  {new Date(quotation.campaign.endDate).toLocaleDateString("id-ID")}
                </p>
                <p>
                  <span className="text-muted-foreground">Duration:</span>{" "}
                  {campaignDays} days
                </p>
                <p>
                  <span className="text-muted-foreground">Customer Type:</span>{" "}
                  {customerGroup?.name || "Standard"}
                </p>
              </div>
            </div>
          </div>

          {/* Line Items Table */}
          <div className="mb-6 overflow-hidden rounded-lg border print:border-slate-300">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 print:bg-slate-100">
                  <th className="px-3 py-3 text-left font-semibold">Partner/Venue</th>
                  <th className="px-3 py-3 text-left font-semibold">Type</th>
                  <th className="px-3 py-3 text-center font-semibold">Devices</th>
                  <th className="px-3 py-3 text-center font-semibold">Plays/Day</th>
                  <th className="px-3 py-3 text-center font-semibold">Total Plays</th>
                  <th className="px-3 py-3 text-right font-semibold">Base Price</th>
                  <th className="px-3 py-3 text-right font-semibold">Discount</th>
                  <th className="px-3 py-3 text-right font-semibold">Amount</th>
                </tr>
              </thead>
              <tbody>
                {quotation.lineItems.map((item, index) => (
                  <tr key={index} className="border-t border-slate-200">
                    <td className="px-3 py-3">
                      <div>
                        <p className="font-medium">{item.partnerName}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.locationGroupName} ({item.adDurationSeconds}s ads)
                        </p>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${getVenueTypeColors(item.venueType)}`}>
                        {item.venueType}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-center">
                      {item.selectedDeviceCount}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {formatNumber(item.loopsPerDay)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      {formatNumber(item.totalLoops)}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {formatCurrency(item.basePrice)}
                    </td>
                    <td className="px-3 py-3 text-right text-green-600">
                      -{item.discountPercent}%
                    </td>
                    <td className="px-3 py-3 text-right font-medium">
                      {formatCurrency(item.finalPrice)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Summary */}
          <div className="mb-8 flex justify-end">
            <div className="w-full max-w-sm space-y-2">
              <div className="flex justify-between text-sm">
                <span>Subtotal ({quotation.selectedPartners.length} partners, {totalDevices} devices)</span>
                <span>{formatCurrency(quotation.summary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-sm text-green-600">
                <span>Duration Discount</span>
                <span>-{formatCurrency(quotation.summary.durationDiscount)}</span>
              </div>
              <div className="flex justify-between text-sm text-green-600">
                <span>Partner Discount</span>
                <span>-{formatCurrency(quotation.summary.locationDiscount)}</span>
              </div>
              {quotation.summary.manualDiscount > 0 && (
                <div className="flex justify-between text-sm text-amber-600">
                  <span>Additional Discount</span>
                  <span>-{formatCurrency(quotation.summary.manualDiscount)}</span>
                </div>
              )}
              <Separator />
              <div className="flex justify-between text-sm">
                <span>Total Discount</span>
                <span className="text-green-600">
                  -{formatCurrency(quotation.summary.totalDiscount)}
                </span>
              </div>
              <Separator />
              <div className="flex justify-between text-lg font-bold">
                <span>Grand Total</span>
                <span>{formatCurrency(quotation.summary.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Metrics Summary */}
          <div className="mb-8 rounded-lg bg-slate-50 p-4">
            <h3 className="mb-3 text-sm font-semibold uppercase text-muted-foreground">
              Campaign Metrics Estimate
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <p className="text-2xl font-bold text-primary">
                  {formatNumber(quotation.lineItems.reduce((sum, item) => sum + item.totalLoops, 0))}
                </p>
                <p className="text-sm text-muted-foreground">
                  Total Ad Plays
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">
                  {formatNumber(quotation.summary.totalImpressions)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Est. Total Impressions
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">
                  {formatCurrency(quotation.summary.cpm)}
                </p>
                <p className="text-sm text-muted-foreground">
                  Cost Per Thousand (CPM)
                </p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary">
                  {totalDevices}
                </p>
                <p className="text-sm text-muted-foreground">
                  Total Devices
                </p>
              </div>
            </div>
          </div>

          {/* Notes */}
          {quotation.notes && (
            <div className="mb-8">
              <h3 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">
                Notes
              </h3>
              <p className="text-sm">{quotation.notes}</p>
            </div>
          )}

          {/* Terms & Conditions */}
          <div className="rounded-lg border p-4">
            <h3 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">
              Terms & Conditions
            </h3>
            <ul className="space-y-1 text-xs text-muted-foreground">
              <li>1. This quotation is valid for 30 days from the date of issue.</li>
              <li>2. Payment terms: 50% upfront, 50% upon campaign completion.</li>
              <li>3. Content must be submitted at least 3 business days before campaign start.</li>
              <li>4. All content is subject to approval and must comply with advertising standards.</li>
              <li>5. Cancellation within 7 days of campaign start may incur a 50% cancellation fee.</li>
              <li>6. Actual impressions may vary based on foot traffic and operational hours.</li>
            </ul>
          </div>

          {/* Footer */}
          <div className="mt-8 border-t pt-6 text-center text-sm text-muted-foreground">
            <p>Thank you for your business!</p>
            <p className="mt-2">
              For questions, please contact us at info@glassbox.id
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
