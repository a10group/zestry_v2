"use client";

import { useSignUp } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import React from "react";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toE164 } from "@/lib/phone";

type Channel = "email" | "phone";

const labelClass = "block text-xs font-medium text-neutral-300 mb-1.5";
const fieldClass =
  "w-full rounded-lg border border-[#243831] bg-[#0D1412] px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20";
const primaryButtonClass =
  "flex w-full items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-3 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300 disabled:opacity-50";

export function SignUpForm({ next = "/hub" }: { next?: string }) {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const [step, setStep] = React.useState<"form" | "code">("form");
  const [channel, setChannel] = React.useState<Channel>("phone");
  const [sentTo, setSentTo] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(ch: Channel) {
    const { error } =
      ch === "email"
        ? await signUp.verifications.sendEmailCode()
        : await signUp.verifications.sendPhoneCode();

    if (error) throw error;
    setCooldown(60);
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    const confirm = String(f.get("confirm"));
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const email = String(f.get("email") ?? "").trim();
    const rawPhone = String(f.get("phone") ?? "").trim();
    const phone = toE164(rawPhone);
    if (!phone) {
      setError("Enter a valid phone number.");
      return;
    }

    const other = String(f.get("otherNames") ?? "").trim();
    const ch: Channel = email ? "email" : "phone";

    setBusy(true);
    setError(null);

    try {
      const { error } = await signUp.create({
        firstName: String(f.get("firstName")).trim(),
        lastName: String(f.get("lastName")).trim(),
        password,
        ...(ch === "email" ? { emailAddress: email } : { phoneNumber: phone }),
        unsafeMetadata: {
          ...(other ? { otherNames: other } : {}),
          ...(ch === "email" ? { contactPhone: phone } : {}),
        },
      });

      if (error) throw error;
      await sendCode(ch);
      setChannel(ch);
      setSentTo(ch === "email" ? email : phone);
      setStep("code");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create account.");
    } finally {
      setBusy(false);
    }
  }

  async function onVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const code = String(new FormData(e.currentTarget).get("code")).trim();
      const { error } =
        channel === "email"
          ? await signUp.verifications.verifyEmailCode({ code })
          : await signUp.verifications.verifyPhoneCode({ code });

      if (error) throw error;
      if (signUp.status === "complete") {
        await signUp.finalize({
          navigate: ({ decorateUrl }) => {
            const url = decorateUrl(next);
            if (url.startsWith("http")) window.location.href = url;
            else router.push(url);
          },
        });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code.");
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || fetchStatus === "fetching";

  return (
    <div className="w-full max-w-md rounded-2xl border border-[#1E312B] bg-[#111916] p-7 font-sans shadow-2xl shadow-black/40">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-sm font-bold text-[#0B0F0E]">
          Z
        </div>
        <span className="text-lg font-semibold tracking-tight text-white">
          Zestry
        </span>
      </div>

      {step === "code" ? (
        <form key="signup-code" onSubmit={onVerify} className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-white">
              Verify your {channel === "email" ? "email" : "phone"}
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              We sent a 6-digit code to{" "}
              <span className="text-neutral-200">{sentTo}</span>.
            </p>
          </div>

          <div>
            <label htmlFor="signup-code" className={labelClass}>
              Verification code
            </label>
            <input
              id="signup-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              autoFocus={true}
              maxLength={6}
              placeholder="000000"
              className={`${fieldClass} text-center text-base font-medium tracking-[0.25em]`}
              required
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <button disabled={disabled} className={primaryButtonClass}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Verifying..." : "Verify account"}
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setStep("form");
                setError(null);
              }}
              className="inline-flex items-center gap-1 text-neutral-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Edit details
            </button>

            <button
              type="button"
              disabled={disabled || cooldown > 0}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await sendCode(channel);
                } catch {
                  setError("Could not resend the code.");
                } finally {
                  setBusy(false);
                }
              }}
              className="text-lime-400 transition-colors hover:text-lime-300 disabled:text-neutral-500"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      ) : (
        <form key="signup-form" onSubmit={onSubmit} className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-white">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              Set up owner or staff access for Zestry.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="firstName" className={labelClass}>
                First name
              </label>
              <input
                id="firstName"
                name="firstName"
                type="text"
                autoComplete="given-name"
                placeholder="First name"
                className={fieldClass}
                required
              />
            </div>

            <div>
              <label htmlFor="lastName" className={labelClass}>
                Last name
              </label>
              <input
                id="lastName"
                name="lastName"
                type="text"
                autoComplete="family-name"
                placeholder="Last name"
                className={fieldClass}
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="otherNames" className={labelClass}>
              Other names <span className="text-neutral-500">(optional)</span>
            </label>
            <input
              id="otherNames"
              name="otherNames"
              type="text"
              autoComplete="additional-name"
              placeholder="Middle or other names"
              className={fieldClass}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className={labelClass}>
                Email <span className="text-neutral-500">(optional)</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="name@business.com"
                className={fieldClass}
              />
            </div>

            <div>
              <label htmlFor="phone" className={labelClass}>
                Phone number
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                placeholder="+232..."
                className={fieldClass}
                required
              />
            </div>
          </div>

          <p className="text-xs text-neutral-400">
            If you add an email, we send the verification code there. Otherwise,
            we send a text to your phone.
          </p>

          <div>
            <label htmlFor="signup-password" className={labelClass}>
              Password
            </label>
            <div className="relative">
              <input
                id="signup-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Create a password"
                className={`${fieldClass} pr-10`}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors hover:text-white"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="signup-confirm" className={labelClass}>
              Confirm password
            </label>
            <div className="relative">
              <input
                id="signup-confirm"
                name="confirm"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                className={`${fieldClass} pr-10`}
                required
              />
              <button
                type="button"
                aria-label={
                  showConfirm ? "Hide confirmation" : "Show confirmation"
                }
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition-colors hover:text-white"
              >
                {showConfirm ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300"
            >
              {error}
            </div>
          )}

          <div id="clerk-captcha" />

          <button disabled={disabled} className={primaryButtonClass}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Creating account..." : "Continue"}
          </button>

          <p className="pt-1 text-center text-xs text-neutral-400">
            Already have an account?{" "}
            <Link
              href={`/sign-in?next=${encodeURIComponent(next)}`}
              className="font-medium text-lime-400 transition-colors hover:text-lime-300"
            >
              Sign in
            </Link>
          </p>
        </form>
      )}

      <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-[#1E312B] pt-4 text-[11px] text-neutral-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        <span>Encrypted POS &amp; Ledger Access</span>
      </div>
    </div>
  );
}
