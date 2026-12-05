import sharp from "sharp";
import { mkdir, readFile } from "node:fs/promises";

const sourcePath = "public/icons/charit-ai-icon.svg";
const outputDirectory = "resources";

await mkdir(outputDirectory, { recursive: true });
const source = await readFile(sourcePath);

const icon = await sharp(source)
  .resize(1024, 1024, { fit: "contain" })
  .png()
  .toBuffer();

await sharp({
  create: {
    width: 1024,
    height: 1024,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 1 }
  }
})
  .composite([{ input: icon, gravity: "centre" }])
  .png()
  .toFile(`${outputDirectory}/icon.png`);

const splashSource = await readFile("public/images/charit-ai-logo.svg");
const splashLogo = await sharp(splashSource)
  .resize(1800, 1181, { fit: "contain" })
  .png()
  .toBuffer();

await sharp({
  create: {
    width: 2732,
    height: 2732,
    channels: 4,
    background: { r: 0, g: 0, b: 0, alpha: 1 }
  }
})
  .composite([{ input: splashLogo, gravity: "centre" }])
  .png()
  .toFile(`${outputDirectory}/splash.png`);

console.log("CHARIT.AI Android icon and splash assets generated.");
