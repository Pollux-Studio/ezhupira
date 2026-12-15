import type { SVGProps } from "react";

/**
 * Amazon's smile arrow on its own, cut from the svgl logo (@svgl/amazon-web-services, whose
 * full mark adds the "aws" letters). Used for the Kindle ebook on Amazon. The viewBox is the
 * two paths' measured bounds (x 2–302, y 113–181) plus a pixel of padding.
 */
const AmazonSmile = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="1 112 302 70" fill="#f90" aria-hidden {...props}>
    <path d="M274 144A220 220 0 0 1 4 124c-4-3-1-6 2-4a300 300 0 0 0 263 16c5-2 10 4 5 8z" />
    <path d="M287 128c-4-5-28-3-38-1-4 0-4-3-1-5 19-13 50-9 53-5 4 5-1 36-18 51-3 2-6 1-5-2 5-10 13-33 9-38z" />
  </svg>
);

export { AmazonSmile };
