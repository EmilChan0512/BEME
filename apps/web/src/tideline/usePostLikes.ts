import { useState } from 'react';

const storageKey = 'tideline:liked-posts';

function loadLikes(): Set<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
    return new Set(Array.isArray(saved) ? saved.filter((id): id is string => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

export function usePostLikes() {
  const [likedIds, setLikedIds] = useState(loadLikes);

  function toggleLike(id: string) {
    const next = new Set(likedIds);
    if (!next.delete(id)) next.add(id);
    setLikedIds(next);

    try {
      localStorage.setItem(storageKey, JSON.stringify([...next]));
    } catch {
      // Storage can be unavailable in an embedded or private browser.
    }
  }

  return { likedIds, toggleLike };
}
