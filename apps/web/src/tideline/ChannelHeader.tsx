import { AudioLines } from 'lucide-react';
import styles from './ChannelHeader.module.css';

export function ChannelHeader() {
  return (
    <nav className={styles.channelPill} aria-label="频道导航">
      <a className={styles.back} href={import.meta.env.BASE_URL} aria-label="返回 BEME 首页">
        <svg viewBox="0 0 86 56" fill="none" aria-hidden="true">
          <path d="M82 28H6m23-23L6 28l23 23" stroke="currentColor" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </a>
      <span className={styles.mark} aria-hidden="true">
        <AudioLines strokeWidth={2.4} />
      </span>
      <span className={styles.prefix} aria-hidden="true">-/</span>
      <h1 id="channel-title" className={styles.title} lang="en">
        <span>Rhodes Island</span>
        <span>Communication Channel.</span>
      </h1>
    </nav>
  );
}
