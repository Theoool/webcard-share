import type { Metadata } from 'next'
import Link from 'next/link'
import GradientText from '@/components/GradientText'
import SplashCursorLazy from '@/components/home/SplashCursorLazy'
import LandingSearch from '@/components/home/LandingSearch'

// 首页单独覆盖 title/description，比继承根布局的通用文案更利于搜索展示
export const metadata: Metadata = {
  title: 'OpenLink - 智能书签管理与 AI 摘要工具',
  description:
    '输入网址即可一键提取网页精华，生成 AI 摘要、SEO 优化建议与智能标签，收藏夹可分类整理并一键分享。支持浏览器书签导入导出与语义化搜索。',
  alternates: {
    canonical: '/',
  },
}

export default function Home() {
  return (
    <div>
      <div className="min-h-screen flex items-center justify-center py-20 px-4">
        <SplashCursorLazy />
        <div className="max-w-4xl w-full space-y-12">
          {/* 静态文案留在 server component，保证首屏 HTML 里就有完整内容 */}
          <div className="space-y-6 text-center">
            <h1 className="text-4xl md:text-5xl font-light tracking-tight">
              <GradientText>OpenLink :</GradientText>{' '}
              <span className="block mb-4">智能书签管理与AI摘要工具</span>
            </h1>
            <h2 className="text-2xl md:text-5xl font-light tracking-tight">
              <Link href={'/home'}>
                <GradientText>探索无限可能，重新连接互联网</GradientText>
              </Link>
            </h2>

            <p className="text-lg m-0 md:text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              一键提取网页精华，优化分析
              <span style={{ viewTransitionName: 'markbox' }} className=" text-green-300">书签</span>
              ，整理分类
              <span style={{ viewTransitionName: 'markboxs' }} className=" text-green-300">收藏</span>
              ，与世界分享你的发现
            </p>
            <p className="text-sm h-0.5 m-0 text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
              每天提供二十次的免费请求,进一步体验，请
              <Link href={'/login'} className="text-blue-300 font-bold m-1">登录</Link>
              后设置自己的apikey
            </p>
          </div>

          <LandingSearch />
        </div>
      </div>
    </div>
  )
}
