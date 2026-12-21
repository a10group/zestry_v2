"use client";

import { useSignIn } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import React from "react";
import Link from "next/link";
import { Eye, EyeOff, Loader2, ShieldCheck, ArrowLeft } from "lucide-react";
import { toE164 } from "@/lib/phone";

type Channel = "email" | "phone";

const labelClass = "block text-xs font-medium text-neutral-300 mb-1.5";
const fieldClass =
  "w-full rounded-lg border border-[#243831] bg-[#0D1412] px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20";

export function SignInForm({ next = "/hub" }: { next?: string }) {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const [step, setStep] = React.useState<"credentials" | "verify">(
    "credentials",
  );
  const [channel, setChannel] = React.useState<Channel>("email");
  const [showPassword, setShowPassword] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function finish() {
    await signIn.finalize({
      navigate: ({ decorateUrl }) => {
        const url = decorateUrl(next);
        if (url.startsWith("http")) window.location.href = url;
        else router.push(url);
      },
    });
  }

  async function sendVerification(ch: Channel) {
    const { error } =
      ch === "email"
        ? await signIn.mfa.sendEmailCode()
        : await signIn.mfa.sendPhoneCode();

    if (error) throw error;
    setCooldown(60);
  }

  async function onSubmit(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    const f = new FormData(e.currentTarget);
    const identifier = String(f.get("identifier")).trim();
    const password = String(f.get("password"));
    const isEmail = identifier.includes("@");

    let phone: string | null = null;
    if (!isEmail) {
      phone = toE164(identifier);
      if (!phone) {
        setError("Enter a valid email or phone number.");
        return;
      }
    }

    setBusy(true);
    setError(null);
    try {
      const { error } = await signIn.password(
        isEmail
          ? { emailAddress: identifier, password }
          : { phoneNumber: phone!, password },
      );
      if (error) throw error;

      if (signIn.status === "complete") {
        await finish();
      } else if (signIn.status === "needs_client_trust") {
        const has = (s: string) =>
          signIn.supportedSecondFactors?.some((x) => x.strategy === s);

        const ch: Channel = isEmail
          ? has("email_code")
            ? "email"
            : "phone"
          : has("phone_code")
            ? "phone"
            : "email";

        // Bug fix #2: stop execution if no supported verification channel is available
        if (!has(ch === "email" ? "email_code" : "phone_code")) {
          setError("We can't verify this device yet. Please contact support.");
          return;
        }

        setChannel(ch);
        await sendVerification(ch);
        setStep("verify");
      } else {
        setError("Sign-in needs another step that isn't supported.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }

  async function onVerify(e: React.SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);

    try {
      const code = String(new FormData(e.currentTarget).get("code")).trim();
      const { error } =
        channel === "email"
          ? await signIn.mfa.verifyEmailCode({ code })
          : await signIn.mfa.verifyPhoneCode({ code });
      if (error) throw error;

      if (signIn.status === "complete") await finish();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Invalid code.");
    } finally {
      setBusy(false);
      // Bug fix #1: do NOT reset step to "credentials" here so users can retry on error
    }
  }

  const disabled = busy || fetchStatus === "fetching";

  return (
    <div className="w-full max-w-sm rounded-2xl border border-[#1E312B] bg-[#111916] p-7 shadow-2xl shadow-black/40 font-sans">
      {/* Minimal Zestry Wordmark */}
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-[#0B0F0E] font-bold text-sm">
          Z
        </div>
        <span className="text-lg font-semibold tracking-tight text-white">
          Zestry
        </span>
      </div>

      {step === "verify" ? (
        <form key="verify-form" onSubmit={onVerify} className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-white">
              Verify this device
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              We sent a 6-digit code to your{" "}
              <span className="text-neutral-200">
                {channel === "email" ? "email" : "phone"}
              </span>
              .
            </p>
          </div>

          <div>
            <label htmlFor="code" className={labelClass}>
              Verification code
            </label>
            <input
              key="verify-code"
              id="code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="000000"
              className={`${fieldClass} tracking-[0.25em] text-center text-base font-medium`}
              autoFocus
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

          <button
            disabled={disabled}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-3 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Verifying..." : "Verify device"}
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setError(null);
                setStep("credentials");
              }}
              className="inline-flex items-center gap-1 text-neutral-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </button>

            <button
              type="button"
              disabled={disabled || cooldown > 0}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await sendVerification(channel);
                } catch {
                  setError("Could not resend the code.");
                } finally {
                  setBusy(false);
                }
              }}
              className="text-lime-400 hover:text-lime-300 disabled:text-neutral-500 transition-colors"
            >
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
            </button>
          </div>
        </form>
      ) : (
        <form key="credentials-form" onSubmit={onSubmit} className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-white">Welcome back</h1>
            <p className="mt-1 text-sm text-neutral-400">
              Sign in to your Zestry workspace.
            </p>
          </div>

          <div>
            <label htmlFor="identifier" className={labelClass}>
              Email or phone number
            </label>
            <input
              id="identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="name@business.com or +232..."
              className={fieldClass}
              required
            />
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="password"
                className="text-xs font-medium text-neutral-300"
              >
                Password
              </label>
              <Link
                href="/forgot-password"
                className="text-xs text-lime-400 hover:text-lime-300 transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                className={`${fieldClass} pr-10`}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white transition-colors"
              >
                {showPassword ? (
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

          <button
            disabled={disabled}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-3 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300 disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Signing in..." : "Sign in"}
          </button>

          <p className="pt-1 text-center text-xs text-neutral-400">
            New to Zestry?{" "}
            <Link
              href={`/sign-up?next=${encodeURIComponent(next)}`}
              className="font-medium text-lime-400 hover:text-lime-300 transition-colors"
            >
              Create an account
            </Link>
          </p>
        </form>
      )}

      {/* Subtle Trust Footer */}
      <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-[#1E312B] pt-4 text-[11px] text-neutral-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        <span>Encrypted POS &amp; Ledger Access</span>
      </div>
    </div>
  );
}
