import { useRef, type PointerEvent } from 'react';

type Drag = {
  pointerId: number;
  startY: number;
  startScroll: number;
  isDragging: boolean;
};

export function useDragScroll() {
  const drag = useRef<Drag | null>(null);

  function onPointerDown(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    if (!(event.target instanceof Element) || !event.target.closest('[data-drag-scroll]')) return;

    const scroll = event.currentTarget;
    drag.current = {
      pointerId: event.pointerId,
      startY: event.clientY,
      startScroll: scroll.scrollTop,
      isDragging: false,
    };
    scroll.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;

    const distance = event.clientY - active.startY;
    if (!active.isDragging && Math.abs(distance) < 5) return;

    active.isDragging = true;
    event.currentTarget.dataset.dragging = '';
    event.currentTarget.scrollTop = active.startScroll - distance;
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    if (drag.current?.pointerId !== event.pointerId) return;

    drag.current = null;
    delete event.currentTarget.dataset.dragging;
  }

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onLostPointerCapture: endDrag,
  };
}
