// Captures component covers using the per site rules in sites.ts.
//   npm run covers -- --system github-primer
//   npm run covers -- --component button
//   npm run covers -- --system github-primer --force
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { chromium, type Browser, type BrowserContext, type ElementHandle, type Frame, type Locator, type Page } from "playwright";
import sharp, { type OverlayOptions } from "sharp";
import validationJson from "../output/component-url-validation.json";
import { isRightPage, robotsAllows } from "./checks";
import { fullCover, normalizeCover, type Cover } from "./normalize-cover";
import { SITES, type SiteRule } from "./sites";

type Link = { systemId: string; canonicalComponentId: string; matchedComponentName: string; componentUrl: string };
type Status = "ok" | "wrong-page" | "dead" | "blocked" | "no-demo" | "rejected";
type Outcome = { status: Status; reason?: string; image?: string; background?: string };
// Things a person should look at, printed after the run.
const doubts: string[] = [];
type CoverRecord = Outcome & { url: string; date: string };

const ROOT = process.cwd();
const RESULTS_PATH = path.join(ROOT, "scripts", "output", "covers.json");
const REVIEW_DIR = path.join(ROOT, "scripts", "output", "cover-review");
const SITES_AT_ONCE = 5;
const PAGES_PER_SITE = 2;
const PAUSE_MS = 500;
const MAX_BOXES = 4;
// Same 3:2 shape as a cover.
const PANEL = { width: 630, height: 420 };
const USER_AGENT_ROBOTS = "Mozilla/5.0 (compatible; cover-capture)";

const { values: args } = parseArgs({
  options: { system: { type: "string" }, component: { type: "string" }, force: { type: "boolean", default: false } },
});

const records: Record<string, CoverRecord> = existsSync(RESULTS_PATH) ? JSON.parse(readFileSync(RESULTS_PATH, "utf8")) : {};
const keyOf = (link: Link) => `${link.systemId}::${link.matchedComponentName}`;
const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const imagePath = (link: Link) => `/component-covers/${link.systemId}/${slugOf(link.matchedComponentName)}.webp`;

function save(link: Link, outcome: Outcome) {
  records[keyOf(link)] = { ...outcome, url: link.componentUrl, date: new Date().toISOString().slice(0, 10) };
  const sorted = Object.fromEntries(Object.entries(records).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(RESULTS_PATH, JSON.stringify(sorted, null, 2) + "\n");
  console.log(`${outcome.status.padEnd(10)} ${keyOf(link)}${outcome.reason ? ` (${outcome.reason})` : ""}`);
}

async function inBatches<T>(items: T[], size: number, work: (item: T) => Promise<void>) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => {
    for (let item = queue.shift(); item !== undefined; item = queue.shift()) await work(item);
  }));
}

async function visit(page: Page, url: string) {
  const response = await page.goto(url, { waitUntil: "load", timeout: 25000 });
  await page.waitForLoadState("networkidle", { timeout: 1500 }).catch(() => undefined);
  return response;
}

// Headers and banners that float over the page would end up inside the crop.
// Anything inside a demo box is left alone.
async function hideOverlays(target: Page | Frame, demo: string, css?: string) {
  const frames = "frames" in target ? target.frames() : [target, ...target.childFrames()];
  if (css) {
    // A frame that never finishes loading would keep this waiting forever.
    await Promise.all(frames.map((frame) => Promise.race([new Promise((resolve) => setTimeout(resolve, 5000)), frame.evaluate((css) => {
      // Web components keep page styles out, so each one gets its own copy.
      const add = (root: Document | ShadowRoot) => {
        const style = document.createElement("style");
        style.textContent = css;
        (root instanceof Document ? root.head : root).append(style);
        for (const element of root.querySelectorAll("*")) if (element.shadowRoot) add(element.shadowRoot);
      };
      add(document);
    }, css).catch(() => undefined)])));
  }
  await target.evaluate((demo) => {
    // An open dialog, such as a cookie notice, blocks every click behind it. Closing it makes no choice.
    for (const dialog of document.querySelectorAll<HTMLDialogElement>("dialog:modal")) if (!dialog.closest(demo)) dialog.close();
    for (const element of document.querySelectorAll<HTMLElement>("body *")) {
      if (!["fixed", "sticky"].includes(getComputedStyle(element).position)) continue;
      if (element.closest(demo) || element.querySelector(demo)) continue;
      element.style.setProperty("visibility", "hidden", "important");
    }
  }, demo);
}

