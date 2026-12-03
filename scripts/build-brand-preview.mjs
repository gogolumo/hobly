import sharp from "sharp";

const width = 1200;
const height = 630;
const background = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
  <rect width="100%" height="100%" fill="#FFF7E9"/>
  <path d="M800 0h400v630H730c160-130 195-335 70-630Z" fill="#FF5A00"/>
  <path d="M0 0h1200v14H0Z" fill="#FF5A00"/>
  <text x="88" y="482" fill="#141414" font-family="Arial,sans-serif" font-size="42" font-weight="700">Turn curiosity into a hobby.</text>
  <text x="90" y="530" fill="#141414" font-family="Arial,sans-serif" font-size="22">Discover your next little adventure in Antwerp.</text>
</svg>`);

const logo = await sharp("public/brand/hobly-primary.svg")
  .resize({ width: 670 })
  .png()
  .toBuffer();
const torus = await sharp("public/assets/hobly-torus-3d.webp")
  .resize({ width: 475 })
  .png()
  .toBuffer();

await sharp(background)
  .composite([
    { input: logo, left: 80, top: 115 },
    { input: torus, left: 740, top: 97 },
  ])
  .png()
  .toFile("public/brand/preview.png");
