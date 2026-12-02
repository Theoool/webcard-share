'use client'
import { useInfiniteQuery } from "@tanstack/react-query";
import { BookMark } from '@/components/BookMark';
import { useInView } from 'react-intersection-observer';
import { useEffect, useState, useRef, useCallback, memo } from 'react';
import { Search, ArrowUpCircle } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { apiFetch } from "@/lib/api";

// 类型定义
interface CardMeta {
  id: string;
  title: string;
  url: string;
  content: string;
  tags: string[];
  image?: string;
  UserFavoriteId?: string;
  createdAt: string;
  updatedAt: string;
}

interface PageData {
  data: CardMeta[];
  meta: {
    hasMore: boolean;
    page: number;
  };
}

const MyFavorites = memo(() => {
  const pageSize = 12;
  const { ref, inView } = useInView();
  const router = useRouter();
  const [textIndex, setTextIndex] = useState(0);
  const searchTexts = ["读一些技术文章", "关于AI的一些应用","找一些有趣的网站"];
  const [showScrollTop, setShowScrollTop] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTextIndex((prevIndex) => (prevIndex + 1) % searchTexts.length);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // 优化查询函数
  const queryFn = useCallback(async ({ pageParam = 1 }) => {
    const res = await apiFetch(`/cards/new?page=${pageParam}&pageSize=${pageSize}&orderBy=createdAt&order=desc`);
    if (!res.ok) throw new Error('网络请求失败');
    return res.json();
  }, [pageSize]);

  const { data, error, isLoading, fetchNextPage, hasNextPage, isFetchingNextPage, refetch } = useInfiniteQuery<PageData>({
    queryKey: ['/cards/new'],
    queryFn,
    getNextPageParam: (lastPage) => lastPage.meta.hasMore ? lastPage.meta.page + 1 : undefined,
    staleTime: 5 * 60 * 1000,
  });

  useEffect(() => {
    if (inView && hasNextPage && !isFetchingNextPage) {
      fetchNextPage();
    }
  }, [inView, hasNextPage, isFetchingNextPage, fetchNextPage]);

  // 优化滚动处理函数
  const handleScroll = useCallback(() => {
    if (window.scrollY > 350) {
      setShowScrollTop(true);
    } else {
      setShowScrollTop(false);
    }
  }, []);

  // 监听滚动事件，控制返回顶部按钮的显示
  useEffect(() => {
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  // 广场展示的是公开数据，删除操作交由详情页处理
  const handleDelete = useCallback((_id: string) => {}, []);

  // 优化搜索按钮点击
  const handleSearchClick = useCallback(() => {
    router.push('/home/semantic-search');
  }, [router]);

  // 返回顶部并刷新数据
  const handleScrollTopAndRefresh = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    // 滚动完成后刷新数据
    setTimeout(() => {
      refetch();
    }, 300);
  }, [refetch]);

  if (isLoading) return <div className="w-full h-auto p-10">加载中...</div>;
  if (error) return <div className="w-full h-auto p-10">错误:刷新重试</div>;

  return (
    <div className="w-full h-auto md:p-10 p-2 relative" ref={containerRef}>
      <div className="flex justify-center mb-6" >
        <motion.button
          onClick={handleSearchClick}
          className="flex items-center gap-2 px-6 py-3 rounded-full bg-white dark:bg-gray-900/10 text-black dark:text-white border border-gray-200 dark:border-gray-700 shadow-md hover:shadow-lg transition-all duration-300"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.98 }}
        >

          <Search className="w-4 h-4"  style={{'viewTransitionName':`sarch`}} />
          <AnimatePresence mode="wait">
            <motion.span
              key={textIndex}
              initial={{ y: 10, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -10, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="font-medium"
            >
              {searchTexts[textIndex]}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {data?.pages.map((page) =>
          page.data.map((meta, index) => (
            <BookMark key={meta.id || index} meta={meta} onDelete={handleDelete} />
          ))
        )}
      </div>
      <div ref={ref} className="w-full h-20 flex items-center justify-center">
        {isFetchingNextPage && <div>加载更多...</div>}
      </div>

      {/* 返回顶部并刷新按钮 */}
      <AnimatePresence>
        {showScrollTop && (
          <motion.button
            onClick={handleScrollTopAndRefresh}
            className="fixed bottom-6 right-6 z-50 p-3 rounded-full bg-white dark:bg-gray-800 text-black dark:text-white border border-gray-200 dark:border-gray-700 shadow-lg flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
          >
            <div className="relative">
              <ArrowUpCircle className="w-6 h-6" />
              {/* <RefreshCw className="w-3 h-3 absolute -top-1 -right-1 text-blue-500" /> */}
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
});

MyFavorites.displayName = 'MyFavorites';

export default MyFavorites;