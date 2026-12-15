import { splitForMallikai } from "@/lib/mallikai";

/**
 * Any Unicode Tamil text shown in Mallikai, converted on the fly (lib/mallikai.ts). English
 * words, numbers and symbols in it (UPI, ₹118, EZH-1001…) stay in the regular font. Screen
 * readers and search get the original Unicode text.
 */
export function TamilText({ text, className }: { text: string; className?: string }) {
  return (
    <>
      <span aria-hidden className={className}>
        {splitForMallikai(text).map((run, i) =>
          run.mallikai ? (
            // Mallikai draws small next to the Latin font, so it is set a little larger.
            <span key={i} className="font-mallikai font-normal" style={{ fontSize: "1.2em" }}>
              {run.text}
            </span>
          ) : (
            <span key={i}>{run.text}</span>
          )
        )}
      </span>
      <span className="sr-only">{text}</span>
    </>
  );
}
