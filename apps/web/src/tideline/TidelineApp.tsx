import { Archive, GripVertical } from 'lucide-react';
import { ChannelHeader, TitleBar } from './ChannelHeader';
import { PostCard } from './PostCard';
import { posts } from './posts';
import { useDragScroll } from './useDragScroll';
import styles from './TidelineApp.module.css';

export function TidelineApp() {
  const dragScroll = useDragScroll();
  const [leadPost, ...laterPosts] = posts;

  return (
    <div className={styles.shell}>
      <TitleBar />
      <main className={styles.viewport} tabIndex={0} aria-labelledby="channel-title" {...dragScroll}>
        <div className={styles.desk}>
          <ChannelHeader />
          <section className={styles.archive} aria-labelledby="archive-title">
            <header className={styles.rail}>
              <h2 id="archive-title">
                <Archive size={17} aria-hidden="true" />
                全部通讯
              </h2>
              <p>{posts.length} 条通讯</p>
            </header>
            <div className={styles.feed}>
              <div className={styles.column}>
                <PostCard post={leadPost} />
              </div>
              <div className={styles.column}>
                {laterPosts.map((post) => <PostCard key={post.id} post={post} />)}
              </div>
              <p className={styles.end}>已显示全部通讯</p>
            </div>
          </section>
        </div>
      </main>
      <div className={styles.dragHint} aria-hidden="true">
        <GripVertical size={15} /> 拖动图片浏览
      </div>
    </div>
  );
}
