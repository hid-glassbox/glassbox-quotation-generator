"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useInventoryStore } from "@/store/inventory-store";
import { useQuotationStore } from "@/store/quotation-store";
import { useAuth } from "@/contexts/auth-context";
import {
  FileText,
  Settings,
  Plus,
  List,
  Monitor,
  MapPin,
  Users,
  Clock,
  User,
  LogOut,
} from "lucide-react";

export default function Home() {
  const { user, isLoading, isAdmin, logout } = useAuth();
  const { inventory } = useInventoryStore();
  const { quotations } = useQuotationStore();
  const router = useRouter();

  // Redirect to login if not authenticated
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  // Show loading while checking auth
  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-100">
        <div className="text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent mx-auto"></div>
          <p className="mt-2 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Don't render if not authenticated
  if (!user) {
    return null;
  }

  // Filter quotations for sales users (only their own)
  const userQuotations = isAdmin
    ? quotations
    : quotations.filter((q) => q.createdBy === user.id);

  // Calculate stats
  const totalPartners = inventory.locationGroups.reduce(
    (sum, g) => sum + g.partners.length,
    0
  );
  const totalDevices = inventory.locationGroups.reduce(
    (sum, g) => sum + g.partners.reduce((s, p) => s + p.deviceCount, 0),
    0
  );
  const totalQuotations = userQuotations.length;
  const draftQuotations = userQuotations.filter((q) => q.status === "draft").length;

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100">
      {/* Header */}
      <header className="border-b bg-white">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Image
                src="/logo.svg"
                alt="Glassbox"
                width={140}
                height={45}
                priority
              />
              <div className="hidden sm:block border-l pl-3">
                <p className="text-sm font-medium text-slate-700">
                  Quotation Generator
                </p>
              </div>
            </div>
            <nav className="flex items-center gap-2">
              <Link href="/quotation/list">
                <Button variant="ghost" size="sm">
                  <List className="mr-2 h-4 w-4" />
                  Quotations
                </Button>
              </Link>
              {isAdmin && (
                <Link href="/admin">
                  <Button variant="ghost" size="sm">
                    <Settings className="mr-2 h-4 w-4" />
                    Inventory
                  </Button>
                </Link>
              )}
              <Link href="/settings">
                <Button variant="ghost" size="sm">
                  <User className="mr-2 h-4 w-4" />
                  <span className="hidden sm:inline">{user.name}</span>
                  <Badge variant={isAdmin ? "default" : "secondary"} className="ml-2">
                    {user.role}
                  </Badge>
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={logout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Welcome */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome back, {user.name}
          </h1>
          <p className="text-muted-foreground">
            {isAdmin
              ? "You have full access to all features"
              : "Create and manage your quotations"}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="mb-8">
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Quick Actions</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link href="/quotation/new" className="block">
              <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 cursor-pointer">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-white">
                    <Plus className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">New Quotation</p>
                    <p className="text-sm text-muted-foreground">Create new quote</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            <Link href="/quotation/list" className="block">
              <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 cursor-pointer">
                <CardContent className="flex items-center gap-4 p-4">
                  <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500 text-white">
                    <FileText className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-semibold">View Quotations</p>
                    <p className="text-sm text-muted-foreground">
                      {totalQuotations} {isAdmin ? "total" : "yours"}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </Link>
            {isAdmin && (
              <Link href="/admin" className="block">
                <Card className="h-full transition-all hover:shadow-md hover:border-primary/50 cursor-pointer">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-700 text-white">
                      <Settings className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-semibold">Manage Inventory</p>
                      <p className="text-sm text-muted-foreground">Partners & rates</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
            {draftQuotations > 0 && (
              <Link href="/quotation/list?status=draft" className="block">
                <Card className="h-full transition-all hover:shadow-md hover:border-amber-500/50 cursor-pointer border-amber-200 bg-amber-50">
                  <CardContent className="flex items-center gap-4 p-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-500 text-white">
                      <Clock className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="font-semibold">Pending Drafts</p>
                      <p className="text-sm text-amber-700">{draftQuotations} to complete</p>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            )}
          </div>
        </div>

        {/* Quick Information */}
        <div>
          <h2 className="mb-4 text-lg font-semibold text-slate-900">Quick Information</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Venue Types</p>
                    <p className="text-3xl font-bold text-slate-900">{inventory.locationGroups.length}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Partners</p>
                    <p className="text-3xl font-bold text-slate-900">{totalPartners}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100">
                    <Users className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total Devices</p>
                    <p className="text-3xl font-bold text-slate-900">{totalDevices.toLocaleString()}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                    <Monitor className="h-5 w-5 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {isAdmin ? "Total Quotations" : "Your Quotations"}
                    </p>
                    <p className="text-3xl font-bold text-slate-900">{totalQuotations}</p>
                  </div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100">
                    <FileText className="h-5 w-5 text-amber-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Top Venue Types & Pricing - Admin only */}
          {isAdmin && (
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Top Venue Types by Devices</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {inventory.locationGroups
                      .map((g) => ({
                        name: g.name,
                        devices: g.partners.reduce((s, p) => s + p.deviceCount, 0),
                        partners: g.partners.length,
                      }))
                      .sort((a, b) => b.devices - a.devices)
                      .slice(0, 5)
                      .map((group, index) => (
                        <div key={group.name} className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 text-xs font-medium">
                              {index + 1}
                            </span>
                            <span className="font-medium">{group.name}</span>
                          </div>
                          <div className="text-right text-sm">
                            <span className="font-semibold">{group.devices.toLocaleString()}</span>
                            <span className="text-muted-foreground"> devices</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Pricing Overview</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {inventory.locationGroups
                      .filter((g) => g.partners.length > 0)
                      .slice(0, 5)
                      .map((group) => {
                        const avgRate = Math.round(
                          group.partners.reduce((s, p) => s + p.rateCard.perMonth, 0) /
                            group.partners.length
                        );
                        return (
                          <div key={group.id} className="flex items-center justify-between">
                            <span className="font-medium">{group.name}</span>
                            <span className="text-sm">
                              <span className="font-semibold text-primary">
                                Rp {avgRate.toLocaleString("id-ID")}
                              </span>
                              <span className="text-muted-foreground">/device/mo</span>
                            </span>
                          </div>
                        );
                      })}
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground">
                    * Base rate for 30s ad slot. 15s = 50%, 45s = 150%, 60s = 200%
                  </p>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="mt-auto border-t bg-white py-4">
        <div className="container mx-auto px-4 text-center text-sm text-slate-500">
          <p>Glassbox Quotation Generator - DOOH Advertising Platform</p>
        </div>
      </footer>
    </main>
  );
}
