"use client";

import { useState } from "react";
import type { Estimation, RepairSearchParams } from "../types/estimation";
import { Info } from "lucide-react";
import { mockRepairShopDetails } from "../mocks/repairShopDetails";

type EstimationResultProps = {
  data: Estimation;
  searchParams: RepairSearchParams;
};

export default function EstimationResult({
  data,
  searchParams,
}: EstimationResultProps) {
  // Track the selected repair shop and whether all results are visible.
  const [selectedShopId, setSelectedShopId] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);

  // Email form state
  const [email, setEmail] = useState("");
  const [hasConsent, setHasConsent] = useState(false);
  // Email sending status
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSuccess, setEmailSuccess] = useState(false);
  const [emailError, setEmailError] = useState("");

  // Basic email validation
  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const isFormValid = isEmailValid && hasConsent;

  const locations = data.recommended_locations ?? [];
  const visibleLocations = showAll ? locations : locations.slice(0, 3);

  // Send the repair summary for the selected repair shop.
  async function handleSendEmail() {
    if (!isFormValid || sendingEmail || emailSuccess) return;

    setEmailError("");

    const selectedShop = locations.find((shop) => shop.id === selectedShopId);

    if (!selectedShop) {
      setEmailError("Please select a repair shop.");
      return;
    }

    // The backend currently requires numeric estimation values.
    if (
      data.estimated_cost_min == null ||
      data.estimated_cost_max == null ||
      data.co2_savings_kg == null
    ) {
      setEmailError("The repair estimation is incomplete.");
      return;
    }

    setSendingEmail(true);

    try {
      const response = await fetch("/api/email/send-summary", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipient_email: email.trim(),
          category: searchParams.category,
          product_type: searchParams.product_type,
          repair_type: searchParams.repair_type,
          district: searchParams.district || searchParams.postal_code || null,
          estimated_cost_min: data.estimated_cost_min,
          estimated_cost_max: data.estimated_cost_max,
          co2_savings_kg: data.co2_savings_kg,
          recommended_locations: [
            {
              title: selectedShop.title,
              street: selectedShop.street,
              postal_code: selectedShop.postal_code,
              city: selectedShop.city || "München",
              website: selectedShop.website,
            },
          ],
        }),
      });

      if (!response.ok) {
        throw new Error("Could not send the email. Please try again.");
      }

      const result = await response.json();

      if (result.status !== "sent") {
        throw new Error("Email delivery could not be confirmed.");
      }

      setEmailSuccess(true);
    } catch (error) {
      setEmailError(
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setSendingEmail(false);
    }
  }

  return (
    <section className="mt-10 w-full max-w-5xl">
      {/* Search results heading */}
      <div className="mb-8 text-center">
        <p className="mb-2 text-xs font-medium uppercase tracking-widest text-brand-blue">
          Your Matches
        </p>

        <h2 className="text-2xl font-bold text-brand-navy">
          {locations.length} repair options found
        </h2>

        <p className="mt-2 text-sm text-brand-muted">
          Select a repair shop to continue.
        </p>
      </div>
      {/* Show a message when the backend falls back to Munich-wide results. */}
      {data.fallback_used && locations.length > 0 && (
        <div
          role="status"
          className="mb-6 flex items-start gap-3 rounded-lg border border-brand-blue bg-white p-4 text-brand-navy"
        >
          <Info size={20} className="mt-0.5 shrink-0" aria-hidden="true" />

          <div>
            <p className="text-sm font-semibold">
              No matching repair options in your selected area.
            </p>
            <p className="mt-1 text-sm text-brand-muted">
              Here are alternative repair options across Munich.
            </p>
          </div>
        </div>
      )}
      {/* Recommended repair shops */}
      {locations.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {visibleLocations.map((location, index) => {
              const isSelected = selectedShopId === location.id;

              const shopDetails =
                mockRepairShopDetails[index % mockRepairShopDetails.length];

              return (
                <div
                  key={location.id}
                  className={`relative flex h-full flex-col rounded-lg border-[1.5px] bg-white p-4 shadow-sm transition-all ${
                    isSelected
                      ? "border-brand-blue shadow-md"
                      : "border-transparent hover:border-gray-200"
                  }`}
                >
                  {/* Selected shop indicator */}
                  {isSelected && (
                    <span className="absolute -top-3 right-4 rounded-full bg-brand-blue px-3 py-1 text-xs font-semibold text-white">
                      SELECTED
                    </span>
                  )}

                  {/* Shop information */}
                  <h3 className="mb-1 text-base font-bold leading-snug text-brand-navy">
                    {location.title}
                  </h3>

                  {/* Temporary repair shop details */}
                  <div className="mb-2 flex flex-col text-sm">
                    <div className="flex items-center justify-between border-b border-brand-light py-2">
                      <span className="text-brand-muted">Cost</span>
                      <span className="font-normal text-brand-navy">
                        {shopDetails.cost}
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-b border-brand-light py-2">
                      <span className="text-brand-muted">Distance</span>
                      <span className="font-normal text-brand-navy">
                        {shopDetails.distance}
                      </span>
                    </div>

                    <div className="flex items-center justify-between py-2">
                      <span className="text-brand-muted">Next slot</span>
                      <span className="font-normal text-brand-navy">
                        {shopDetails.nextSlot}
                      </span>
                    </div>

                    <p className="mt-2 mb-3 rounded-md bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                      Demo values only — cost, distance and availability are not
                      verified.
                    </p>
                  </div>

                  {/* Select one repair shop */}
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedShopId !== location.id) {
                        setSelectedShopId(location.id);
                        setEmailSuccess(false);
                        setEmailError("");
                        setHasConsent(false);
                      }
                    }}
                    disabled={sendingEmail}
                    aria-pressed={isSelected}
                    className={`mt-auto w-full rounded-md border px-4 py-2 text-sm font-bold transition-colors ${
                      isSelected
                        ? "border-brand-blue bg-brand-blue text-white"
                        : "border-brand-blue bg-white text-brand-blue hover:bg-brand-light"
                    }`}
                  >
                    {isSelected ? "✓ Selected" : "Select"}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Expand or collapse additional repair shop results */}
          {locations.length > 3 && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                aria-expanded={showAll}
                className="rounded-md border border-brand-blue px-6 py-2.5 text-sm font-semibold text-brand-blue transition-colors hover:bg-white"
              >
                {showAll ? "Show fewer results" : "Show more results"}
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="text-center text-sm text-brand-muted">
          No repair locations available yet.
        </p>
      )}
      {/* Email form — appears after selecting a repair shop */}
      {selectedShopId !== null &&
        (() => {
          const selectedShop = locations.find(
            (shop) => shop.id === selectedShopId,
          );

          if (!selectedShop) return null;
          const selectedShopIndex = locations.findIndex(
            (shop) => shop.id === selectedShopId,
          );

          const selectedShopDetails =
            mockRepairShopDetails[
              selectedShopIndex % mockRepairShopDetails.length
            ];

          return (
            <div className="mx-auto mt-8 w-full max-w-xl rounded-xl bg-white p-4 shadow-sm sm:mt-10 sm:p-6">
              {/* Selected repair shop */}
              <div className="mb-5 rounded-lg bg-brand-light p-4">
                <div className="flex items-center gap-2">
                  <span className="text-brand-blue">✓</span>

                  <span className="text-sm font-bold text-brand-navy">
                    {selectedShop.title}
                  </span>
                </div>

                <p className="mt-2 text-xs text-brand-muted">
                  {selectedShopDetails.nextSlot} · {selectedShopDetails.cost}
                </p>

                <p className="mt-1 text-xs text-brand-muted">
                  Illustrative data only
                </p>
              </div>

              {/* Form heading */}
              <h3 className="mb-4 text-2xl font-bold leading-tight text-brand-navy">
                Almost there — where should we send the details?
              </h3>

              <p className="mb-5 text-sm leading-relaxed text-brand-muted">
                We&apos;ll email you the address, opening hours and contact for
                this shop, plus your CO₂ savings once it&apos;s repaired. No
                account needed.
              </p>

              {/* Email input */}
              <label
                htmlFor="contact-email"
                className="mb-2 block text-xs font-semibold uppercase tracking-[0.15em] text-brand-blue"
              >
                Your Email
              </label>

              <div className="flex items-center gap-3 rounded-lg bg-brand-light px-4 py-4">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  className="shrink-0 text-brand-blue"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="m2 6 10 7 10-7" />
                </svg>

                <input
                  id="contact-email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setEmailSuccess(false);
                    setEmailError("");
                  }}
                  autoComplete="email"
                  aria-invalid={email.length > 0 && !isEmailValid}
                  className="w-full bg-transparent text-sm text-brand-navy outline-none placeholder:text-gray-400"
                />
              </div>

              {/* Consent */}
              <label className="mt-5 flex items-start gap-3 text-xs leading-relaxed text-brand-muted">
                <input
                  type="checkbox"
                  checked={hasConsent}
                  onChange={(e) => setHasConsent(e.target.checked)}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-brand-blue"
                />
                <span>
                  I agree to receive this shop&apos;s contact details and one
                  follow-up email about my repair. Unsubscribe anytime.{" "}
                  <span className="underline">Privacy policy</span>
                </span>
              </label>

              {/* Send the repair summary by email */}
              <button
                type="button"
                onClick={handleSendEmail}
                disabled={!isFormValid || sendingEmail || emailSuccess}
                className="mt-6 w-full rounded-lg bg-brand-orange px-4 py-4 text-sm font-bold text-brand-navy transition-colors hover:bg-brand-orange-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sendingEmail
                  ? "Sending email..."
                  : emailSuccess
                    ? "Email sent"
                    : "Send me the contact details"}
              </button>

              {/* Email validation message */}
              {!isFormValid && !emailSuccess && (
                <p className="mt-2 text-center text-xs text-gray-500">
                  Enter a valid email and agree to continue.
                </p>
              )}

              {/* Email success message */}
              {emailSuccess && (
                <p
                  role="status"
                  className="mt-3 text-center text-sm text-brand-green"
                >
                  Your repair summary has been sent!
                </p>
              )}

              {/* Email error message */}
              {emailError && (
                <p
                  role="alert"
                  className="mt-3 text-center text-sm text-red-600"
                >
                  {emailError}
                </p>
              )}
            </div>
          );
        })()}
      {/* Overall repair estimation and environmental impact */}
      <div className="mt-10 rounded-xl bg-white p-6 shadow-sm">
        <h3 className="mb-5 text-lg font-semibold text-brand-navy">
          Repair & Environmental Impact
        </h3>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-brand-light p-4">
            <p className="mb-2 text-sm text-brand-muted">
              Estimated Repair Cost
            </p>
            <p className="text-xl font-bold text-brand-navy">
              {data.estimated_cost_min != null &&
              data.estimated_cost_max != null
                ? `€${data.estimated_cost_min} – €${data.estimated_cost_max}`
                : "Not available"}
            </p>
          </div>

          <div className="rounded-lg bg-brand-light p-4">
            <p className="mb-2 text-sm text-brand-muted">CO₂ Saved</p>
            <p className="text-xl font-semibold text-brand-green">
              {data.co2_savings_kg != null
                ? `${data.co2_savings_kg} kg`
                : "Not available"}
            </p>
          </div>

          <div className="rounded-lg bg-brand-light p-4">
            <p className="mb-2 text-sm text-brand-muted">Waste Avoided</p>
            <p className="text-xl font-semibold text-brand-green">
              {data.waste_avoided_kg != null
                ? `${data.waste_avoided_kg} kg`
                : "Not available"}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
