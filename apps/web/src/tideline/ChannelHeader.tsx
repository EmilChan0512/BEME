import { ArrowLeft, AudioLines, HardDrive } from 'lucide-react';
import styles from './ChannelHeader.module.css';

export function TitleBar() {
  return (
    <header className={styles.titleBar}>
      <span className={styles.appName}>
        <AudioLines size={17} aria-hidden="true" />
        潮汐站终端
      </span>
      <span className={styles.local}>
        <HardDrive size={14} aria-hidden="true" />
        本地档案
      </span>
    </header>
  );
}

export function ChannelHeader() {
  return (
    <div className={styles.channelHeader}>
      <nav className={styles.channelPill} aria-label="频道导航">
        <a className={styles.back} href={import.meta.env.BASE_URL} aria-label="返回 BEME 首页">
          <ArrowLeft size={28} strokeWidth={1.8} aria-hidden="true" />
        </a>
        <span className={styles.mark} aria-hidden="true">
          <AudioLines size={32} strokeWidth={2.3} />
        </span>
        <h1 id="channel-title" className={styles.title}>
          <span lang="en">TIDELINE RELAY</span>
          <span className={styles.subtitle}>潮汐站通讯频道</span>
        </h1>
      </nav>
    </div>
  );
}
