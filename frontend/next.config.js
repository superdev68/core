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
      "cdn.sanity.io",
      "salt.tikicdn.com",
      "down-vn.img.susercontent.com",
      "cf.shopee.vn",
      "cdn.tgdd.vn",
      "fptshop.com.vn",
      "cellphones.com.vn",
      "lh3.googleusercontent.com",
      "i.imgur.com",
    ],
  },
};

module.exports = nextConfig;