// The last match on screen, so a backdrop can be listed before the element that
// sits on it. Closed popups of later examples are often there but see-through.
async function openPopup(popups: Locator, page: Page) {
  const { width, height } = page.viewportSize()!;
  for (let i = (await popups.count()) - 1; i >= 0; i--) {
    const popup = popups.nth(i);
    if (!(await popup.evaluate((element) => element.checkVisibility({ opacityProperty: true, visibilityProperty: true })))) continue;
    const box = await popup.boundingBox();
    if (box && box.width > 0 && box.height > 0 && box.x < width && box.y < height && box.x + box.width > 0 && box.y + box.height > 0) return box;
  }
  return null;
}

// Leaves only the popup on the page. Works on elements instead of a stylesheet,
// because a popup inside a web component can hold content from outside of it.
async function isolate(popups: Locator, hide: boolean) {
  await popups.evaluateAll((all, hide) => {
    const shots = new Set<Element>(all);
    const up = (element: Element): Element | null => element.assignedSlot ?? element.parentElement ?? (element.getRootNode() as ShadowRoot).host ?? null;
    const around = new Set<Element>();
    for (const shot of shots) for (let node = up(shot); node; node = up(node)) around.add(node);
    const inside = (element: Element) => {
      for (let node: Element | null = element; node; node = up(node)) if (shots.has(node)) return true;
      return false;
    };
    const visit = (elements: Iterable<Element>) => {
      for (const element of elements) {
        const { style } = element as HTMLElement;
        const set = (name: string, value: string) => style?.setProperty(name, value, "important");
        if (inside(element)) { if (hide || style?.visibility === "hidden") set("visibility", "visible"); }
        else if (hide) set("visibility", "hidden");
        else if (around.has(element)) { set("border-color", "transparent"); set("background", "none"); set("box-shadow", "none"); }
        // Some menus close when their trigger is hidden, so only fade it.
        else set("opacity", "0");
        if (element.shadowRoot) visit(element.shadowRoot.querySelectorAll("*"));
      }
    };
    visit(document.querySelectorAll("body *"));
  }, hide);
}

const POPUP = /\b(dialog|modal|drawer|tooltip|popover|dropdown|menu)\b/i;

function store(link: Link, cover: Cover, opened: boolean): Outcome {
  const problems = [...cover.problems, ...(!opened && POPUP.test(link.matchedComponentName) ? ["popup may be closed"] : [])];
  if (problems.length > 0) doubts.push(`${keyOf(link)}: ${problems.join(", ")}`);
  const image = imagePath(link);
  const file = path.join(ROOT, "public", image);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, cover.webp);
  return { status: "ok", image, background: cover.background };
}

