/** @type {import('next').NextConfig} */
const nextConfig = {
  // Reklam videoları kimlik doğrulamalı aynı-origin medya rotasından akar.
  reactStrictMode: true,
  poweredByHeader: false,
  typescript: { ignoreBuildErrors: false },
  turbopack: {
    root: process.cwd()
  },
  async headers() {
    const isLocalHttp = /^http:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(process.env.NEXT_PUBLIC_APP_URL || "");
    const cspBase = "default-src 'self'; frame-src https://www.youtube-nocookie.com; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; object-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https:; media-src 'self' blob: https:; connect-src 'self' https://ipwho.is https://ipapi.co; font-src 'self' data:";
    const securityHeaders = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "DENY" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(self)" },
      { key: "Content-Security-Policy", value: isLocalHttp ? cspBase : `${cspBase}; upgrade-insecure-requests` }
    ];
    if (process.env.NODE_ENV === "production" && !isLocalHttp) {
      securityHeaders.push({ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" });
    }
    return [{ source: "/(.*)", headers: securityHeaders }];
  }
};

export default nextConfig;
