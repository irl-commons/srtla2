// Open the served pages in Chromium, in both colour schemes and several sizes, and check them.
// Usage: node checks/browser.ts FOLDER, with the path of another Chromium in CHROMIUM if needed

import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { type Browser, chromium, type Page } from "playwright-core";

const PAGES = ["index.html", "implementations/index.html"];
const COLOR_SCHEMES = ["light", "dark"] as const;
const SIZES = [
  { width: 1280, height: 800 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 320, height: 640 },
];
const TEXT_SIZES = [16, 32];
const SMALLEST_TEXT = 11;
const SCROLLING_WIDTH = 700;
const AXE = fileURLToPath(import.meta.resolve("axe-core/axe.min.js"));

// Functions that run in the page

async function axeViolations(): Promise<string[]> {
  const { axe } = window as unknown as { axe: typeof import("axe-core") };
  const { violations } = await axe.run();
  return violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target}`));
}

function tooWide(figuresMayScroll: boolean): string[] {
  const parts = [document.documentElement, ...(figuresMayScroll ? [] : document.querySelectorAll("figure"))];
  const scrolling = parts.filter((element) => element.scrollWidth > element.clientWidth);
  return scrolling.map((element) => `${element.localName} ${element.id} is too wide`);
}

function tooSmall(smallest: number): string[] {
  const scale = (element: Element) => (element instanceof SVGGraphicsElement && element.getScreenCTM()?.a) || 1;
  const size = (element: Element) => Number.parseFloat(getComputedStyle(element).fontSize) * scale(element);
  const texts = [...document.querySelectorAll("svg text, pre, td, p, a")];
  return texts.filter((element) => size(element) < smallest).map((element) => `${element.textContent} is too small`);
}

/** The focused link, if the link back to the contents covers it. */
function coveredLink(): string[] {
  const cover = document.querySelector(".to-contents");
  const focused = document.activeElement;
  if (!cover || !focused?.matches("a:not(.to-contents)")) return [];
  const { left, right, top, bottom } = cover.getBoundingClientRect();
  const boxes = [...focused.getClientRects()];
  const isCovered = boxes.some((box) => box.right > left && box.left < right && box.bottom > top && box.top < bottom);
  return isCovered ? [`${focused.outerHTML} is covered`] : [];
}

async function coveredLinks(page: Page): Promise<string[]> {
  const covered: string[] = [];
  if (!(await page.locator(".to-contents").isVisible())) return covered;
  const stops = await page.locator("a, [tabindex]").count();
  for (let stop = 0; stop < stops; stop++) {
    await page.keyboard.press("Tab");
    covered.push(...(await page.evaluate(coveredLink)));
  }
  return covered;
}

type Options = { viewport: { width: number; height: number }; colorScheme: "light" | "dark"; textSize: number };

async function problems(browser: Browser, url: string, options: Options): Promise<string[]> {
  const { viewport, colorScheme, textSize } = options;
  const page = await browser.newPage({ viewport, colorScheme });
  const session = await page.context().newCDPSession(page);
  await session.send("Page.setFontSizes", { fontSizes: { standard: textSize } });
  await page.goto(url);
  await page.addScriptTag({ path: AXE });
  const found = [
    ...(await page.evaluate(axeViolations)),
    ...(await page.evaluate(tooWide, viewport.width < SCROLLING_WIDTH || textSize > 16)),
    ...(await page.evaluate(tooSmall, SMALLEST_TEXT)),
    ...(await coveredLinks(page)),
  ];
  await page.close();
  return found.map((problem) => `${url} ${viewport.width} px ${colorScheme} text ${textSize} px: ${problem}`);
}

async function allProblems(browser: Browser, folder: string): Promise<string[]> {
  const found: string[] = [];
  for (const url of PAGES.map((name) => pathToFileURL(resolve(folder, name)).href)) {
    for (const viewport of SIZES) {
      for (const colorScheme of COLOR_SCHEMES) {
        for (const textSize of TEXT_SIZES) {
          found.push(...(await problems(browser, url, { viewport, colorScheme, textSize })));
        }
      }
    }
  }
  return found;
}

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
const found = await allProblems(browser, process.argv[2] ?? "").finally(() => browser.close());
console.log(
  found.join("\n") || `ok  ${PAGES.length} pages in ${SIZES.length} widths, 2 colour schemes and 2 text sizes`,
);
process.exitCode = found.length ? 1 : 0;
