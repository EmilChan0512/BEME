import { useRef, type PointerEvent, type UIEvent } from 'react';

export function useStageMotion() {
  const sceneRef = useRef<HTMLDivElement>(null);

  function movePointer(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'touch') return;

    const { left, top, width, height } = event.currentTarget.getBoundingClientRect();
    if (!width || !height) return;

    const x = ((event.clientX - left) / width) * 2 - 1;
    const y = ((event.clientY - top) / height) * 2 - 1;
    sceneRef.current?.style.setProperty('--scene-x', String(x));
    sceneRef.current?.style.setProperty('--scene-y', String(y));
  }

  function resetPointer() {
    sceneRef.current?.style.removeProperty('--scene-x');
    sceneRef.current?.style.removeProperty('--scene-y');
  }

  function updateScroll(event: UIEvent<HTMLElement>) {
    const progress = Math.min(1, event.currentTarget.scrollTop / 560);
    sceneRef.current?.style.setProperty('--scene-scroll', String(progress));
  }

  return { sceneRef, movePointer, resetPointer, updateScroll };
}
