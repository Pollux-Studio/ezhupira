"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PlayIcon, XIcon } from "lucide-react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { Drawer } from "@base-ui/react/drawer";
import { afterPreloader } from "@/components/signature-preloader";
import { buttonVariants } from "@/components/ui/button";
import { RELEASE_AT } from "@/lib/release";
import { cn } from "@/lib/utils";

/** The Dialog and Drawer parts are drawn by the same markup. */
type TitlePart = typeof DialogPrimitive.Title | typeof Drawer.Title;
type ClosePart = typeof DialogPrimitive.Close | typeof Drawer.Close;

/** Remembered once the reader closes the video, so it pops up only once per browser. */
const SEEN_KEY = "ezh-launch-video-seen";
const BOOK_PATH = "/books/parai-isai-kalaignan";
/** Pages where a popup would get in the way (signing in, paying, orders, support). */
const SKIP = [/^\/login/, /^\/orders/, /\/preorder$/, /^\/track-order/, /^\/support/, /^\/s\//];

/**
 * The launch video. From the release moment (1 January 2027, 8:00 AM IST) it pops up once for
 * each reader: a centred dialog on larger screens, a bottom drawer (swipe down to close) on
 * phones. Anyone with the site open at 8:00 sees it appear right then.
 */
export function LaunchVideo() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const phone = useIsPhone();

  useEffect(() => {
    if (SKIP.some((re) => re.test(pathname))) return;
    try {
      if (localStorage.getItem(SEEN_KEY)) return;
    } catch {
      // Storage blocked (private mode): still show it.
    }
    let stop = () => {};
    const show = () => {
      stop = afterPreloader(() => setOpen(true));
    };
    const wait = RELEASE_AT.getTime() - Date.now();
    if (wait <= 0) {
      show();
      return () => stop();
    }
    // Before the release: open at 8:00 for readers who are on the site then (timers longer than
    // ~24 days overflow, so only schedule it within a day).
    if (wait > 86_400_000) return;
    const id = window.setTimeout(show, wait);
    return () => {
      window.clearTimeout(id);
      stop();
    };
  }, [pathname]);

  function onOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      try {
        localStorage.setItem(SEEN_KEY, "1");
      } catch {}
    }
  }

  if (phone === null) return null;

  const body = (Title: TitlePart, Close: ClosePart) => (
    <>
      <CoverVideo />
      <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <Title className="text-base font-semibold">
          பறை இசைக் கலைஞன் <span className="font-normal text-muted-foreground">· Out now</span>
        </Title>
        <Close render={<Link href={BOOK_PATH} className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")} />}>
          Get your copy
        </Close>
      </div>
    </>
  );

  const closeButton = (Close: ClosePart) => (
    <Close
      aria-label="Close"
      className="absolute top-3 right-3 z-10 flex size-9 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-colors hover:bg-black/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <XIcon className="size-5" aria-hidden />
    </Close>
  );

  if (phone) {
    return (
      <Drawer.Root open={open} onOpenChange={onOpenChange}>
        <Drawer.Portal>
          <Drawer.Backdrop className="fixed inset-0 z-50 min-h-dvh bg-black opacity-[calc(0.7*(1-var(--drawer-swipe-progress)))] transition-opacity duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-swiping:duration-0 data-ending-style:opacity-0 data-starting-style:opacity-0 supports-[-webkit-touch-callout:none]:absolute" />
          <Drawer.Viewport className="fixed inset-0 z-50 flex items-end justify-center">
            <Drawer.Popup className="relative -mb-[3rem] w-full overflow-hidden rounded-t-2xl bg-background pb-[calc(env(safe-area-inset-bottom,0px)+3rem)] text-foreground outline-none [transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-[450ms] ease-[cubic-bezier(0.32,0.72,0,1)] data-swiping:select-none data-ending-style:[transform:translateY(calc(100%-3rem+2px))] data-starting-style:[transform:translateY(calc(100%-3rem+2px))]">
              {/* Swipe handle */}
              <div aria-hidden className="absolute top-2 left-1/2 z-10 h-1 w-12 -translate-x-1/2 rounded-full bg-white/70" />
              {closeButton(Drawer.Close)}
              <Drawer.Content>{body(Drawer.Title, Drawer.Close)}</Drawer.Content>
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.Root>
    );
  }

  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/80 duration-150 supports-backdrop-filter:backdrop-blur-xs data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Popup className="fixed top-1/2 left-1/2 z-50 w-[min(32rem,calc(100vw-2rem),calc((100svh-9rem)))] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-xl bg-background text-foreground shadow-2xl ring-1 ring-foreground/10 outline-none duration-150 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          {closeButton(DialogPrimitive.Close)}
          {body(DialogPrimitive.Title, DialogPrimitive.Close)}
        </DialogPrimitive.Popup>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

/** Phone-sized screen? null until known (first render on the client). */
function useIsPhone() {
  const [phone, setPhone] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const update = () => setPhone(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return phone;
}

/**
 * Opens on the reel cover with a big play button. Tapping it plays the video with sound
 * (browsers allow sound only after a tap), and nothing is downloaded until then.
 */
function CoverVideo() {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="relative aspect-square w-full bg-black">
      <video
        src="/video/parai-launch.mp4"
        poster="/video/parai-launch-poster.jpg"
        playsInline
        controls={playing}
        preload="none"
        onPlay={() => setPlaying(true)}
        className="size-full"
      />
      {!playing && (
        <button
          type="button"
          aria-label="Play the launch video"
          onClick={(e) => void (e.currentTarget.previousElementSibling as HTMLVideoElement).play()}
          className="group absolute inset-0 flex items-center justify-center focus-visible:outline-none"
        >
          <span className="flex size-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-xl ring-4 ring-white/30 transition-transform group-hover:scale-110 group-focus-visible:ring-white sm:size-20">
            <PlayIcon className="ml-1 size-7 fill-current sm:size-9" aria-hidden />
          </span>
        </button>
      )}
    </div>
  );
}
