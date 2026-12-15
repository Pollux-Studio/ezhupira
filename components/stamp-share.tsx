"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Download, Link2 } from "lucide-react";
import { InstagramIcon } from "@/components/ui/svgs/instagramIcon";
import { Button } from "@/components/ui/button";
import { INSTAGRAM_HANDLE, storyPath } from "@/lib/story";
import { cn } from "@/lib/utils";

/**
 * Shares a reader's story image to Instagram. A website can't put a picture straight into an
 * Instagram story or tag anyone in it; what it can do is hand the picture to the phone's share
 * menu, where Instagram offers "Story", and copy the author's handle ready to paste as a mention.
 * Where there's no such menu (most computers, some in-app browsers) it saves the image.
 */
function useStory(token: string) {
  // Fetched ahead: phones only open the share menu right after a tap, not after a download.
  const [file, setFile] = useState<File | null>(null);
  const [failed, setFailed] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(storyPath(token))
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        if (!cancelled) setFile(new File([blob], "parai-isai-kalaignan-story.png", { type: "image/png" }));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [token]);

  const save = useCallback(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setNote("Image saved. Open Instagram, start a new story and pick it from your photos.");
  }, [file]);

  const share = useCallback(async () => {
    if (!file) return;
    setNote(null);
    // Not awaited: waiting could use up the tap that lets the share menu open.
    navigator.clipboard?.writeText(INSTAGRAM_HANDLE).catch(() => {});
    if (!navigator.canShare?.({ files: [file] })) return save();
    try {
      await navigator.share({ files: [file] });
    } catch (err) {
      if ((err as Error).name !== "AbortError") save(); // AbortError: they closed the menu
    }
  }, [file, save]);

  return { ready: !!file, failed, note, save, share };
}

function StoryControls({ story, label }: { story: ReturnType<typeof useStory>; label: string }) {
  const { ready, failed, note, share } = story;
  return (
    <>
      <Button size="lg" onClick={share} disabled={!ready} className="h-11 w-full gap-2 text-base">
        <InstagramIcon aria-hidden className="size-5" />
        {ready || failed ? label : "Preparing your story…"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Pick Instagram, then Story. We copy {INSTAGRAM_HANDLE} for you: paste it in the story to tag the author.
      </p>
      <p aria-live="polite" className={cn("text-center text-sm empty:hidden", failed ? "text-destructive" : "text-foreground")}>
        {failed ? "The story image couldn't be loaded. Please refresh the page." : note}
      </p>
    </>
  );
}

/** One button that opens the share menu with the story image, right where it is. */
export function StoryButton({ token, label }: { token: string; label: string }) {
  return <StoryControls story={useStory(token)} label={label} />;
}

/** The stamp page's controls: share, save the image, copy the page's link. */
export function StampShare({ token, link }: { token: string; link: string }) {
  const story = useStory(token);
  const [copied, setCopied] = useState(false);

  return (
    <div className="space-y-3">
      <StoryControls story={story} label="Add to Instagram story" />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" onClick={story.save} disabled={!story.ready} className="gap-1.5">
          <Download aria-hidden />
          Save image
        </Button>
        <Button
          variant="outline"
          className="gap-1.5"
          onClick={() =>
            navigator.clipboard?.writeText(link).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            })
          }
        >
          {copied ? <Check aria-hidden /> : <Link2 aria-hidden />}
          {copied ? "Copied" : "Copy link"}
        </Button>
      </div>
    </div>
  );
}
