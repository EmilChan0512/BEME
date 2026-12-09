import { useRef } from 'react';
import { ChevronUp, Heart, Layers, ListFilter } from 'lucide-react';
import styles from './FeedFilter.module.css';

const options = [
  { value: 'liked', label: '我的赞', Icon: Heart },
  { value: 'all', label: '全部', Icon: Layers },
] as const;

export type Filter = (typeof options)[number]['value'];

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
        <span className={styles.mark} aria-hidden="true"><ListFilter size={19} /></span>
        {label}
        <ChevronUp className={styles.chevron} size={15} aria-hidden="true" />
      </summary>
      <div className={styles.options} role="group" aria-label="筛选选项">
        {options.map(({ value, label, Icon }) => (
          <button
            key={value}
            type="button"
            aria-pressed={filter === value}
            onClick={() => {
              onChange(value);
              closeAndFocus();
            }}
          >
            <Icon size={18} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </details>
  );
}
