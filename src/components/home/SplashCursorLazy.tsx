'use client'

import dynamic from 'next/dynamic'

/**
 * 鼠标流体特效是纯装饰性的 WebGL 动画，延迟加载，避免拖慢首屏。
 * 包一层是因为 server component 里不能直接用 dynamic(..., { ssr: false })。
 */
const SplashCursor = dynamic(() => import('./SplashCursor'), { ssr: false })

export default function SplashCursorLazy() {
  return <SplashCursor />
}
