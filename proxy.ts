import { NextResponse, type NextRequest } from "next/server";
import { RELEASE_AT } from "@/lib/release";

// From the release moment (1 January 2027, 8:00 AM IST) the announcement page sends readers to the
// book's details page. Runs on every request, so it switches at that exact second. If the release
// date changes in the admin, change RELEASE_AT in lib/release.ts too.
export function proxy(request: NextRequest) {
  if (Date.now() < RELEASE_AT.getTime()) return NextResponse.next();
  return NextResponse.redirect(new URL("/books/parai-isai-kalaignan", request.url), 307);
}

export const config = {
  matcher: "/parai-isai-kalaignan",
};
