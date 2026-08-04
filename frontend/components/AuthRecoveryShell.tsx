import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, LockKeyhole, ShieldCheck } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

export default function AuthRecoveryShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F4F0E8] px-4 py-8 dark:bg-[#181714] sm:px-6">
      <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#D9961A]/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-80 w-80 rounded-full bg-[#075A3A]/20 blur-3xl" />

      <div className="absolute right-4 top-4 z-20 sm:right-7 sm:top-7">
        <ThemeToggle compact />
      </div>

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-[#7D6F5A]/20 ring-1 ring-[#DED5C5] dark:bg-[#24221E] dark:shadow-black/25 dark:ring-[#454139] md:grid-cols-[0.82fr_1.18fr]">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-[#075A3A] via-[#064D33] to-[#043D28] p-8 text-white md:flex md:flex-col md:justify-between">
          <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(217,150,26,0.24),transparent_42%),radial-gradient(circle_at_bottom_left,rgba(107,15,43,0.24),transparent_38%)]" />

          <div className="relative">
            <div className="flex h-24 items-center overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-white/20">
              <Image
                src="/iram-logo.png"
                alt="IRAM logo"
                width={1000}
                height={450}
                className="h-full w-full scale-[1.16] object-cover object-center"
              />
            </div>

            <div className="mt-7 inline-flex items-center gap-2 rounded-full border border-[#D9961A]/30 bg-[#D9961A]/10 px-3 py-1.5 text-xs font-bold text-[#F4C25E]">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              Protected account recovery
            </div>

            <h2 className="mt-5 text-2xl font-bold leading-tight">
              Recover access without changing your account permissions.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#E5DDCC]">
              Reset links are private, expire after 60 minutes, and work only once.
            </p>
          </div>

          <div className="relative flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.07] p-4 text-sm text-[#E5DDCC] backdrop-blur">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#D9961A] text-white">
              <LockKeyhole className="h-5 w-5" aria-hidden="true" />
            </span>
            Existing sessions are signed out after a successful reset.
          </div>
        </aside>

        <section className="p-5 sm:p-8 md:p-10">
          <Link
            href="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#075A3A] transition hover:text-[#6B0F2B] dark:text-[#8FC6A8]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to sign in
          </Link>

          <div className="mt-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#D9961A]">
              {eyebrow}
            </p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#252A27] dark:text-[#F4F0E8] sm:text-3xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-6 text-[#766F63] dark:text-[#BDB5A8]">
              {description}
            </p>
          </div>

          <div className="mt-7">{children}</div>
        </section>
      </div>
    </main>
  );
}
