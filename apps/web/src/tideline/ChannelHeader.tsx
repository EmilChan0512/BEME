import { ArrowLeft, AudioLines } from 'lucide-react';
import styles from './ChannelHeader.module.css';

export function ChannelHeader() {
  return (
    <nav className={styles.channelPill} aria-label="频道导航">
      <a className={styles.back} href={import.meta.env.BASE_URL} aria-label="返回 BEME 首页">
        <ArrowLeft size={28} strokeWidth={1.8} aria-hidden="true" />
      </a>
      <span className={styles.mark} aria-hidden="true">
        <AudioLines size={32} strokeWidth={2.3} />
      </span>
      <h1 id="channel-title" className={styles.title} lang="en">
        <span>TIDELINE RELAY</span>
        <span>COMMUNICATION CHANNEL</span>
      </h1>
    </nav>
  );
}
