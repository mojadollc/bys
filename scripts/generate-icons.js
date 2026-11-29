#!/usr/bin/env node
/**
 * generate-icons.js
 * Generates all required PWA PNG icons from the SVG source.
 * Requires: npm install -g sharp-cli  OR  npx @squoosh/cli
 *
 * Usage: node scripts/generate-icons.js
 *
 * In CI/CD this runs before the Next.js build step.
 * For local dev, run once after cloning.
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

const SRC = path.resolve(__dirname, '../apps/web/public/icons/icon.svg');
const OUT = path.resolve(__dirname, '../apps/web/public/icons');

const SIZES = [72, 96, 128, 144, 152, 192, 384, 512];

// Check if sharp is available
let useSharp = false;
try {
  require.resolve('sharp');
  useSharp = true;
} catch {
  // sharp not available — create placeholder PNGs via canvas fallback
}

if (useSharp) {
  const sharp = require('sharp');
  Promise.all(
    SIZES.map((size) =>
      sharp(SRC)
        .resize(size, size)
        .png()
        .toFile(path.join(OUT, `icon-${size}.png`))
        .then(() => console.log(`✓ icon-${size}.png`))
    )
  ).then(() => console.log('All icons generated.'));
} else {
  // Fallback: write minimal valid 1x1 PNG placeholder so builds don't fail
  // Replace with real icons before production deployment
  const MINIMAL_PNG = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64'
  );
  SIZES.forEach((size) => {
    const dest = path.join(OUT, `icon-${size}.png`);
    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, MINIMAL_PNG);
      console.log(`⚠ placeholder icon-${size}.png (install sharp for real icons)`);
    }
  });

  // Also create screenshot placeholders
  ['screenshot-mobile.png', 'screenshot-desktop.png'].forEach((name) => {
    const dest = path.join(OUT, name);
    if (!fs.existsSync(dest)) {
      fs.writeFileSync(dest, MINIMAL_PNG);
    }
  });
}
