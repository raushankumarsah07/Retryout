import { cn } from '../../lib/utils.js';

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Draggable divider between two panes.
 * axis "x": vertical bar, value = left pane width in % of the container.
 * axis "y": horizontal bar, value = bottom pane height in px.
 */
export function Splitter({ axis = 'x', value, onChange, min, max, containerRef, label, className }) {
  const onPointerDown = (event) => {
    if (event.button !== 0 || !containerRef.current) return;
    event.preventDefault();
    const handle = event.currentTarget;
    handle.setPointerCapture(event.pointerId);
    const rect = containerRef.current.getBoundingClientRect();

    const move = (e) => {
      const next = axis === 'x' ? ((e.clientX - rect.left) / rect.width) * 100 : rect.bottom - e.clientY;
      onChange(clamp(next, min, max));
    };
    const stop = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', stop);
      handle.removeEventListener('pointercancel', stop);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', stop);
    handle.addEventListener('pointercancel', stop);
    document.body.style.cursor = axis === 'x' ? 'col-resize' : 'row-resize';
    document.body.style.userSelect = 'none';
  };

  const onKeyDown = (event) => {
    const step = axis === 'x' ? 2 : 32;
    const grow = axis === 'x' ? 'ArrowRight' : 'ArrowUp';
    const shrink = axis === 'x' ? 'ArrowLeft' : 'ArrowDown';
    if (event.key === grow) onChange(clamp(value + step, min, max));
    else if (event.key === shrink) onChange(clamp(value - step, min, max));
    else if (event.key === 'Home') onChange(min);
    else if (event.key === 'End') onChange(max);
    else return;
    event.preventDefault();
  };

  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      aria-orientation={axis === 'x' ? 'vertical' : 'horizontal'}
      aria-valuenow={Math.round(value)}
      aria-valuemin={min}
      aria-valuemax={max}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        'group relative z-10 flex shrink-0 touch-none items-center justify-center outline-none',
        axis === 'x' ? 'w-2 cursor-col-resize' : 'h-2 cursor-row-resize',
        className,
      )}
    >
      <span
        className={cn(
          'rounded-full bg-line-strong transition-all group-hover:bg-primary group-focus-visible:bg-primary group-active:bg-primary',
          axis === 'x' ? 'h-10 w-[3px] group-hover:h-16' : 'h-[3px] w-10 group-hover:w-16',
        )}
      />
    </div>
  );
}
