import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const clear = { r: 0, g: 0, b: 0, alpha: 0 };
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const media = path.join(root, "media");
const iconSource = path.join(media, "source", "quote-switcher-palette.png");

await sharp(iconSource)
  .ensureAlpha()
  .trim({ background: clear, threshold: 4 })
  .resize(248, 248, { fit: "contain", background: clear })
  .extend({ top: 4, bottom: 4, left: 4, right: 4, background: clear })
  .png()
  .toFile(path.join(media, "icon.png"));

const metadata = await sharp(path.join(media, "icon.png")).metadata();
console.log(`icon.png ${metadata.width}x${metadata.height} ${metadata.channels} channels`);
