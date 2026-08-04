import { NextRequest, NextResponse } from "next/server";

const LARAVEL_URL =
  process.env.LARAVEL_INTERNAL_URL || "http://127.0.0.1/iram-api";

export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("id");
  const hash = request.nextUrl.searchParams.get("hash");
  const expires = request.nextUrl.searchParams.get("expires");
  const signature = request.nextUrl.searchParams.get("signature");

  if (!id || !hash || !expires || !signature) {
    return redirectToResult(
      request,
      "error",
      "This verification link is incomplete. Please request a new one."
    );
  }

  const query = new URLSearchParams({ expires, signature });
  const verificationUrl =
    `${LARAVEL_URL}/api/email/verify/` +
    `${encodeURIComponent(id)}/${encodeURIComponent(hash)}?${query}`;

  try {
    const response = await fetch(verificationUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
    const data = (await response.json().catch(() => null)) as
      | { message?: string }
      | null;

    if (!response.ok) {
      return redirectToResult(
        request,
        "error",
        data?.message || "This verification link is invalid or has expired."
      );
    }

    return redirectToResult(
      request,
      "verified",
      data?.message || "Your email address has been verified successfully."
    );
  } catch {
    return redirectToResult(
      request,
      "error",
      "IRAM could not reach the verification service. Please try again."
    );
  }
}

function redirectToResult(
  request: NextRequest,
  result: "verified" | "error",
  message: string
) {
  const host =
    request.headers.get("x-forwarded-host") || request.headers.get("host");
  const protocol =
    request.headers.get("x-forwarded-proto") || request.nextUrl.protocol.slice(0, -1);
  const redirectBase = host ? `${protocol}://${host}` : request.url;
  const redirectUrl = new URL("/verify-email", redirectBase);
  redirectUrl.searchParams.set("result", result);
  redirectUrl.searchParams.set("message", message);

  return NextResponse.redirect(redirectUrl);
}
