import Image from "next/image";
import { Download } from "lucide-react";
import { StoryButton } from "@/components/stamp-share";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The reader's own pre-order stamp (its QR code opens /s/<token>), with buttons to share and save
 * it. `reveal`: thumped on with the confetti.
 */
export function PreorderStamp({ token, code, reveal }: { token: string; code: string; reveal: "off" | "waiting" | "on" }) {
  const image = `/s/${token}/stamp.png`;
  return (
    <figure className="flex flex-col items-center gap-4 text-center">
      <Image
        src={image}
        alt="Your pre-order stamp: Kalaimagal playing the parai"
        width={1000}
        height={1000}
        unoptimized
        priority
        className={cn(
          // The shadow follows the perforated edge, which would vanish on a white page.
          "h-auto w-72 max-w-full -rotate-2 drop-shadow-[0_2px_6px_rgb(0_0_0/0.35)]",
          reveal === "waiting" && "opacity-0",
          reveal === "on" && "animate-[paper-blot_500ms_cubic-bezier(.2,.9,.3,1.3)_200ms_both]",
        )}
      />
      <figcaption className="w-full space-y-3">
        <p className="text-sm text-muted-foreground">This stamp is yours alone. Scanning it opens your own page.</p>
        <StoryButton token={token} label="Share to your story" />
        <a href={image} download={`pre-order-stamp-${code}.png`} className={cn(buttonVariants({ variant: "outline" }), "w-full gap-1.5")}>
          <Download aria-hidden />
          Save the stamp
        </a>
      </figcaption>
    </figure>
  );
}
