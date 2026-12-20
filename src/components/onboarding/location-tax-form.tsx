"use client";

import React, { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, HelpCircle, Loader2 } from "lucide-react";
import { saveLocationTaXAction } from "@/modules/businesses/actions";

const labelClass = "block text-xs font-medium text-neutral-300 mb-1.5";
const fieldClass =
  "w-full rounded-lg border border-[#243831] bg-[#0D1412] px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20 [color-scheme:dark]";

export function LocationTaxForm({ businessId }: { businessId: string }) {
  const [state, action, pending] = useActionState(saveLocationTaXAction, null);
  const [mode, setMode] = React.useState<"RATE" | "NONE" | "LATER">("LATER");
  const [help, setHelp] = React.useState(false);

  return (
    <form
      action={action}
      className="w-full max-w-lg rounded-2xl border border-[#1E312B] bg-[#111916] p-7 font-sans shadow-2xl shadow-black/40"
    >
      <input type="hidden" name="businessId" value={businessId} />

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
          Step 2 of 3
        </span>
      </div>

      {/* Segmented Progress Bar */}
      <div className="mb-6 grid grid-cols-3 gap-1.5" aria-hidden="true">
        <div className="h-1 rounded-full bg-lime-400" />
        <div className="h-1 rounded-full bg-lime-400" />
        <div className="h-1 rounded-full bg-[#1E312B]" />
      </div>

      <p className="pt-1 text-center text-xs">
        <Link
          href="/hub?all=1"
          className="inline-flex items-center gap-1 font-medium text-neutral-400 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to hub
        </Link>
      </p>

      <div className="mb-6">
        <h1 className="text-xl font-semibold text-white">Location and tax</h1>
        <p className="mt-1 text-sm text-neutral-400">
          Set your primary branch name and how prices handle tax.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <label className={labelClass} htmlFor="locationName">
            Location name
          </label>
          <input
            id="locationName"
            name="locationName"
            defaultValue="Main Branch"
            className={fieldClass}
            required
          />
          <p className="mt-1.5 text-xs text-neutral-400">
            Every business has at least one location. You can add more branches
            later.
          </p>
        </div>

        <fieldset className="space-y-2.5">
          <div className="flex items-center justify-between">
            <legend className="text-xs font-medium text-neutral-300">
              Tax
            </legend>
            <button
              type="button"
              onClick={() => setHelp((h) => !h)}
              className="inline-flex items-center gap-1 text-xs font-medium text-lime-400 transition-colors hover:text-lime-300"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              {help ? "Hide help" : "Help me with this"}
            </button>
          </div>

          {help && (
            <div className="space-y-2 rounded-xl border border-[#243831] bg-[#0D1412] p-3.5 text-xs leading-relaxed text-neutral-300">
              <p>
                <strong className="text-white">Tax included:</strong> the price
                on your shelf or menu already contains tax. A 100 item at 15%
                shows 100 and the tax is a part of it.
              </p>
              <p>
                <strong className="text-white">Tax added:</strong> tax is added
                at checkout. A 100 item at 15% shows 115.
              </p>
              <p className="text-neutral-400">
                Not sure which applies to you? Choose &quot;Decide later.&quot;
                Ask your accountant or tax office what you must charge.
              </p>
            </div>
          )}

          <div className="space-y-2">
            {(
              [
                ["RATE", "Set a tax rate"],
                ["NONE", "We don't charge tax"],
                ["LATER", "Decide later"],
              ] as const
            ).map(([value, text]) => {
              const active = mode === value;
              return (
                <label
                  key={value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-3 text-sm transition-colors ${
                    active
                      ? "border-lime-400/60 bg-lime-400/10 text-white"
                      : "border-[#243831] bg-[#0D1412] text-neutral-300 hover:border-[#325045]"
                  }`}
                >
                  <input
                    type="radio"
                    name="taxMode"
                    value={value}
                    checked={active}
                    onChange={() => setMode(value)}
                    className="h-4 w-4 [accent-color:theme(colors.lime.400)]"
                  />
                  <span className="font-medium">{text}</span>
                </label>
              );
            })}
          </div>

          {mode === "RATE" && (
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="taxRate">
                  Rate %
                </label>
                <input
                  id="taxRate"
                  name="taxRate"
                  inputMode="decimal"
                  placeholder="e.g. 15"
                  className={fieldClass}
                  required
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="taxInclusive">
                  Prices
                </label>
                <select
                  id="taxInclusive"
                  name="taxInclusive"
                  defaultValue="true"
                  className={fieldClass}
                >
                  <option value="true">Include tax</option>
                  <option value="false">Tax added at checkout</option>
                </select>
              </div>
            </div>
          )}
        </fieldset>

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
