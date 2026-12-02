import { NextApiRequest, NextApiResponse } from 'next'
import RSS from 'rss'

/**
 * 收藏夹 RSS 输出：/api/feed/:id
 * 原来还有一个 pages/api/h.ts 与这里完全重复，已合并到本文件。
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  const { id } = req.query
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.theooo.xyz'

  const feed = new RSS({
    title: 'OpenLink',
    description: 'OpenLink 是一个开源的AI书签管理平台，帮助用户轻松保存、分类和分享网页链接。时常更新一些小玩具,加入我们，共同打造一个高效、安全的链接管理工具！',
    site_url: siteUrl,
    feed_url: `${siteUrl}/api/feed/${id}`,
    language: 'zh-CN',
    generator: 'node',
  })

  try {
    const data = await fetch(`${process.env.NEXT_PUBLIC_NESTJS_API_URL}/UserFavorites/GetUserFavorite/${id}`, {
      mode: 'cors',
      method: 'GET',
    }).then(res => res.json())

    if (data?.card) {
      data.card.forEach((post: any) => {
        feed.item({
          title: post.title,        // 文章名
          guid: post.id,            // 文章 ID
          url: post.url,            // 文章的链接
          description: post.content, // 文章的介绍
          date: new Date(post.createdAt),
          // 没有封面时不要传空 enclosure，否则 RSS 校验不通过
          ...(post.image ? { enclosure: { url: post.image } } : {}),
        })
      })
    }
  } catch (error) {
    console.error('生成 RSS 失败:', error)
  }

  res.setHeader('content-type', 'application/xml; charset=utf-8')
  res.setHeader('cache-control', 'public, max-age=300, s-maxage=600')
  res.status(200).send(feed.xml())
}
