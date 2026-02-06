"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useQuotationStore } from "@/store/quotation-store";
import { useInventoryStore } from "@/store/inventory-store";
import { useAuth } from "@/contexts/auth-context";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LocationSelector } from "@/components/quotation/location-selector";
import { CampaignConfig } from "@/components/quotation/campaign-config";
import { PricingEngine } from "@/components/quotation/pricing-engine";
import { calculateQuotation } from "@/lib/calculations";
import {
  ArrowLeft,
  ArrowRight,
  MapPin,
  Settings,
  Calculator,
  FileText,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

const steps = [
  { id: 1, name: "Select Partners", icon: MapPin },
  { id: 2, name: "Configure Campaign", icon: Settings },
  { id: 3, name: "Review Pricing", icon: Calculator },
];

export default function NewQuotationPage() {
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const { inventory } = useInventoryStore();
  const {
    step,
    setStep,
    nextStep,
    prevStep,
    partnerSelections,
    customerGroupId,
    campaign,
    manualDiscountPercent,
    clientName,
    clientCompany,
    clientEmail,
    clientPhone,
    notes,
    quotations,
    saveQuotation,
    resetBuilder,
  } = useQuotationStore();

  // Redirect if not logged in
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  const canProceedFromStep1 = partnerSelections.length > 0;
  const canProceedFromStep2 = true;
  const canProceedFromStep3 = clientName.trim().length > 0;

  const handleGenerateQuotation = () => {
    if (!user) return;

    try {
      const quotation = calculateQuotation(
        inventory,
        partnerSelections,
        customerGroupId,
        campaign,
        manualDiscountPercent,
        {
          clientName,
          clientCompany,
          clientEmail,
          clientPhone,
        },
        notes,
        quotations
      );

      // Add creator info
      const quotationWithCreator = {
        ...quotation,
        createdBy: user.id,
        createdByName: user.name,
      };

      saveQuotation(quotationWithCreator);
      resetBuilder();
      router.push(`/quotation/view/${quotationWithCreator.id}`);
    } catch (error) {
      console.error("Error generating quotation:", error);
      alert("Error generating quotation. Please check your selections.");
    }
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
          <div className="flex items-center gap-4">
            <Link href="/">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-xl font-bold">Create New Quotation</h1>
              <p className="text-sm text-slate-600">
                Build a custom advertising quotation
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Steps Indicator */}
      <div className="border-b bg-white">
        <div className="container mx-auto px-4">
          <nav className="flex justify-center">
            <ol className="flex items-center gap-4 py-4 sm:gap-8">
              {steps.map((s, index) => {
                const Icon = s.icon;
                const isActive = step === s.id;
                const isCompleted = step > s.id;
                return (
                  <li key={s.id} className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        if (s.id < step || s.id === 1) {
                          setStep(s.id as 1 | 2 | 3 | 4);
                        }
                      }}
                      className={cn(
                        "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive && "bg-primary text-primary-foreground",
                        isCompleted && "bg-green-100 text-green-700",
                        !isActive && !isCompleted && "bg-slate-100 text-slate-500"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 items-center justify-center rounded-full text-xs",
                          isActive && "bg-primary-foreground/20",
                          isCompleted && "bg-green-200",
                          !isActive && !isCompleted && "bg-slate-200"
                        )}
                      >
                        {isCompleted ? <Check className="h-4 w-4" /> : s.id}
                      </span>
                      <span className="hidden sm:inline">{s.name}</span>
                      <Icon className="h-4 w-4 sm:hidden" />
                    </button>
                    {index < steps.length - 1 && (
                      <ArrowRight className="h-4 w-4 text-slate-300" />
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      </div>

      {/* Content */}
      <div className="container mx-auto px-4 py-6">
        <div className="mx-auto max-w-4xl">
          {step === 1 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold">Select Partners</h2>
                <p className="text-muted-foreground">
                  Choose the partners/venues for this campaign
                </p>
              </div>
              <LocationSelector />
            </div>
          )}

          {step === 2 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold">Configure Campaign</h2>
                <p className="text-muted-foreground">
                  Set the campaign duration and slot settings
                </p>
              </div>
              <CampaignConfig />
            </div>
          )}

          {step === 3 && (
            <div>
              <div className="mb-6">
                <h2 className="text-2xl font-bold">Review Pricing</h2>
                <p className="text-muted-foreground">
                  Review the pricing and enter client information
                </p>
              </div>
              <PricingEngine />
            </div>
          )}

          {/* Navigation Buttons */}
          <Card className="mt-6">
            <CardContent className="flex items-center justify-between p-4">
              <Button
                variant="outline"
                onClick={prevStep}
                disabled={step === 1}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Previous
              </Button>

              {step < 3 ? (
                <Button
                  onClick={nextStep}
                  disabled={
                    (step === 1 && !canProceedFromStep1) ||
                    (step === 2 && !canProceedFromStep2)
                  }
                >
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button
                  onClick={handleGenerateQuotation}
                  disabled={!canProceedFromStep3}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <FileText className="mr-2 h-4 w-4" />
                  Generate Quotation
                </Button>
              )}
            </CardContent>
          </Card>

          {step === 1 && !canProceedFromStep1 && (
            <p className="mt-4 text-center text-sm text-amber-600">
              Please select at least one partner to continue
            </p>
          )}
          {step === 3 && !canProceedFromStep3 && (
            <p className="mt-4 text-center text-sm text-amber-600">
              Please enter the client name to generate the quotation
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
