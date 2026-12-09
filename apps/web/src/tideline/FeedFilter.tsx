import { useRef } from 'react';
import { AudioLines, Heart } from 'lucide-react';
import styles from './FeedFilter.module.css';

const options = [
  { value: 'liked', label: '我的赞' },
  { value: 'all', label: '全部' },
] as const;

export type Filter = (typeof options)[number]['value'];

function FilterGlyph({ value }: { value: Filter }) {
  return (
    <span className={styles.glyph} data-filter={value} aria-hidden="true">
      <span className={styles.medallion}>
        {value === 'liked' ? <Heart fill="currentColor" /> : <AudioLines strokeWidth={2.6} />}
      </span>
    </span>
  );
}

export function FeedFilter({ filter, onChange }: { filter: Filter; onChange: (filter: Filter) => void }) {
  const disclosure = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const label = filter === 'all' ? '全部' : '我的赞';

  function closeAndFocus() {
    if (disclosure.current) disclosure.current.open = false;
    trigger.current?.focus();
  }

  return (
    <details
      className={styles.filter}
      ref={disclosure}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !event.currentTarget.open) return;
        event.preventDefault();
        closeAndFocus();
      }}
    >
      <summary className={styles.trigger} ref={trigger} aria-label={`筛选通讯，当前${label}`}>
        <FilterGlyph value={filter} />
        <span className={styles.label}>{label}</span>
      </summary>
      <div className={styles.options} role="group" aria-label="筛选选项">
        {options.map(({ value, label }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => {
              onChange(value);
              closeAndFocus();
            }}
          >
            <FilterGlyph value={value} />
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
