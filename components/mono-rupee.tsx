import { Fragment } from "react";

/**
 * A price (or any text) with its ₹ signs set in Geist Mono. The site font, JetBrains Mono, has
 * no ₹, so the browser would otherwise draw it in a fallback font that isn't monospaced.
 */
export function MonoRupee({ text }: { text: string }) {
  const parts = text.split("₹");
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && <span className="font-mono">₹</span>}
          {part}
        </Fragment>
      ))}
    </>
  );
}
