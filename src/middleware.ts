import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { regionForHost, requestHost } from "@/lib/host-region";

import { REGIONS } from "@/lib/regions";

export function middleware(request: NextRequest) {
  if (request.nextUrl.pathname !== "/") return NextResponse.next();
  const host = requestHost(request.headers);
  const region = regionForHost(host);
  if (!region) return NextResponse.next();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto = forwardedProto || request.nextUrl.protocol.replace(":", "") || "https";
  const requestHostHeader = (request.headers.get("x-forwarded-host") || request.headers.get("host") || host).split(",")[0]?.trim() || host;
  const url = new URL(`${proto}://${requestHostHeader}${REGIONS[region].path}`);
  url.search = request.nextUrl.search;
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/"],
};
