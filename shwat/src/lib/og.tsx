import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Fonts and images for next/og, read once per module from the repository. */
export const ogFonts = async () => {
  const [display, mono] = await Promise.all([
    readFile(join(process.cwd(), "src/assets/fonts/Archivo-ExpandedBlack.ttf")),
    readFile(join(process.cwd(), "src/assets/fonts/JetBrainsMono-Medium.ttf")),
  ]);
  return [
    { name: "Archivo", data: display, weight: 900 as const, style: "normal" as const },
    { name: "Mono", data: mono, weight: 500 as const, style: "normal" as const },
  ];
};

export async function publicImage(path: string): Promise<string> {
  const data = await readFile(join(process.cwd(), "public", path));
  const type = path.endsWith(".png") ? "image/png" : "image/jpeg";
  return `data:${type};base64,${data.toString("base64")}`;
}
