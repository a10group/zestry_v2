"use client";

import React, { useActionState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";
import { createBusinessAction } from "@/modules/businesses/actions";
import { COUNTRIES } from "@/modules/businesses/countries";
import Link from "next/link";

const labelClass = "block text-xs font-medium text-neutral-300 mb-1.5";
const fieldClass =
  "w-full rounded-lg border border-[#243831] bg-[#0D1412] px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20 [color-scheme:dark]";

function withDefault(list: string[], value: string) {
  return list.includes(value) ? list : [value, ...list];
}

export function BusinessInfoForm() {
  const [state, action, pending] = useActionState(createBusinessAction, null);
  const [country, setCountry] = React.useState<string>(COUNTRIES[0].code);
  const defaults = COUNTRIES.find((c) => c.code === country)!;
  const [currency, setCurrency] = React.useState<string>(defaults.currency);
  const [timeZone, setTimeZone] = React.useState<string>(defaults.timeZone);

  const currencies = withDefault(Intl.supportedValuesOf("currency"), currency);
  const timeZones = withDefault(Intl.supportedValuesOf("timeZone"), timeZone);

  return (
    <form
      action={action}
      className="w-full max-w-lg rounded-2xl border border-[#1E312B] bg-[#111916] p-7 font-sans shadow-2xl shadow-black/40"
    >
      {/* Header & Wordmark */}
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-sm font-bold text-[#0B0F0E]">
            Z
          </div>
          <span className="text-lg font-semibold tracking-tight text-white">
            Zestry
          </span>
        </div>
        <span className="text-xs font-medium text-neutral-400">
          Step 1 of 3
        </span>
      </div>

      {/* Segmented Progress Bar */}
      <div className="mb-6 grid grid-cols-3 gap-1.5" aria-hidden="true">
        <div className="h-1 rounded-full bg-lime-400" />
        <div className="h-1 rounded-full bg-[#1E312B]" />
        <div className="h-1 rounded-full bg-[#1E312B]" />
      </div>

      <p className="pt-1 text-xs text-neutral-400">
        <Link
          href="/hub?all=1"
          className="inline-flex  gap-1 font-medium text-neutral-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to hub
        </Link>
      </p>

      <div className="mb-6">
        <h1 className="text-xl font-semibold text-white">
          Tell us about your business
        </h1>
        <p className="mt-1 text-sm text-neutral-400">
          This sets your default currency, time zone, and workspace workflow.
        </p>
      </div>

      <div className="space-y-4">
        <div>
          <label className={labelClass} htmlFor="name">
            Business name
          </label>
          <input
            id="name"
            name="name"
            placeholder="e.g. Isabella Foods"
            className={fieldClass}
            required
          />
        </div>

        <div>
          <label className={labelClass} htmlFor="vertical">
            Business type
          </label>
          <select
            id="vertical"
            name="vertical"
            className={fieldClass}
            defaultValue=""
            required
          >
            <option value="" disabled>
              Choose one
            </option>
            <option value="RESTAURANT">Restaurant</option>
            <option value="RETAIL">Retail</option>
          </select>
        </div>

        <div>
          <label className={labelClass} htmlFor="country">
            Country
          </label>
          <select
            id="country"
            name="country"
            className={fieldClass}
            value={country}
            onChange={(e) => {
              const c = COUNTRIES.find((x) => x.code === e.target.value)!;
              setCurrency(c.currency);
              setCountry(c.code);
              setTimeZone(c.timeZone);
            }}
          >
            {COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="currency">
              Currency
            </label>
            <select
              id="currency"
              name="currency"
              className={fieldClass}
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              {currencies.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelClass} htmlFor="timeZone">
              Time zone
            </label>
            <select
              id="timeZone"
              name="timeZone"
              className={fieldClass}
              value={timeZone}
              onChange={(e) => setTimeZone(e.target.value)}
            >
              {timeZones.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Optional Contact Details */}
        <div className="border-t border-[#1E312B] pt-4">
          <p className="mb-3 text-xs font-medium text-neutral-400">
            Contact details <span className="text-neutral-500">(optional)</span>
          </p>

          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="phone">
                  Business phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  placeholder="+232..."
                  className={fieldClass}
                />
              </div>

              <div>
                <label className={labelClass} htmlFor="email">
                  Business email
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="hello@business.com"
                  className={fieldClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass} htmlFor="address">
                Business address
              </label>
              <input
                id="address"
                name="address"
                placeholder="Street, area, or city"
                className={fieldClass}
              />
            </div>
          </div>
        </div>

        {state?.error && (
          <div
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
          >
            {state.error}
          </div>
        )}

        <button
          disabled={pending}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-3 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300 disabled:opacity-50"
        >
          {pending && <Loader2 className="h-4 w-4 animate-spin" />}
          {pending ? "Saving..." : "Continue"}
        </button>
      </div>
    </form>
  );
}
