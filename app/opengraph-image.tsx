import { SITE } from "@/lib/site";
import { ogImage, ogSize, ogContentType } from "@/lib/og";

export const alt = SITE.name;
export const size = ogSize;
export const contentType = ogContentType;

export default function Image() {
  return ogImage({ kicker: "Học miễn phí · mỗi ngày 1 tiếng", title: SITE.name, sub: SITE.tagline });
}
