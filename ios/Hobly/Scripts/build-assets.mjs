import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "../../..");
const catalog = path.join(root, "ios/Hobly/Resources/Assets.xcassets");
const photos = [
  "art", "auth-pottery", "bundle", "climbing", "cooking", "cooking-photo",
  "crafts", "crafts-photo", "dance", "movement", "music", "music-photo",
  "nature", "nature-photo", "painting", "photography", "pottery", "running",
  "social", "technology", "yoga", "crew-climbing", "crew-creative", "crew-running",
];

async function add(name, source, type, width) {
  const directory = path.join(catalog, `${name}.imageset`);
  await fs.mkdir(directory, { recursive: true });
  const filename = `${name}.${type}`;
  await fs.rm(path.join(directory, `${name}.${type === "jpg" ? "png" : "jpg"}`), { force: true });
  const image = sharp(source).resize({ width, withoutEnlargement: true });
  await image[type === "jpg" ? "jpeg" : "png"](
    type === "jpg" ? { quality: 82, mozjpeg: true } : { compressionLevel: 9 },
  ).toFile(path.join(directory, filename));
  await fs.writeFile(path.join(directory, "Contents.json"), JSON.stringify({
    images: [{ filename, idiom: "universal" }],
    info: { author: "xcode", version: 1 },
  }));
}

const transparent = new Set(["art", "bundle", "cooking", "crafts", "movement", "music", "nature"]);
for (const name of photos) {
  await add(name, path.join(root, `public/assets/${name}.webp`), transparent.has(name) ? "png" : "jpg", 1000);
}
await add("hero", path.join(root, "public/assets/hero.avif"), "png", 1100);
await add("torus", path.join(root, "public/assets/hobly-torus-3d.webp"), "png", 700);
await add("logo-cream", path.join(root, "public/brand/hobly-cream.svg"), "png", 900);
await add("logo-primary", path.join(root, "public/brand/hobly-primary.svg"), "png", 900);

console.log(`Prepared ${photos.length + 4} image sets. Licensed app fonts remain bundled in Resources/Fonts.`);
