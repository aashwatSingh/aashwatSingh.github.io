import { ImageResponse } from "next/og";
import { readFileSync } from "node:fs";
import { join } from "node:path";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const icon = readFileSync(join(process.cwd(), "src/app/icon.svg")).toString("base64");

export default function AppleIcon() {
  return new ImageResponse(
    (
      <img src={`data:image/svg+xml;base64,${icon}`} width={180} height={180} alt="" />
    ),
    size,
  );
}
