"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuotationStore } from "@/store/quotation-store";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCurrency } from "@/lib/calculations";
import { ArrowLeft, Plus, Eye, Trash2, FileText } from "lucide-react";

export default function QuotationListPage() {
  const { user, isLoading, isAdmin } = useAuth();
  const { quotations, deleteQuotation } = useQuotationStore();
  const router = useRouter();

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // Filter quotations based on user role
  const userQuotations = isAdmin
    ? quotations
    : quotations.filter((q) => q.createdBy === user?.id);

  const sortedQuotations = [...userQuotations].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "draft":
        return <Badge variant="secondary">Draft</Badge>;
      case "sent":
        return <Badge variant="default">Sent</Badge>;
      case "accepted":
        return <Badge className="bg-green-500">Accepted</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getTotalDevices = (quotation: typeof quotations[0]) => {
    return quotation.selectedPartners.reduce((sum, p) => sum + p.selectedDeviceCount, 0);
  };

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
                <h1 className="text-xl font-bold">
                  {isAdmin ? "All Quotations" : "My Quotations"}
                </h1>
                <p className="text-sm text-slate-600">
                  {isAdmin
                    ? "View and manage all quotations"
                    : "View and manage your quotations"}
                </p>
              </div>
            </div>
            <Link href="/quotation/new">
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                New Quotation
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        {sortedQuotations.length === 0 ? (
          <Card className="mx-auto max-w-2xl">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <FileText className="mb-4 h-12 w-12 text-slate-300" />
              <h3 className="mb-2 text-lg font-semibold">No Quotations Yet</h3>
              <p className="mb-6 text-center text-muted-foreground">
                {isAdmin
                  ? "No quotations have been created yet."
                  : "You haven't created any quotations yet. Create your first one to get started."}
              </p>
              <Link href="/quotation/new">
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create New Quotation
                </Button>
              </Link>
            </CardContent>
          </Card>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>{isAdmin ? "All Quotations" : "My Quotations"}</CardTitle>
              <CardDescription>
                {sortedQuotations.length} quotation(s) found
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Quotation #</TableHead>
                      <TableHead>Client</TableHead>
                      {isAdmin && <TableHead>Created By</TableHead>}
                      <TableHead>Date</TableHead>
                      <TableHead>Partners</TableHead>
                      <TableHead>Devices</TableHead>
                      <TableHead className="text-right">Total</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-24"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedQuotations.map((quotation) => (
                      <TableRow key={quotation.id}>
                        <TableCell className="font-mono text-sm">
                          {quotation.quotationNumber}
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{quotation.clientName}</p>
                            {quotation.clientCompany && (
                              <p className="text-xs text-muted-foreground">
                                {quotation.clientCompany}
                              </p>
                            )}
                          </div>
                        </TableCell>
                        {isAdmin && (
                          <TableCell>
                            <span className="text-sm text-muted-foreground">
                              {quotation.createdByName || "Unknown"}
                            </span>
                          </TableCell>
                        )}
                        <TableCell>
                          {new Date(quotation.createdAt).toLocaleDateString(
                            "id-ID",
                            {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            }
                          )}
                        </TableCell>
                        <TableCell>
                          {quotation.selectedPartners.length}
                        </TableCell>
                        <TableCell>
                          {getTotalDevices(quotation)}
                        </TableCell>
                        <TableCell className="text-right font-medium">
                          {formatCurrency(quotation.summary.grandTotal)}
                        </TableCell>
                        <TableCell>{getStatusBadge(quotation.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Link href={`/quotation/view/${quotation.id}`}>
                              <Button variant="ghost" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                if (
                                  confirm(
                                    "Are you sure you want to delete this quotation?"
                                  )
                                ) {
                                  deleteQuotation(quotation.id);
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
