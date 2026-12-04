import sharp from 'sharp';
import fs from 'fs';

// Check favicon-32x32.png content
const favicon32 = sharp('public/favicon-32x32.png');
const meta32 = await favicon32.metadata();
console.log('favicon-32x32.png metadata:', JSON.stringify(meta32, null, 2));

// Get pixel data to check if it's mostly transparent or has content
const { data, info } = await favicon32.clone().raw().toBuffer({ resolveWithObject: true });
let nonTransparent = 0;
let nonCream = 0;
for (let i = 3; i < data.length; i += 4) {
  if (data[i] > 0) {
    nonTransparent++;
    // Check if pixel is NOT cream background (250, 245, 234)
    const idx = i - 3;
    if (!(data[idx] === 250 && data[idx+1] === 245 && data[idx+2] === 234)) {
      nonCream++;
    }
  }
}
console.log(`Non-transparent pixels: ${nonTransparent}/${info.width * info.height}`);
console.log(`Non-cream pixels (likely symbol): ${nonCream}`);

// Check favicon.ico
const icoData = fs.readFileSync('public/favicon.ico');
console.log('\nfavicon.ico first 20 bytes:', icoData.subarray(0, 20).toString('hex'));
console.log('favicon.ico size:', icoData.length, 'bytes');

// Parse ICO header
const reserved = icoData.readUInt16LE(0);
const type = icoData.readUInt16LE(2);
const count = icoData.readUInt16LE(4);
console.log(`ICO: reserved=${reserved}, type=${type}, count=${count}`);
