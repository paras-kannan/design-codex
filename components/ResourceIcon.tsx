import Image from "next/image";
import { Braces, Layers, PenTool } from "lucide-react";
import { siReact } from "simple-icons";

export type Resource = "All" | "React" | "Figma" | "Design kit" | "Tokens" | "GitHub";

// Brand marks for brands, simple line icons for concepts.
export function ResourceIcon({ resource, size = 16 }: { resource: Resource; size?: number }) {
  switch (resource) {
    case "React":
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill={`#${siReact.hex}`} aria-hidden="true">
          <path d={siReact.path} />
        </svg>
      );
    case "Figma":
      return <Image src="/icons/figma.svg" alt="" width={size} height={size} />;
    case "GitHub":
      return <Image src="/icons/github.svg" alt="" width={size} height={size} />;
    case "Design kit":
      return <PenTool size={size} strokeWidth={1.8} aria-hidden="true" />;
    case "Tokens":
      return <Braces size={size} strokeWidth={1.8} aria-hidden="true" />;
    default:
      return <Layers size={size} strokeWidth={1.8} aria-hidden="true" />;
  }
}
