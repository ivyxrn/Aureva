export const CATEGORY_CANVAS_DIMENSIONS = {
  tops: { width: 512, height: 512 },
  bottoms: { width: 512, height: 640 },
  shoes: { width: 512, height: 320 },
  dresses: { width: 512, height: 720 },
  jackets: { width: 560, height: 560 },
  accessories: { width: 448, height: 448 },
  other: { width: 512, height: 512 },
};

export const CANVAS_PADDING_RATIO = 0.06;
export const STANDARD_WEBP_QUALITY = 88;
export const STANDARD_WEBP_ALPHA_QUALITY = 95;
export const THUMBNAIL_MAX_DIMENSION = 320;
export const THUMBNAIL_WEBP_QUALITY = 80;

export function getCanvasDimensionsForCategory(category) {
  return (
    CATEGORY_CANVAS_DIMENSIONS[category] || CATEGORY_CANVAS_DIMENSIONS.other
  );
}
