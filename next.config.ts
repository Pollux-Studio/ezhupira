import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // 75 is the default; 95 is for line art that shows compression softness (the cover
    // illustration on /parai-isai-kalaignan).
    qualities: [75, 95],
  },
  // Google sign-in runs through Firebase's helper pages. Serving them from our own domain lets
  // Google say "continue to ezhupira.in" (once authDomain in lib/firebase.ts is ezhupira.in).
  async rewrites() {
    return [
      { source: "/__/auth/:path*", destination: "https://ezhupira.firebaseapp.com/__/auth/:path*" },
      { source: "/__/firebase/:path*", destination: "https://ezhupira.firebaseapp.com/__/firebase/:path*" },
    ];
  },
  async redirects() {
    return [
      // The announcement page's first address.
      { source: "/kalaimagal", destination: "/parai-isai-kalaignan", permanent: true },
      // The upcoming book's page is its announcement page (its checkout stays at /books/…/preorder).
      { source: "/books/parai-isai-kalaignan", destination: "/parai-isai-kalaignan", permanent: false },
    ];
  },
};

export default nextConfig;
