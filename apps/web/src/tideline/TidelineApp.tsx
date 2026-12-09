import { useRef, useState } from 'react';
import { ChannelHeader } from './ChannelHeader';
import { FeedFilter, type Filter } from './FeedFilter';
import { PostCard } from './PostCard';
import { posts } from './posts';
import { useDragScroll } from './useDragScroll';
import { usePostLikes } from './usePostLikes';
import { useStageMotion } from './useStageMotion';
import styles from './TidelineApp.module.css';

export function TidelineApp() {
  const dragScroll = useDragScroll();
  const motion = useStageMotion();
  const { likedIds, toggleLike } = usePostLikes();
  const [filter, setFilter] = useState<Filter>('all');
  const viewport = useRef<HTMLElement>(null);
  const visiblePosts = filter === 'liked' ? posts.filter((post) => likedIds.has(post.id)) : posts;

  function changeFilter(next: Filter) {
    if (next === filter) return;
    setFilter(next);
    if (viewport.current) viewport.current.scrollTop = 0;
  }

  return (
    <div className={styles.shell} onPointerMove={motion.movePointer} onPointerLeave={motion.resetPointer}>
      <div className={styles.scene} ref={motion.sceneRef} aria-hidden="true">
        <div className={styles.gridPlane} />
        <div className={styles.chartPlane} />
      </div>
      <main
        ref={viewport}
        className={styles.viewport}
        tabIndex={0}
        aria-labelledby="channel-title"
        onScroll={motion.updateScroll}
        {...dragScroll}
      >
        <div className={styles.desk}>
          <ChannelHeader />
          <section className={styles.feed} aria-label="通讯动态">
            {visiblePosts.length > 0 ? (
              [visiblePosts.slice(0, 1), visiblePosts.slice(1)].map((column, index) => (
                <div className={styles.column} key={index}>
                  {column.map((post) => (
                    <PostCard key={post.id} post={post} liked={likedIds.has(post.id)} onToggleLike={toggleLike} />
                  ))}
                </div>
              ))
            ) : (
              <p className={styles.empty} role="status">还没有点赞的通讯</p>
            )}
          </section>
        </div>
      </main>
      <FeedFilter filter={filter} onChange={changeFilter} />
    </div>
  );
}
