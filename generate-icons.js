const sharp = require('sharp');

const src = 'D:/BYS-BuildYourSuccess/MyLuckyWheels Prize Wheel Icon.png';
const out = 'D:/BYS-BuildYourSuccess/apps/web/public';
const sizes = [72, 96, 128, 144, 152, 192, 384, 512];

async function run() {
  for (const s of sizes) {
    await sharp(src).resize(s, s, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(out + '/icons/icon-' + s + '.png');
    console.log('✓ icon-' + s + '.png');
  }
  await sharp(src).resize(32, 32, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(out + '/favicon.png');
  console.log('✓ favicon.png');
  await sharp(src).resize(192, 192, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toFile(out + '/icons/logo-icon.png');
  console.log('✓ logo-icon.png');
  console.log('ALL DONE');
}

run().catch(e => { console.error('ERROR:', e.message); process.exit(1); });
