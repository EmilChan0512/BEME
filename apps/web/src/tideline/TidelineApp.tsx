import { ChannelHeader } from './ChannelHeader';
import { PostCard } from './PostCard';
import { posts } from './posts';
import { useDragScroll } from './useDragScroll';
import { useStageMotion } from './useStageMotion';
import styles from './TidelineApp.module.css';

export function TidelineApp() {
  const dragScroll = useDragScroll();
  const motion = useStageMotion();
  const [leadPost, ...laterPosts] = posts;

  return (
    <div className={styles.shell} onPointerMove={motion.movePointer} onPointerLeave={motion.resetPointer}>
      <div className={styles.scene} ref={motion.sceneRef} aria-hidden="true">
        <div className={styles.gridPlane} />
        <div className={styles.chartPlane} />
      </div>
      <main
        className={styles.viewport}
        tabIndex={0}
        aria-labelledby="channel-title"
        onScroll={motion.updateScroll}
        {...dragScroll}
      >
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
