"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Mail } from "lucide-react";
import AuthRecoveryShell from "@/components/AuthRecoveryShell";
import { apiRequest } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await apiRequest("/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: email.trim() }),
      });
      setSent(true);
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "The reset request could not be completed."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthRecoveryShell
      eyebrow="Account recovery"
      title={sent ? "Check your inbox" : "Forgot your password?"}
      description={
        sent
          ? "For privacy, the same confirmation is shown whether or not an account exists."
          : "Enter your account email and we’ll send a secure, time-limited reset link."
      }
    >
      {sent ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#B9D8C7] bg-[#EEF8F2] p-5 text-[#075A3A]">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            <p className="mt-3 font-bold">Reset instructions requested</p>
            <p className="mt-1 text-sm leading-6 text-[#37644E]">
              If an account exists for <span className="font-semibold">{email}</span>, its reset link is on the way. Check spam or junk folders too.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError("");
            }}
            className="h-12 w-full rounded-xl border border-[#D8CDBB] bg-white px-5 text-sm font-bold text-[#514D46] transition hover:bg-[#F8F5EE] dark:border-[#514C43] dark:bg-[#2D2A25] dark:text-[#E7E0D5]"
          >
            Try another email
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          {error && (
            <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="recovery-email" className="text-sm font-semibold text-[#514D46] dark:text-[#D8D0C4]">
              Email address
            </label>
            <div className="relative mt-2">
              <Mail className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#A09582]" aria-hidden="true" />
              <input
                id="recovery-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
                inputMode="email"
                placeholder="name@example.com"
                required
                className="h-12 w-full rounded-xl border border-[#E3DCCE] bg-[#FCFAF5] pl-12 pr-4 text-base text-[#2D332F] outline-none transition placeholder:text-[#A09582] focus:border-[#075A3A] focus:bg-white focus:ring-4 focus:ring-[#E6F2EC] dark:border-[#514C43] dark:bg-[#2D2A25] dark:text-[#F4F0E8] sm:text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !email.trim()}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#6B0F2B] px-5 text-sm font-bold text-white shadow-lg shadow-[#6B0F2B]/20 transition hover:-translate-y-0.5 hover:bg-[#571023] focus:outline-none focus:ring-4 focus:ring-[#D9961A]/30 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {loading ? "Sending reset link..." : "Send reset link"}
          </button>

          <p className="text-center text-xs leading-5 text-[#8A8173] dark:text-[#AAA195]">
            Remembered it? <Link href="/login" className="font-semibold text-[#075A3A] dark:text-[#8FC6A8]">Sign in instead</Link>
          </p>
        </form>
      )}
    </AuthRecoveryShell>
  );
}
