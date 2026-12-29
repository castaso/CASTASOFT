'use client';

import React from 'react';

/**
 * LAYER 4: Peripheral Optical Blending, Atmospheric Haze & Diffused Daylight Lighting
 *
 * Recreates the signature cinematic peripheral qualities of the reference image:
 *  - Soft irregular peripheral vignette (cool slate depth on lower-right/top-right, misty luminance on left)
 *  - Subtle radial & directional optical edge blur (lens depth-of-field keeping center figure crisp)
 *  - Diffused warm-white daylight bloom & volumetric sunbeams streaming from upper-left windows
 *  - Subtle optical micro-grain for photorealistic atmospheric cohesion
 */
export default function AtmosphericOptics() {
  return (
    <div className="pointer-events-none absolute inset-0 z-40 overflow-hidden" aria-hidden="true">
      {/* 1. Radial Peripheral Optical Blur / Depth-of-Field Feathering
             Keeps the central typography & liquid-metal figure razor-sharp while softly blurring the outer corners */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: 'blur(4.5px)',
          WebkitBackdropFilter: 'blur(4.5px)',
          maskImage:
            'radial-gradient(ellipse 68% 66% at 50% 48%, transparent 50%, rgba(0,0,0,0.28) 74%, rgba(0,0,0,0.88) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 68% 66% at 50% 48%, transparent 50%, rgba(0,0,0,0.28) 74%, rgba(0,0,0,0.88) 100%)',
        }}
      />

      {/* 2. Directional Extreme-Corner Softness (upper-left & lower corners extra lens rolloff) */}
      <div
        className="absolute inset-0"
        style={{
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          maskImage:
            'radial-gradient(ellipse 84% 82% at 50% 50%, transparent 66%, rgba(0,0,0,0.55) 88%, rgba(0,0,0,0.98) 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 84% 82% at 50% 50%, transparent 66%, rgba(0,0,0,0.55) 88%, rgba(0,0,0,0.98) 100%)',
        }}
      />

      {/* 3. Upper-Left Diffused Daylight Bloom & Volumetric Atmospheric Haze
             Focused organically on the upper-left corner & window aisle so center typography stays crisp! */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 40% 44% at 2% 2%, rgba(255, 255, 255, 0.78) 0%, rgba(244, 248, 253, 0.34) 38%, rgba(236, 242, 249, 0.05) 68%, transparent 100%),
            radial-gradient(ellipse 34% 52% at 10% 24%, rgba(255, 252, 246, 0.24) 0%, rgba(240, 246, 252, 0.08) 48%, transparent 80%)
          `,
          mixBlendMode: 'screen',
        }}
      />

      {/* 4. Soft Diagonal Daylight Shafts Sweeping from Upper-Left Windows */}
      <div
        className="absolute inset-0 opacity-45"
        style={{
          background:
            'linear-gradient(125deg, rgba(255, 255, 255, 0.32) 0%, rgba(248, 251, 255, 0.12) 20%, transparent 40%, transparent 100%)',
          mixBlendMode: 'soft-light',
        }}
      />

      {/* 5. Irregular Organic Soft Peripheral Vignette (Matching exact tonal corner falloff of reference) */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(ellipse 42% 40% at 96% 96%, rgba(92, 102, 114, 0.38) 0%, rgba(124, 134, 146, 0.16) 46%, transparent 82%),
            radial-gradient(ellipse 38% 36% at 98% 4%, rgba(132, 142, 154, 0.22) 0%, transparent 72%),
            radial-gradient(ellipse 44% 38% at 2% 96%, rgba(206, 214, 224, 0.36) 0%, rgba(188, 198, 210, 0.14) 50%, transparent 80%),
            radial-gradient(ellipse 96% 92% at 50% 48%, transparent 62%, rgba(72, 80, 92, 0.15) 100%)
          `,
        }}
      />

      {/* 6. Subtle Midground Atmospheric Depth Haze */}
      <div
        className="absolute inset-0 opacity-30"
        style={{
          background:
            'radial-gradient(ellipse 52% 32% at 50% 46%, rgba(242, 246, 251, 0.42) 0%, transparent 74%)',
        }}
      />
    </div>
  );
}
