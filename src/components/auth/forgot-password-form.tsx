"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSignIn } from "@clerk/nextjs";
import { ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toE164 } from "@/lib/phone";

type Channel = "email" | "phone";

const labelClass = "block text-xs font-medium text-neutral-300 mb-1.5";
const fieldClass =
  "w-full rounded-lg border border-[#243831] bg-[#0D1412] px-3.5 py-3 text-sm text-white placeholder:text-neutral-500 transition-colors focus:border-lime-400 focus:outline-none focus:ring-2 focus:ring-lime-400/20";
const primaryButtonClass =
  "flex w-full items-center justify-center gap-2 rounded-lg bg-lime-400 px-4 py-3 text-sm font-semibold text-[#0B0F0E] transition-colors hover:bg-lime-300 disabled:opacity-50";

export function ForgotPasswordForm() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const [step, setStep] = React.useState<"identify" | "code" | "password">(
    "identify",
  );
  const [channel, setChannel] = React.useState<Channel>("email");
  const [identifier, setIdentifier] = React.useState("");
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

  const resetApi = (ch: Channel) =>
    ch === "email"
      ? signIn.resetPasswordEmailCode
      : signIn.resetPasswordPhoneCode;

  // Errors are logged, not shown, so the screen never reveals whether an account exists.
  async function requestCode(id: string, ch: Channel) {
    const { error: createError } = await signIn.create({
      identifier: id,
    });
    if (createError) {
      console.warn("reset: create failed", createError);
      return;
    }
    const { error: sendError } = await resetApi(ch).sendCode();
    if (sendError) {
      console.warn("reset: send failed", sendError);
      return;
    }
    setCooldown(60);
  }

  async function onIdentify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const raw = String(new FormData(e.currentTarget).get("identifier")).trim();
    const isEmail = raw.includes("@");
    const id = isEmail ? raw : toE164(raw);
    if (!id) {
      setError("Enter a valid email or phone number.");
      return;
    }
    const ch: Channel = isEmail ? "email" : "phone";
    setBusy(true);
    setError(null);
    try {
      await requestCode(id, ch);
      setIdentifier(id);
      setChannel(ch);
      setStep("code");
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
      const { error } = await resetApi(channel).verifyCode({ code });
      if (error) throw error;
      if (signIn.status === "needs_new_password") setStep("password");
      else setError("We couldn't verify that code. Try again.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Invalid code.");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmitPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password"));
    if (password !== String(f.get("confirm"))) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const { error } = await resetApi(channel).submitPassword({
        password,
        signOutOfOtherSessions: true,
      });
      if (error) throw error;
      if (signIn.status === "complete") {
        await signIn.finalize({
          navigate: ({ decorateUrl }) => {
            const url = decorateUrl("/hub");
            if (url.startsWith("http")) window.location.href = url;
            else router.push(url);
          },
        });
      } else {
        router.push("/sign-in");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not set the password.",
      );
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || fetchStatus === "fetching";

  return (
    <div className="w-full max-w-sm rounded-2xl border border-[#1E312B] bg-[#111916] p-7 font-sans shadow-2xl shadow-black/40">
      <div className="mb-6 flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-400 text-sm font-bold text-[#0B0F0E]">
          Z
        </div>
        <span className="text-lg font-semibold tracking-tight text-white">
          Zestry
        </span>
      </div>

      {step === "password" ? (
        <form
          key="forgot-password"
          onSubmit={onSubmitPassword}
          className="space-y-4"
        >
          <div>
            <h1 className="text-xl font-semibold text-white">
              Choose a new password
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              Other active sessions will be signed out after saving.
            </p>
          </div>

          <div>
            <label htmlFor="new-password" className={labelClass}>
              New password
            </label>
            <div className="relative">
              <input
                id="new-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Enter a new password"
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
            <label htmlFor="confirm-password" className={labelClass}>
              Confirm new password
            </label>
            <div className="relative">
              <input
                id="confirm-password"
                name="confirm"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your new password"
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

          <button disabled={disabled} className={primaryButtonClass}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            {busy ? "Saving password..." : "Save password"}
          </button>
        </form>
      ) : step === "code" ? (
        <form key="forgot-code" onSubmit={onVerify} className="space-y-4">
          <div>
            <h1 className="text-xl font-semibold text-white">Enter the code</h1>
            <p className="mt-1 text-sm text-neutral-400">
              If an account exists for{" "}
              <span className="text-neutral-200">{identifier}</span>, we sent a
              code. Check your{" "}
              {channel === "email" ? "email inbox" : "messages"} if it does not
              arrive.
            </p>
          </div>

          <div>
            <label htmlFor="reset-code" className={labelClass}>
              Reset code
            </label>
            <input
              id="reset-code"
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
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
            {busy ? "Verifying..." : "Continue"}
          </button>

          <div className="flex items-center justify-between pt-1 text-xs">
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setStep("identify");
                setError(null);
              }}
              className="inline-flex items-center gap-1 text-neutral-400 transition-colors hover:text-white"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Different email or phone
            </button>

            <button
              type="button"
              disabled={disabled || cooldown > 0}
              onClick={async () => {
                setBusy(true);
                setError(null);
                try {
                  await requestCode(identifier, channel);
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
        <form key="forgot-identify" onSubmit={onIdentify} className="space-y-4">
          <p className="pt-1 text-xs text-neutral-400">
            <Link
              href="/sign-in"
              className="inline-flex gap-1 font-medium text-lime-400 transition-colors hover:text-lime-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to sign in
            </Link>
          </p>

          <div>
            <h1 className="text-xl font-semibold text-white">
              Forgot your password?
            </h1>
            <p className="mt-1 text-sm text-neutral-400">
              Enter the email or phone number you signed up with.
            </p>
          </div>

          <div>
            <label htmlFor="reset-identifier" className={labelClass}>
              Email or phone number
            </label>
            <input
              id="reset-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              placeholder="name@business.com or +232..."
              className={fieldClass}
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
            {busy ? "Sending code..." : "Send code"}
          </button>
        </form>
      )}

      <div className="mt-6 flex items-center justify-center gap-1.5 border-t border-[#1E312B] pt-4 text-[11px] text-neutral-500">
        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
        <span>Encrypted POS &amp; Ledger Access</span>
      </div>
    </div>
  );
}
