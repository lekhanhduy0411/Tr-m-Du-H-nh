import vietnam64Images from '../data/vietnam64Images.json' with { type: 'json' };

export const REGION_IMAGES_OVERRIDE_KEY = 'tram-du-hanh-64-image-overrides';
export const REGION_IMAGES_EVENT = 'tram-du-hanh-region-images-updated';

export function readRegionImageOverrides() {
  try {
    const raw = localStorage.getItem(REGION_IMAGES_OVERRIDE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function writeRegionImageOverrides(overrides) {
  try {
    localStorage.setItem(REGION_IMAGES_OVERRIDE_KEY, JSON.stringify(overrides));
    window.dispatchEvent(new CustomEvent(REGION_IMAGES_EVENT));
  } catch {
    // ignore storage quota errors
  }
}

export function getEffectiveRegionImages(code, baseImages = null) {
  const overrides = readRegionImageOverrides();
  if (Array.isArray(overrides[code]) && overrides[code].length > 0) {
    return overrides[code];
  }
  if (Array.isArray(baseImages) && baseImages.length > 0) {
    return baseImages;
  }
  return Array.isArray(vietnam64Images[code]) ? vietnam64Images[code] : [];
}

export function saveRegionImageOverride(code, images) {
  const clean = (images || [])
    .map((img) => ({
      url: String(img?.url || '').trim(),
      caption: String(img?.caption || '').trim(),
      credit: String(img?.credit || '').trim() || 'Trạm Du Hành Archive',
    }))
    .filter((img) => img.url);

  const overrides = readRegionImageOverrides();
  if (clean.length === 0) {
    delete overrides[code];
  } else {
    overrides[code] = clean;
  }
  writeRegionImageOverrides(overrides);
}

export function resetRegionImageOverride(code) {
  const overrides = readRegionImageOverrides();
  if (code in overrides) {
    delete overrides[code];
    writeRegionImageOverrides(overrides);
  }
}

export function resetAllRegionImageOverrides() {
  try {
    localStorage.removeItem(REGION_IMAGES_OVERRIDE_KEY);
    window.dispatchEvent(new CustomEvent(REGION_IMAGES_EVENT));
  } catch {
    // ignore
  }
}

export function buildMergedImagesExport(regionCodes = []) {
  const overrides = readRegionImageOverrides();
  const merged = {};
  regionCodes.forEach((code) => {
    const list =
      Array.isArray(overrides[code]) && overrides[code].length > 0
        ? overrides[code]
        : Array.isArray(vietnam64Images[code])
          ? vietnam64Images[code]
          : [];
    merged[code] = list;
  });
  return merged;
}