async function capture(context: BrowserContext, link: Link, rule: SiteRule): Promise<Outcome> {
  const { page: demoPage, demo: override, open, trigger, shot, freezeAt, css: ownCss } = rule.components?.[link.matchedComponentName] ?? {};
  const css = [rule.css, ownCss].filter(Boolean).join(" ") || undefined;
  const coversPage = override ? undefined : rule.coversPage;
  const demo = override ?? (coversPage ? `a[href$="${new URL(link.componentUrl).pathname}"] ${rule.demo}` : rule.demo!);
  // These rules already name the page or picture for each component by hand.
  const tied = coversPage || demoPage || (rule.pages && !Array.isArray(rule.pages));
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  try {
    if (freezeAt !== undefined) await page.emulateMedia({ reducedMotion: "no-preference" });
    const response = await visit(page, coversPage ?? demoPage ?? link.componentUrl);
    const status = response?.status() ?? 0;
    if ([401, 403, 429].includes(status)) return { status: "blocked", reason: `http ${status}` };
    if (status >= 400 && status !== rule.ignoreStatus) return { status: "dead", reason: `http ${status}` };

    // A page named by hand shows the demo itself, without the docs frame around it.
    const framePath = demoPage ? [] : rule.frame?.split(" >> ") ?? [];
    let target: Page | Frame = page;
    // "a >> b" means frame b inside frame a.
    for (const selector of framePath) {
      const handle: ElementHandle | null = await target.waitForSelector(selector, { timeout: 8000 }).catch(() => null);
      const frame: Frame | null | undefined = await handle?.contentFrame();
      if (!frame) return { status: "no-demo", reason: "docs frame missing" };
      target = frame;
    }
    const boxes = target.locator(demo).filter({ visible: true });
    await boxes.first().waitFor({ timeout: 4000 + 2 * (rule.wait ?? 0) }).catch(() => undefined);
    // Some sites only render a demo once it is scrolled near.
    for (let step = 0; step < 10 && (await boxes.count()) === 0; step++) {
      await page.mouse.move(640, 450);
      await page.mouse.wheel(0, 500);
      await page.waitForTimeout(400);
    }

    const headings = await target.locator("h1, h2").evaluateAll((all) => all.slice(0, 12).map((h) => h.textContent ?? ""));
    // On a covers page the selector already ties the picture to this component.
    if (!tied && !isRightPage({ requested: link.componentUrl, final: page.url(), title: await page.title(), headings, name: link.matchedComponentName })) {
      return { status: "wrong-page", reason: page.url() };
    }

    const count = Math.min(await boxes.count(), MAX_BOXES);
    if (count === 0) return { status: "no-demo" };
    await hideOverlays(page, framePath[0] ?? demo, css);
    if (target !== page) await hideOverlays(target, demo, css);

    // The first box is the basic example. Later ones are only a fallback.
    let reason = "";
    for (let i = 0; i < count; i++) {
      const box = boxes.nth(i);
      await box.scrollIntoViewIfNeeded({ timeout: 5000 }).catch(() => undefined);
      await page.waitForTimeout(900 + (rule.wait ?? 0));
      const textOnly = await box.evaluate((element) =>
        ((element as HTMLElement).innerText ?? element.textContent ?? "").trim().length > 400 && !element.querySelector("button, input, select, textarea, img, svg, iframe, table, [role]")
        // Web components keep their buttons and roles out of reach of the query above.
        && ![...element.querySelectorAll("*")].some((child) => child.localName.includes("-")));
      // A box picked by hand is right even when its example is only text.
      if (textOnly && !override) { reason = "text"; continue; }
      // Frames that loaded after the first pass need the CSS too.
      if (css) await hideOverlays(page, framePath[0] ?? demo, css);
      if (shot) {
        await box.evaluate((element) => element.scrollIntoView({ block: "center" }));
        // Menus close when the page scrolls, so let it settle before opening one.
        await page.waitForTimeout(400);
      }
      // Some demo boxes are a frame, and the button is in there.
      const inside = (await (await box.elementHandle())?.contentFrame())?.locator("body") ?? box;
      if (open === "rightclick") await box.click({ button: "right" });
      else if (open === "focus") await inside.locator(trigger ?? "a, button, input").first().focus();
      else if (open) {
        // Some tooltips ignore the first pointer event, because it only tells them a mouse is in use.
        await page.mouse.move(5, 5);
        await inside.locator(trigger ?? "button, [role=button]").filter({ visible: true }).first()[open]();
      }
      if (open) await page.waitForTimeout(800 + (rule.wait ?? 0));
      // A closed popup already on the page was hidden with the other overlays above.
      if (shot) {
        await target.locator(shot).evaluateAll((all) => all.forEach((element) => {
          for (let node: HTMLElement | null = element as HTMLElement; node; node = node.parentElement) node.style.removeProperty("visibility");
        }));
      }
      if (freezeAt !== undefined) {
        await box.evaluate((element, time) => element.getAnimations({ subtree: true }).forEach((animation) => { animation.pause(); animation.currentTime = time; }), freezeAt);
      }
      let png: Buffer;
      if (shot) {
        const bounds = await openPopup(target.locator(shot), page);
        if (!bounds) return { status: "no-demo", reason: "popup did not open" };
        const { width, height } = page.viewportSize()!;
        const wide = bounds.width >= width;
        // Some drawers float with a small gap around them.
        const tall = bounds.height >= height * 0.95;
        if (wide || tall) {
          await isolate(target.locator(shot), true);
          // Some popups fade between the two.
          await page.waitForTimeout(400);
          // An overlay with its dimmed page around it already has the cover's shape.
          const x = wide && tall ? (width - PANEL.width) / 2 : wide ? 0 : Math.max(0, bounds.x + bounds.width - PANEL.width);
          const y = wide && tall ? (height - PANEL.height) / 2 : wide && bounds.y > 0 ? height - PANEL.height : 0;
          return store(link, await fullCover(await page.screenshot({ clip: { x, y, ...PANEL } })), true);
        }
        await isolate(target.locator(shot), false);
        await page.waitForTimeout(400);
        png = await page.screenshot({ clip: { x: bounds.x - 32, y: bounds.y - 32, width: bounds.width + 64, height: bounds.height + 64 } });
      } else png = await box.screenshot({ animations: freezeAt === undefined ? "disabled" : "allow", timeout: 10000 });
      const cover = await normalizeCover(png, rule.threshold);
      if (!cover) { reason = "blank"; continue; }

      return store(link, cover, Boolean(open));
    }
    return { status: "rejected", reason };
  } catch (error) {
    return { status: "no-demo", reason: (error as Error).message.split("\n")[0] };
  } finally {
    await page.close();
  }
}

