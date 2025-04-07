/** @type {import('next').NextConfig} */

import { webpack } from "webpack";

const nextConfig = {
  experimental: {
    viewTransition: true,
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.optimization.usedExports = true;
    }
    return config;
  },
 
  
  async rewrites() {
    return [
      {
        source: '/rss',
        destination: '/feed.xml',
      },
      {
        source: '/rss.xml',
        destination: '/feed.xml',
      },
      {
        source: '/feed',
        destination: '/feed.xml',
      },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'lh3.googleusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
      },
      {
        protocol: 'https',
        hostname: 'github.com',
      },
      {
        protocol: 'https',
        hostname: 'image.pollinations.ai',
      }
    ],
  },
 
}


module.exports = nextConfig
