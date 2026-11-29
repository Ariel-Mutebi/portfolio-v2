import { DataTexture, LinearFilter, RGFormat } from 'three';

// Should match scripts/porsche/config.ts
export const SHADOW_SIZE = {
  columns: 128,
  rows: 256,
  width: 3.6,
  length: 6,
};

/** Downloads the baked shadow. If it fails, the floor has no shadow */
export async function loadShadow(url: string) {
  const size = SHADOW_SIZE.columns * SHADOW_SIZE.rows * 2;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Shadow request failed: ${response.status}`);

    const data = new Uint8Array(await response.arrayBuffer());
    if (data.length !== size) throw new Error('Shadow size mismatch. Bake it again');

    return data;
  } catch (error) {
    console.error('Shadow failed to load', error);
    return new Uint8Array(size);
  }
}

export function createShadowTexture(data: Uint8Array) {
  const texture = new DataTexture(data, SHADOW_SIZE.columns, SHADOW_SIZE.rows, RGFormat);
  texture.minFilter = LinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;

  return texture;
}
