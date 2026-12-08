import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/session-cookie";

// Filtro rápido: sin cookie no hay sesión. La comprobación real la hace cada página y cada acción.
export function proxy(request: NextRequest) {
  if (request.cookies.has(SESSION_COOKIE)) return NextResponse.next();
  const login = new URL("/login", request.url);
  login.searchParams.set("volver", request.nextUrl.pathname + request.nextUrl.search);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/dashboard/:path*", "/transactions/:path*", "/accounts/:path*", "/budgets/:path*", "/reports/:path*", "/categories/:path*"],
};
