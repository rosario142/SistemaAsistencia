import { cn } from '@/shared/utils/cn';

interface BrandMarkProps {
  className?: string;
  /** Reduce el emblema para usarlo en la barra superior. */
  compact?: boolean;
}

/** Emblema institucional del SICAE (SVG en línea, sin recursos externos). */
export function BrandMark({ className, compact = false }: BrandMarkProps) {
  return (
    <span
      className={cn('brand-mark', compact && 'brand-mark--compact', className)}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" focusable="false">
        <path
          className="brand-mark__shield"
          d="M24 3 43 10v13.5C43 34 34.7 41.6 24 45 13.3 41.6 5 34 5 23.5V10L24 3Z"
        />
        <path
          className="brand-mark__book"
          d="M12.5 17.5c3.8-2 7.6-2 11.5.2 3.9-2.2 7.7-2.2 11.5-.2v14.8c-3.8-2-7.6-2-11.5.2-3.9-2.2-7.7-2.2-11.5-.2V17.5Z"
        />
        <path className="brand-mark__spine" d="M24 17.7v14.8" />
        <path
          className="brand-mark__star"
          d="m24 7.4 1.7 3.4 3.8.6-2.7 2.7.6 3.8-3.4-1.8-3.4 1.8.6-3.8-2.7-2.7 3.8-.6L24 7.4Z"
        />
      </svg>
    </span>
  );
}
