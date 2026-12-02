/** @type {import('next').NextConfig} */

const nextConfig = {
  experimental: {
    viewTransition: true,
    optimizeCss: true,
    scrollRestoration: true,
  },
  
  // 性能优化
  compress: true,
  
  // 编译优化：生产环境只移除 log/debug，保留 error/warn 便于排障
  compiler: {
    removeConsole:
      process.env.NODE_ENV === 'production'
        ? { exclude: ['error', 'warn'] }
        : false,
  },
  
  webpack: (config, { isServer, dev }) => {
    // 修复构造函数错误
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      net: false,
      tls: false,
    };
    
    // 生产环境优化：把所有 node_modules 打进同一个 vendor chunk 会让缓存失效更快，
    // 这里交给 Next 默认的分包策略，只保留 usedExports。
    if (!isServer && !dev) {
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
    // 图片优化
    formats: ['image/webp', 'image/avif'],
    minimumCacheTTL: 60,
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  
  // 安全头部
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin',
          },
        ],
      },
    ];
  },
 
}


module.exports = nextConfig
