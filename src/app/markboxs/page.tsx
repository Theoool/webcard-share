'use client'
import { motion } from 'framer-motion';
import { useSession } from "next-auth/react";
import { useQuery } from "@tanstack/react-query";
import { useState, useCallback, memo } from 'react';

import MarkBooksBox from '@/components/MarkBooksBox';
import HeaderBox from '@/components/boxheader';

// 类型定义
interface UserFavorite {
  id: string;
  title: string;
  isPublic: boolean;
  card: any[];
  primaryUser: any;
}

const MyFavorites = memo(() => {
  const { data: session } = useSession();
  const { data, error, isLoading } = useQuery<UserFavorite[]>({
    queryKey: ['/UserFavorites/getuserall'],
    staleTime: 5 * 60 * 1000,
    enabled: !!session,
  });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  // 优化点击处理函数
  const handleItemClick = useCallback((id: string) => {
    setExpandedId(expandedId === id ? null : id);
  }, [expandedId]);
  if (isLoading) return <div className="w-full h-auto p-10">加载中...</div>;
  if (error) return <div className="w-full h-auto p-10">错误: {JSON.stringify(error)}</div>;
  return (
   <div>
     <HeaderBox></HeaderBox>
    <div className="w-full h-auto  md:p-10 p-2 relative">
   
      <div    className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3  gap-6">
        {data&&data.map((meta) => (
        //  <ViewTransitions >
            <motion.div
            style={{'viewTransitionName':`${meta.id}`}}
            key={meta.id}
            onClick={() => handleItemClick(meta.id)}
            whileHover={{ scale: 1.03 }}
            transition={{ duration: 0.2 }}
          > 
           <MarkBooksBox 
           isopen={meta.isPublic}
           card={meta.card} title={meta.title} id={meta.id} user={meta.primaryUser}></MarkBooksBox>
          </motion.div>
        //  </ViewTransitions>
        ))}
      </div>
    </div>
    </div>
  );
});

MyFavorites.displayName = 'MyFavorites';

export default MyFavorites;
