import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// Routes that don't require authentication
const PUBLIC_ROUTES = ["/login", "/register", "/auth/callback", "/forgot-password", "/reset-password"];
// Routes for users who are not approved yet
const PENDING_ROUTES = ["/pending-approval"];
// Routes for when app is disabled
const DISABLED_ROUTES = ["/app-disabled"];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Instant bypass for public routes (login, forgot-password, etc.)
  // Avoids unnecessary network calls and 28-second hangs
  if (PUBLIC_ROUTES.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  // 2. Fast check: If there is no Supabase auth token cookie at all, user is not logged in.
  // Immediately redirect to /login in <1ms without blocking on remote network calls.
  const cookies = request.cookies.getAll();
  const hasAuthCookie = cookies.some(
    (c) =>
      c.name.startsWith("sb-") &&
      (c.name.includes("-auth-token") || c.name.includes("token"))
  );

  if (!hasAuthCookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 3. Allow pending and disabled routes (they have their own layout)
  if (
    PENDING_ROUTES.some((route) => pathname.startsWith(route)) ||
    DISABLED_ROUTES.some((route) => pathname.startsWith(route))
  ) {
    const { supabaseResponse } = await updateSession(request);
    return supabaseResponse;
  }

  // --- Layer 1: Session Check ---
  const { supabase, user, supabaseResponse } = await updateSession(request);

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // --- Layer 2 & 3: Run Approval and Kill Switch checks concurrently ---
  const [profileRes, settingsRes] = await Promise.all([
    supabase
      .from("profiles")
      .select("is_approved, role")
      .eq("id", user.id)
      .single(),
    supabase
      .from("accountant_settings")
      .select("is_app_active")
      .limit(1)
      .maybeSingle(),
  ]);

  const profile = profileRes.data;
  const settings = settingsRes.data;

  if (!profile || !profile.is_approved) {
    const url = request.nextUrl.clone();
    url.pathname = "/pending-approval";
    return NextResponse.redirect(url);
  }

  if (settings && !settings.is_app_active) {
    // Super admin can bypass the kill switch
    if (profile.role !== "super_admin") {
      const url = request.nextUrl.clone();
      url.pathname = "/app-disabled";
      return NextResponse.redirect(url);
    }
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (images, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
