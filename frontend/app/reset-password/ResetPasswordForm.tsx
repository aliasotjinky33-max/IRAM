"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Eye, EyeOff, Loader2, LockKeyhole } from "lucide-react";
import AuthRecoveryShell from "@/components/AuthRecoveryShell";
import { apiRequest } from "@/lib/api";

export default function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const hasValidLink = Boolean(token && email);
  const meetsLength = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);
  const passwordsMatch = password !== "" && password === confirmation;
  const canSubmit =
    hasValidLink && meetsLength && hasLetter && hasNumber && passwordsMatch;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!canSubmit) return;

    setError("");
    setLoading(true);

    try {
      await apiRequest("/reset-password", {
        method: "POST",
        body: JSON.stringify({
          token,
          email,
          password,
          password_confirmation: confirmation,
        }),
      });
      setSuccess(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Your password could not be reset."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthRecoveryShell
      eyebrow="Secure password reset"
      title={success ? "Password updated" : "Create a new password"}
      description={
        success
          ? "Your account is secured with the new password."
          : `Resetting the password for ${email || "your IRAM account"}.`
      }
    >
      {success ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#B9D8C7] bg-[#EEF8F2] p-5 text-[#075A3A]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            <p className="mt-3 font-bold">Password reset successful</p>
            <p className="mt-1 text-sm leading-6 text-[#37644E]">
              Existing login tokens were revoked. Sign in again using your new password.
            </p>
          </div>
          <Link href="/login" className="flex h-12 w-full items-center justify-center rounded-xl bg-[#6B0F2B] px-5 text-sm font-bold text-white shadow-lg shadow-[#6B0F2B]/20 transition hover:bg-[#571023]">
            Continue to sign in
          </Link>
        </div>
      ) : !hasValidLink ? (
        <div className="space-y-5">
          <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-4 text-sm leading-6 text-red-700">
            This reset link is incomplete or invalid. Request a fresh link to continue.
          </div>
          <Link href="/forgot-password" className="flex h-12 w-full items-center justify-center rounded-xl bg-[#6B0F2B] px-5 text-sm font-bold text-white">
            Request a new link
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <PasswordField
            id="new-password"
            label="New password"
            value={password}
            onChange={setPassword}
            show={showPassword}
            onToggle={() => setShowPassword((current) => !current)}
            autoComplete="new-password"
          />

          <PasswordField
            id="confirm-password"
            label="Confirm new password"
            value={confirmation}
            onChange={setConfirmation}
            show={showPassword}
            onToggle={() => setShowPassword((current) => !current)}
            autoComplete="new-password"
          />

          <div className="grid gap-2 rounded-2xl border border-[#E3DCCE] bg-[#FCFAF5] p-4 text-xs sm:grid-cols-2 dark:border-[#514C43] dark:bg-[#2D2A25]">
            <Requirement met={meetsLength}>At least 8 characters</Requirement>
            <Requirement met={hasLetter}>Contains a letter</Requirement>
            <Requirement met={hasNumber}>Contains a number</Requirement>
            <Requirement met={passwordsMatch}>Passwords match</Requirement>
          </div>

          <button
            type="submit"
            disabled={loading || !canSubmit}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6B0F2B] px-5 text-sm font-bold text-white shadow-lg shadow-[#6B0F2B]/20 transition hover:-translate-y-0.5 hover:bg-[#571023] focus:outline-none focus:ring-4 focus:ring-[#D9961A]/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {loading ? "Updating password..." : "Reset password"}
          </button>
        </form>
      )}
    </AuthRecoveryShell>
  );
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  autoComplete,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggle: () => void;
  autoComplete: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-semibold text-[#514D46] dark:text-[#D8D0C4]">
        {label}
      </label>
      <div className="relative mt-2">
        <LockKeyhole className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#A09582]" aria-hidden="true" />
        <input
          id={id}
          type={show ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          required
          className="h-12 w-full rounded-xl border border-[#E3DCCE] bg-[#FCFAF5] pl-12 pr-12 text-base text-[#2D332F] outline-none transition focus:border-[#075A3A] focus:bg-white focus:ring-4 focus:ring-[#E6F2EC] dark:border-[#514C43] dark:bg-[#2D2A25] dark:text-[#F4F0E8] sm:text-sm"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#A09582] transition hover:bg-[#F4F0E8] hover:text-[#075A3A]"
          aria-label={show ? "Hide password" : "Show password"}
        >
          {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}

function Requirement({ met, children }: { met: boolean; children: React.ReactNode }) {
  return (
    <span className={`flex items-center gap-2 ${met ? "text-[#075A3A] dark:text-[#8FC6A8]" : "text-[#8A8173] dark:text-[#AAA195]"}`}>
      <span className={`h-2 w-2 rounded-full ${met ? "bg-[#075A3A]" : "bg-[#C8BFAF]"}`} />
      {children}
    </span>
  );
}
