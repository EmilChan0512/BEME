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
          <section className={styles.feed} aria-label="通讯动态">
            <div className={styles.column}>
              <PostCard post={leadPost} />
            </div>
            <div className={styles.column}>
              {laterPosts.map((post) => <PostCard key={post.id} post={post} />)}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
