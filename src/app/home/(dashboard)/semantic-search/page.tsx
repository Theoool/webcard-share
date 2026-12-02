'use client'
import { useState, useEffect, useCallback, memo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookMark } from '@/components/BookMark';
import { Search } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { apiFetch } from "@/lib/api";

// 类型定义
interface SearchDocument {
  id: string;
  title: string;
  url: string;
  content: string;
  tags?: string[];
  image?: string;
}

interface SearchHit {
  document: SearchDocument;
  similarity_tag?: string;
}

interface SearchResult {
  hits: SearchHit[];
  found: number;
  search_time_ms?: number;
}

// 本地缓存搜索结果，减少API调用（简单的 LRU：命中后重新插入，淘汰最久未使用的）
const searchCache = new Map<string, SearchResult>();
const MAX_QUERY_LENGTH = 100; // 限制查询长度
const MAX_CACHE_SIZE = 50;

const fetchSearchResults = async (searchTerm: string): Promise<SearchResult> => {
  if (!searchTerm) return { hits: [], found: 0 };

  // 截断过长的查询
  const trimmedSearchTerm = searchTerm.slice(0, MAX_QUERY_LENGTH);

  // 检查缓存中是否有结果
  const cacheKey = trimmedSearchTerm.toLowerCase().trim();
  const cached = searchCache.get(cacheKey);
  if (cached) {
    // 命中后移到队尾，避免被优先淘汰
    searchCache.delete(cacheKey);
    searchCache.set(cacheKey, cached);
    return cached;
  }

  // 发起API请求
  const response = await apiFetch(
    `/search/cards/semantic?query=${encodeURIComponent(trimmedSearchTerm)}`
  );
  if (!response.ok) throw new Error('搜索失败');
  const data: SearchResult = await response.json();

  // 存入缓存
  searchCache.set(cacheKey, data);

  // 限制缓存大小，防止内存泄漏
  if (searchCache.size > MAX_CACHE_SIZE) {
    const oldestKey = searchCache.keys().next().value;
    if (oldestKey) searchCache.delete(oldestKey);
  }

  return data;
};

function useDebounce(value: string, delay: number): string {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debouncedValue;
}

const SearchComponent = memo(() => {
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearchTerm = useDebounce(searchTerm, 500);
  const router = useRouter();
  // 优化查询策略，增加staleTime和cacheTime减少请求次数
  const { data, isLoading, error } = useQuery({
    queryKey: ['search', debouncedSearchTerm],
    queryFn: () => fetchSearchResults(debouncedSearchTerm),
    enabled: !!debouncedSearchTerm && debouncedSearchTerm.trim().length >= 2, // 至少2个字符才触发搜索
    staleTime: 5 * 60 * 1000, // 5分钟内不重新获取数据
    cacheTime: 10 * 60 * 1000, // 10分钟内缓存数据
  });

  const hits = data?.hits ?? [];
  const found = data?.found ?? 0;
  const searchTime = data?.search_time_ms;

  // 清除输入框内容的处理函数
  const handleClearSearch = useCallback(() => {
    setSearchTerm('');
  }, []);

  // 优化删除处理函数
  const handleDelete = useCallback((_id: string) => {
    // 搜索结果不是用户自己的数据，这里不做删除，仅保留回调以复用 BookMark 组件
  }, []);

  // 优化返回按钮处理
  const handleGoBack = useCallback(() => {
    router.back();
  }, [router]);

  return (
    <div className="w-full h-auto md:p-10 p-4 relative">
      <div className="max-w-3xl mx-auto mb-8">
       <h1 onClick={handleGoBack} className="text-2xl font-semibold mb-6 text-center dark:text-gray-100 cursor-pointer hover:text-blue-600 transition-colors">语义话搜索|网页书签</h1>
       
        <div className="relative">
          <div  className="flex items-center border dark:border-gray-700 rounded-full bg-white dark:bg-gray-900/10 px-4 py-2 shadow-sm focus-within:ring-2 
          focus-within:ring-[#3c3a52] focus-within:border-transparent transition-all duration-200">
            <Search style={{'viewTransitionName':`sarch`}}  className="w-5 h-5 text-gray-400 mr-2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="输入搜索内容..."
              className="flex-1 bg-transparent border-none outline-none text-gray-800 dark:text-gray-200 placeholder-gray-400"
            />
            {searchTerm && (
              <button
                onClick={handleClearSearch}
                className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
              >
                ×
              </button>
            )}
          </div>
          {debouncedSearchTerm && debouncedSearchTerm.length < 2 && (
            <p className="text-xs text-gray-500 mt-2 ml-2">请至少输入2个字符</p>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {isLoading && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {[...Array(6)].map((_, i) => (
              <div key={i} className="border dark:border-[#27272a] rounded-lg p-4 shadow-md">
                <div className="flex items-center gap-3 mb-3">
                  <Skeleton className="w-8 h-8 rounded-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
                <Skeleton className="h-20 w-full mb-3" />
                <div className="flex gap-2">
                  <Skeleton className="h-5 w-16" />
                  <Skeleton className="h-5 w-16" />
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {error ? (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto p-4 bg-red-50 dark:bg-red-900/10 rounded-lg text-red-500 text-center"
          >
            <p>搜索出错，请稍后重试</p>
          </motion.div>
        ) : null}

        {!isLoading && !error && hits.length === 0 && debouncedSearchTerm && debouncedSearchTerm.length >= 2 && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-3xl mx-auto p-6 text-center text-gray-500 dark:text-gray-400"
          >
            <p>没有找到相关结果</p>
          </motion.div>
        )}

        {!isLoading && !error && hits.length > 0 && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-5xl mx-auto"
          >
            <div className="mb-4 text-sm text-gray-500 dark:text-gray-400">
              找到 {found} 个结果{searchTime ? ` (用时 ${searchTime}ms)` : ''}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
              {hits.map((hit, index) => {
                const meta = {
                  id: hit.document.id,
                  title: hit.document.title,
                  url: hit.document.url,
                  content: hit.document.content,
                  tags: hit.document.tags || [],
                  image: hit.document.image,
                  UserFavoriteId: '',
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString()
                };
                
                return (
                  <motion.div
                    key={meta.id || index}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="relative"
                  >
                    {hit.similarity_tag && (
                      <div className="absolute -top-2 -right-2  z-10">
                        <Badge 
                          className={`${hit.similarity_tag === '高相关' ? 'bg-green-500' : hit.similarity_tag === '中相关' ? 'bg-yellow-500' : 'bg-blue-500'} rounded-full text-white`}
                        >
                          {hit.similarity_tag}
                        </Badge>
                      </div>
                    )}
                    <BookMark meta={meta} onDelete={handleDelete} />
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
});

SearchComponent.displayName = 'SearchComponent';

export default SearchComponent;
