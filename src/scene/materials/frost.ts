import type * as THREE from 'three'
import { cellular, fbm, hash, paint, smoothstep, texture } from './canvas'

const SIZE = 512

export interface FrostTextures {
  /** Near-white grayscale; multiplies the material colour by a few percent. */
  readonly color: THREE.CanvasTexture
  /** Green channel drives roughness: soft patches of slightly smoother frost. */
  readonly roughness: THREE.CanvasTexture
}

/**
 * Frosted ice with a visible pattern: crystal facets (cell seams from cellular noise), feathery frost
 * veins (ridged, domain-warped noise) and a slow tint change from facet to facet. Still no glitter.
 */
function generate(): FrostTextures {
  const C = paint(SIZE)
  const R = paint(SIZE)
  for (let py = 0; py < SIZE; py++) {
    for (let px = 0; px < SIZE; px++) {
      const x = (px / SIZE) * 6
      const y = (py / SIZE) * 6
      const soft = fbm(x * 1.2 + 4.1, y * 1.2 - 2.7, 4)
      const fine = fbm(x * 9, y * 9, 2)
      const speck = hash(px, py)
      // Facets: dark hairline seams where two crystal cells meet, each cell a shade of its own.
      const cell = cellular(x * 1.7, y * 1.7, 3)
      const seam = 1 - smoothstep(0.0, 0.075, cell.f2 - cell.f1)
      const facet = cell.id - 0.5
      // Frost feathers: thin bright-to-dark veins along a warped ridge line.
      const warp = fbm(x * 0.9 + 7.7, y * 0.9 - 3.3, 3)
      const ridge = Math.pow(1 - Math.abs(2 * fbm(x * 2.4 + warp * 2.6, y * 2.4 - warp * 2.1, 4) - 1), 7)
      const i = (py * SIZE + px) * 4
      const v = 255 * (0.97 + 0.03 * soft + 0.01 * fine + 0.008 * speck + 0.05 * facet - 0.15 * seam - 0.12 * ridge)
      C.img.data[i] = C.img.data[i + 1] = C.img.data[i + 2] = Math.max(0, Math.min(255, v))
      C.img.data[i + 3] = 255
      const r = 255 * (0.5 + 0.18 * soft + 0.08 * fine + 0.1 * seam + 0.1 * ridge)
      R.img.data[i] = R.img.data[i + 1] = R.img.data[i + 2] = r
      R.img.data[i + 3] = 255
    }
  }
  C.ctx.putImageData(C.img, 0, 0)
  R.ctx.putImageData(R.img, 0, 0)
  return { color: texture(C.c, true), roughness: texture(R.c, false) }
}

let cached: FrostTextures | null = null

export function frostTextures(): FrostTextures {
  cached ??= generate()
  return cached
}
