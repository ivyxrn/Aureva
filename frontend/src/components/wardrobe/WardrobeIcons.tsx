import type { WardrobeCategoryId } from "@/data/wardrobeItems";

interface CategoryIconProps {
  id: WardrobeCategoryId;
  className?: string;
}

/**
 * Minimal 1.5px line-art garment icons echoing the AUREVA Wardrobe reference.
 */
export function WardrobeCategoryIcon({
  id,
  className = "size-[18px]",
}: CategoryIconProps) {
  switch (id) {
    case "all":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect x="4" y="4" width="6.5" height="6.5" rx="1.6" />
          <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.6" />
          <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.6" />
          <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.6" />
        </svg>
      );
    case "tops":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M8.5 4.5 5 6.5 3 10.5l3 1.3V19a1.5 1.5 0 0 0 1.5 1.5h9A1.5 1.5 0 0 0 18 19v-7.2l3-1.3-2-4-3.5-2c-.7 1.4-2 2.1-3.5 2.1s-2.8-.7-3.5-2.1Z" />
        </svg>
      );
    case "jackets":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M9 4.5 5 6.5 3.5 15l3 1 .8-4.5V19a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1v-7.5l.8 4.5 3-1L19 6.5l-4-2" />
          <path d="M12 4.5V20" />
          <path d="M9 4.5 12 8l3-3.5" />
        </svg>
      );
    case "bottoms":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M7 4h10l1.2 16.5H14l-2-9.5-2 9.5H5.8L7 4Z" />
          <path d="M6.7 7.5h10.6" />
        </svg>
      );
    case "dresses":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M9.5 4.5h5L13.5 9l4 10.5H6.5L10.5 9 9.5 4.5Z" />
          <path d="M10.2 9h3.6" />
        </svg>
      );
    case "shoes":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M4 16.5V11l2.8-1 2.5 3.2c1.2.6 2.8.8 4.4.8h4.1a2.2 2.2 0 0 1 2.2 2.2v1.3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1Z" />
          <path d="M4 15.8h16" />
          <path d="m10 11.4 1.6-1.2" />
          <path d="m12.3 13 1.5-1.1" />
        </svg>
      );
    case "accessories":
    case "other":
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <path d="M8 9V7a4 4 0 0 1 8 0v2" />
          <rect x="4" y="9" width="16" height="11" rx="2.5" />
        </svg>
      );
  }
}
