/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [
      // The only external image host the app actually references (the default dish photo).
      // This used to be '**' (any host at all), which lets anyone pass an arbitrary URL to
      // Next's image optimizer and make this server fetch it on their behalf — a classic SSRF
      // vector against internal/private addresses. Menu item photos in the dashboard render as
      // plain <img>, not next/image, so narrowing this does not affect that feature.
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // Stops the browser guessing a response's content type from its content instead of
          // its declared Content-Type — a classic route to tricking a browser into running a
          // file (e.g. an uploaded image) as something it is not.
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          // Nothing in this app is meant to be embedded in another site's iframe (that would
          // enable clickjacking against the POS, settings, and admin panel).
          { key: 'X-Frame-Options', value: 'DENY' },
          // Full URLs (which can carry order ids, outlet ids, etc. in the path) are not sent
          // to other sites on outbound navigation; only the origin is, and only cross-origin.
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          // HTTPS only, including subdomains. Vercel already serves this app over HTTPS only;
          // this tells browsers to enforce it themselves for two years, even on a typo'd link.
          { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
          // Disable browser features this app does not use. bluetooth and usb are left enabled
          // for this origin — they are how the thermal printer pairing in Settings works.
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=(), bluetooth=(self), usb=(self)',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
