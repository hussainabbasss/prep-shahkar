import { liteAdaptor } from "mathjax-full/js/adaptors/liteAdaptor.js";
import { RegisterHTMLHandler } from "mathjax-full/js/handlers/html.js";
import { TeX } from "mathjax-full/js/input/tex.js";
import "mathjax-full/js/input/tex/ams/AmsConfiguration.js";
import "mathjax-full/js/input/tex/base/BaseConfiguration.js";
import "mathjax-full/js/input/tex/boldsymbol/BoldsymbolConfiguration.js";
import "mathjax-full/js/input/tex/cancel/CancelConfiguration.js";
import "mathjax-full/js/input/tex/newcommand/NewcommandConfiguration.js";
import { mathjax } from "mathjax-full/js/mathjax.js";
import { SVG } from "mathjax-full/js/output/svg.js";

/** LaTeX as an SVG picture, measured in ems so it can sit on a line of text. */
export type MathBox = { svg: string; width: number; height: number; depth: number };

const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const doc = mathjax.document("", {
  InputJax: new TeX({ packages: ["base", "ams", "newcommand", "boldsymbol", "cancel"], formatError: (_: unknown, e: Error) => { throw e; } }),
  OutputJax: new SVG({ fontCache: "none" }),
});

/** Returns null when the LaTeX can't be drawn, so the caller can print the source instead. */
export function mathBox(tex: string, display: boolean): MathBox | null {
  try {
    const svg = adaptor.innerHTML(doc.convert(tex, { display }));
    const box = /viewBox="([-\d.]+) ([-\d.]+) ([-\d.]+) ([-\d.]+)"/.exec(svg)?.slice(1).map(Number);
    if (!box) return null;
    const [, top, width, height] = box;
    return { svg, width: width / 1000, height: -top / 1000, depth: (height + top) / 1000 };
  } catch {
    return null;
  }
}
