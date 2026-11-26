const buffer = require("buffer");
if (!buffer.SlowBuffer) {
  buffer.SlowBuffer = buffer.Buffer;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  trailingSlash: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    domains: [
      "localhost",
      "127.0.0.1",
      "banmacbook.com",
      "admin.banmacbook.com",
      "images.unsplash.com",
      "placehold.co",
    ],
  },
};

module.exports = nextConfig;
