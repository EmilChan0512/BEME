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
      <strong>{author.name}</strong>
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
      <strong className={styles.subject} lang="en">{post.subject}</strong>
    </div>
  );
}

type PostCardProps = {
  post: Post;
  liked: boolean;
  onToggleLike: (id: string) => void;
};

export function PostCard({ post, liked, onToggleLike }: PostCardProps) {
  const titleId = `post-title-${post.id}`;

  return (
    <article className={styles.card} aria-labelledby={titleId}>
      <header className={styles.meta} lang="en">
        {post.type === 'image' ? 'PHOTO' : 'BULLETIN'}
      </header>
      {post.type === 'image' ? <ImagePost post={post} /> : <TextPost post={post} />}
      <footer className={styles.caption}>
        <h2 id={titleId}>{post.title}</h2>
        <p>{post.caption}</p>
        <button
          type="button"
          className={styles.like}
          aria-label={`点赞 ${post.title}`}
          aria-pressed={liked}
          onClick={() => onToggleLike(post.id)}
        >
          <Heart size={16} strokeWidth={1.8} aria-hidden="true" />
          {liked ? '已赞' : '点赞'}
        </button>
      </footer>
    </article>
  );
}
