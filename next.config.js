/** @type {import('next').NextConfig} */
const nextConfig = {
  // Required for minimal Docker image
  output: "standalone",

  // Allows the app to be served from a subdirectory if needed
  // e.g. https://tools.checkalt.internal/prompt-coach
  // basePath: '/prompt-coach',

  // Security headers for internal deployment
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options",        value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options",  value: "nosniff" },
          { key: "Referrer-Policy",         value: "strict-origin-when-cross-origin" },
          { key: "X-XSS-Protection",        value: "1; mode=block" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
