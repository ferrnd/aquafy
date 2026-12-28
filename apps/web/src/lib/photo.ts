/**
 * Photo hosts already serve several sizes from their own CDN, so photos skip
 * the image optimizer. iNaturalist: small 240, medium 500, large 1024.
 * The cutouts have 1000 pixels, and a copy of 400.
 */
export function photoLoader({ src, width }: { src: string; width: number }) {
  if (src.startsWith('/fish/')) return width <= 400 ? src.replace('/fish/', '/fish/small/') : src;
  if (src.includes('inaturalist-open-data')) {
    const size = width <= 240 ? 'small' : width <= 500 ? 'medium' : 'large';
    return `${src.replace(/\/(small|medium|large|original)\./, `/${size}.`)}?w=${width}`;
  }
  const thumb = /^(.*\/commons\/thumb\/.*\/)\d+px-([^/]+)$/.exec(src);
  if (!thumb) return src;
  // Commons only renders these widths on request.
  const allowed = [250, 330, 500, 960, 1280].find((value) => value >= width) ?? 1280;
  return `${thumb[1]}${allowed}px-${thumb[2]}`;
}
