import { NextResponse, type NextRequest } from "next/server";

// From the release moment the announcement page sends readers to the book's details page. Runs on
// every request, so it switches at that exact second.
// No "@/..." imports here: the admin app's build also picks this file up and can't resolve them.
// Keep in step with RELEASE_AT in lib/release.ts (and the release date in the admin).
const RELEASE_AT = Date.parse("2027-01-01T08:00:00+05:30");

export function proxy(request: NextRequest) {
  if (Date.now() < RELEASE_AT) return NextResponse.next();
  return NextResponse.redirect(new URL("/books/parai-isai-kalaignan", request.url), 307);
}

export const config = {
  matcher: "/parai-isai-kalaignan",
};
