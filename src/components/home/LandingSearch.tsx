"use client"

import { useState } from "react"
import dynamic from "next/dynamic"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { isURL } from "@/lib/utils"

// 这几个面板只有用户真正输入网址后才会用到，按需加载，
// 避免首屏就下载 markdown 渲染、语法高亮等一大坨依赖。
const panelLoading = () => (
  <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">加载中…</div>
)

const FullscreenPanel = dynamic(
  () => import("@/components/three").then(m => m.FullscreenPanel),
  { ssr: false, loading: panelLoading }
)
const SeoParser = dynamic(() => import("@/components/SeoParser"), { ssr: false, loading: panelLoading })
const Aicard = dynamic(() => import("@/components/AIcomponents/AIcard"), { ssr: false, loading: panelLoading })
const CoverParser = dynamic(() => import("@/components/AIcomponents/CoverParser"), { ssr: false, loading: panelLoading })

type PanelKey = 'ai' | 'seo' | 'clean' | 'cover'

const PANELS: { key: PanelKey; text: string }[] = [
  { key: 'ai', text: '智能卡片' },
  { key: 'seo', text: 'Seo建议' },
  { key: 'clean', text: '纯净模式' },
  { key: 'cover', text: '宣传封面' },
]

const INITIAL_OPEN: Record<PanelKey, boolean> = {
  ai: false,
  seo: false,
  clean: true,
  cover: false,
}

/** 面板内容按需渲染，避免把 JSX 直接塞进 state */
function renderPanel(key: PanelKey, url: string) {
  switch (key) {
    case 'ai':
      return <Aicard url={url} />
    case 'seo':
      return <SeoParser url={url} />
    case 'clean':
      return <Aicard url={url} AI={false} />
    case 'cover':
      return <CoverParser url={url} />
  }
}

/**
 * 落地页的交互区域（输入框 + 面板切换）。
 * 拆成 client component 之后，上方的标题/文案可以留在 server component 里，
 * 直接产出静态 HTML，也不占用客户端 JS。
 */
export default function LandingSearch() {
  const [value, setvalue] = useState('')
  const [show, setshow] = useState(false)
  const [openPanels, setOpenPanels] = useState<Record<PanelKey, boolean>>(INITIAL_OPEN)

  const togglePanel = (key: PanelKey) => {
    // 纯净模式与其他模式互斥
    if (key === 'clean') {
      setOpenPanels({ ai: false, seo: false, clean: true, cover: false })
      return
    }
    setOpenPanels(prev => ({ ...prev, [key]: !prev[key], clean: false }))
  }

  const panels = PANELS.map(({ key, text }) => ({
    text,
    Open: openPanels[key],
    template: renderPanel(key, value),
  }))

  return (
    <div className="relative max-w-2xl mx-auto">
      <Input
        onKeyDown={e => {
          if ((e.code === 'Enter' || e.key === 'Enter') && isURL(value)) {
            setTimeout(() => {
              setshow(true)
            }, 500)
          }
        }}
        onChange={(event) => {
          setvalue(event.target.value)
        }}
        type="text"
        value={value}
        placeholder="输入网址，开始你的发现之旅"
        aria-label="输入要分析的网址"
        className="h-14 text-base w-full rounded-xl border-indigo-100 dark:border-indigo-900 shadow-md transition-all bg-white duration-300 hover:shadow-md focus:ring-2 focus:ring-borderColor
        dark:bg-indigo-950/30 dark:text-gray-100"
      />

      <div className="mt-8 flex flex-wrap justify-between gap-4 md:gap-6">
        {PANELS.map(({ key, text }) => (
          <Button
            key={key}
            variant={openPanels[key] ? 'default' : 'outline'}
            onClick={() => togglePanel(key)}
            className={`px-6 py-2 text-sm font-medium transition-all duration-200 ${openPanels[key] ? 'bg-gradient-to-r from-indigo-500 to-purple-500 text-white hover:from-indigo-600 hover:to-purple-600' : 'hover:bg-gray-50 dark:hover:bg-gray-800'}`}
          >
            {text}
          </Button>
        ))}
      </div>

      <FullscreenPanel
        isOpen={show}
        data={panels}
        url={value}
        onClose={() => {
          setshow(false)
        }}
      />
    </div>
  )
}
