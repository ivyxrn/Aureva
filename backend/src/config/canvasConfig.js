export const CATEGORY_CANVAS_DIMENSIONS = {
  tops: { width: 512, height: 512 },
  bottoms: { width: 512, height: 512 },
  shoes: { width: 512, height: 512 },
  dresses: { width: 512, height: 512 },
  jackets: { width: 512, height: 512 },
  accessories: { width: 512, height: 512 },
  other: { width: 512, height: 512 },
};

// Compact 3% margin so garment fills ~94% of the square without clipping edges
export const CANVAS_PADDING_RATIO = 0.03;
export const STANDARD_WEBP_QUALITY = 88;
export const STANDARD_WEBP_ALPHA_QUALITY = 95;
export const THUMBNAIL_MAX_DIMENSION = 320;
export const THUMBNAIL_WEBP_QUALITY = 80;

export function getCanvasDimensionsForCategory(category) {
  return (
    CATEGORY_CANVAS_DIMENSIONS[category] || CATEGORY_CANVAS_DIMENSIONS.other
  );
}
