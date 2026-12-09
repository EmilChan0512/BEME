import { Bird, Heart, RadioTower, Wrench } from 'lucide-react';
import type { ImagePostData, Post, TextPostData } from './posts';
import styles from './PostCard.module.css';

const avatarIcons = { bird: Bird, workshop: Wrench, radio: RadioTower };

function Author({ author }: { author: Post['author'] }) {
  const Icon = avatarIcons[author.avatar];

  return (
    <div className={styles.author}>
      <span className={styles.avatar} data-avatar={author.avatar} aria-hidden="true">
        <Icon size={21} strokeWidth={1.8} />
      </span>
      <span>
        <strong>{author.name}</strong>
        <small>{author.role}</small>
      </span>
    </div>
  );
}

function ImagePost({ post }: { post: ImagePostData }) {
  return (
    <div className={`${styles.media} ${styles.photo}`} data-drag-scroll>
      <img src={post.image} alt={post.alt} draggable={false} />
      <Author author={post.author} />
    </div>
  );
}

function TextPost({ post }: { post: TextPostData }) {
  return (
    <div className={`${styles.media} ${styles.bulletin}`} data-drag-scroll>
      <img src={post.image} alt="" draggable={false} />
      <Author author={post.author} />
      <div className={styles.subject} lang="en">
        <span>{post.deck}</span>
        <strong>{post.subject}</strong>
      </div>
    </div>
  );
}

export function PostCard({ post }: { post: Post }) {
  const titleId = `post-title-${post.id}`;

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <header className={styles.meta}>
        <span className={styles.kind} lang="en">
          {post.type === 'image' ? 'PHOTO' : 'BULLETIN'}
        </span>
        <time>{post.time}</time>
      </header>
      {post.type === 'image' ? <ImagePost post={post} /> : <TextPost post={post} />}
      <footer className={styles.caption}>
        <h3 id={titleId}>{post.title}</h3>
        <p>{post.caption}</p>
        <button type="button" className={styles.like} disabled aria-label={`点赞 ${post.likes} 次（仅展示）`}>
          <Heart size={16} strokeWidth={1.8} aria-hidden="true" />
          {post.likes}
        </button>
      </footer>
    </article>
  );
}