// One labeled image per system, so a person can check a whole site at a glance.
async function contactSheet(systemId: string, links: Link[]) {
  const cells = await Promise.all(links.map(async (link) => {
    const record = records[keyOf(link)];
    const label = `${link.matchedComponentName}${record?.status === "ok" ? "" : ` [${record?.status ?? "not run"}]`}`;
    const cell = sharp({ create: { width: 300, height: 220, channels: 3, background: "#bbbbbb" } });
    const parts: OverlayOptions[] = [{ input: Buffer.from(`<svg width="300" height="24"><text x="6" y="17" font-family="Arial" font-size="13" font-weight="700">${label}</text></svg>`), left: 0, top: 0 }];
    if (record?.status === "ok") parts.push({ input: await sharp(path.join(ROOT, "public", record.image!)).resize(290, 190, { fit: "inside" }).toBuffer(), left: 5, top: 26 });
    return cell.composite(parts).png().toBuffer();
  }));
  mkdirSync(REVIEW_DIR, { recursive: true });
  await sharp({ create: { width: 1800, height: 220 * Math.ceil(cells.length / 6), channels: 3, background: "#ffffff" } })
    .composite(cells.map((input, i) => ({ input, left: (i % 6) * 300, top: Math.floor(i / 6) * 220 })))
    .png().toFile(path.join(REVIEW_DIR, `${systemId}.png`));
}

async function runSystem(browser: Browser, systemId: string, links: Link[]) {
  const rule = SITES[systemId];
  const robots = await fetch(new URL("/robots.txt", links[0].componentUrl), { headers: { "user-agent": USER_AGENT_ROBOTS }, signal: AbortSignal.timeout(8000) })
    .then((response) => (response.ok ? response.text() : ""), () => "");
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, locale: "en-US", deviceScaleFactor: 3, reducedMotion: "reduce" });
  // tsx wraps named functions in this helper, which pages do not have.
  await context.addInitScript("globalThis.__name ??= (value) => value");
  if (rule.visitTwice) {
    const page = await context.newPage();
    await visit(page, links[0].componentUrl).catch(() => undefined);
    await page.close();
  }
  // Forget covers for links that no longer exist.
  const current = new Set(links.map(keyOf));
  for (const key of args.component ? [] : Object.keys(records)) {
    if (!key.startsWith(`${systemId}::`) || current.has(key)) continue;
    const { image } = records[key];
    if (image) rmSync(path.join(ROOT, "public", image), { force: true });
    delete records[key];
  }
  // Being told to slow down ends this site for the run and keeps earlier covers.
  let stopped = false;
  await inBatches(links, rule.pause ? 1 : PAGES_PER_SITE, async (link) => {
    if (rule.reject?.includes(link.matchedComponentName)) {
      rmSync(path.join(ROOT, "public", imagePath(link)), { force: true });
      return save(link, { status: "rejected", reason: "review" });
    }
    if (records[keyOf(link)]?.status === "ok" && !args.force) return;
    if (!robotsAllows(robots, link.componentUrl)) return save(link, { status: "blocked", reason: "robots.txt" });
    if (stopped) return;
    const outcome = await capture(context, link, rule);
    // The run was interrupted. That says nothing about the page.
    if (!browser.isConnected() || outcome.reason?.includes("has been closed")) return;
    if (outcome.reason === "http 429") {
      if (!stopped) console.warn(`${systemId}: rate limited, stopping. Run it again later.`);
      stopped = true;
      return;
    }
    save(link, outcome);
    await new Promise((resolve) => setTimeout(resolve, rule.pause ?? PAUSE_MS));
  });
  await context.close();
  await contactSheet(systemId, links);
}

async function main() {
  const systems = args.system?.split(",");
  const missing = systems?.filter((id) => !SITES[id]?.demo) ?? [];
  if (missing.length > 0) throw new Error(`No demo rule in sites.ts for: ${missing.join(", ")}`);

  // The same page can match several component types. It only needs one capture.
  const bySystem = new Map<string, Map<string, Link>>();
  for (const link of (validationJson as { relationships: Link[] }).relationships) {
    const rule = SITES[link.systemId];
    if (!rule?.demo || rule.skip || (systems && !systems.includes(link.systemId))) continue;
    if (args.component && link.canonicalComponentId !== args.component) continue;
    if (!bySystem.has(link.systemId)) bySystem.set(link.systemId, new Map());
    bySystem.get(link.systemId)!.set(keyOf(link), link);
  }

  const browser = await chromium.launch();
  await inBatches([...bySystem], SITES_AT_ONCE, ([id, links]) => runSystem(browser, id, [...links.values()]));
  await browser.close();

  // Runs for every system, new ones included. These still need a person to look.
  if (doubts.length > 0) console.log(`\nCheck by eye (${doubts.length}):\n${doubts.sort().join("\n")}\n`);
  for (const [id, links] of bySystem) {
    const good = [...links.keys()].filter((key) => records[key]?.status === "ok").length;
    console.log(`${id}: ${good}/${links.size}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
