'use client'

import dynamic from 'next/dynamic'

/**
 * 网页生成工具依赖 pdfjs 和代码高亮库，体积较大。
 * 这里做按需加载，避免一进 /Theo 就下载几百 KB 的 JS。
 */
const UploadPage = dynamic(() => import('./Html').then(m => m.UploadPage), {
  ssr: false,
  loading: () => (
    <div className="p-8 text-center text-sm text-gray-500 dark:text-gray-400">
      工具加载中…
    </div>
  ),
})

export default function UploadPageLazy() {
  return <UploadPage />
}
