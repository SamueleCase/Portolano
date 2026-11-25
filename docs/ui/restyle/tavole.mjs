// Screenshots of the restyle boards, for the verifiers: every element with a
// `data-screen-label` of the `.dc.html` files becomes `<out>/<label>.png`.
//
// The boards load React, Babel and the fonts from public CDNs, so this needs
// the network; the app itself never does (README of the handoff, rule 5).
//
// Run it from `frontend/`, which provides Playwright:
//   node ../docs/ui/restyle/tavole.mjs ../design_handoff_portolano_restyle/design <out>
import fs from "node:fs";
import http from "node:http";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(path.join(process.cwd(), "package.json"));
const { webkit } = require("playwright");

const [designDir, outDir] = process.argv.slice(2).map((p) => path.resolve(p));
if (!designDir || !outDir) {
  console.error("usage: node tavole.mjs <design dir> <output dir>");
  process.exit(2);
}
fs.mkdirSync(outDir, { recursive: true });

const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
};

// A static server limited to the design folder: the boards fetch their
// scripts and styles by relative URL, which `file://` would not allow.
const server = http
  .createServer((request, response) => {
    const file = path.join(
      designDir,
      decodeURIComponent(request.url.split("?")[0]),
    );
    const inside = file.startsWith(designDir + path.sep);
    if (!inside || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      response.writeHead(404);
      response.end();
      return;
    }
    response.writeHead(200, {
      "content-type": types[path.extname(file)] ?? "application/octet-stream",
    });
    fs.createReadStream(file).pipe(response);
  })
  .listen(0);
const { port } = server.address();

const browser = await webkit.launch();
const page = await browser.newPage({ viewport: { width: 1600, height: 1000 } });
for (const file of fs
  .readdirSync(designDir)
  .filter((name) => name.endsWith(".dc.html"))) {
  await page.goto(`http://localhost:${port}/${encodeURIComponent(file)}`);
  // The boards compile their JSX in the page and then play the entrances.
  await page.waitForTimeout(6000);
  const boards = await page.$$("[data-screen-label]");
  if (boards.length === 0) {
    await page.screenshot({
      path: path.join(outDir, `${file.replace(/\W+/g, "_")}.png`),
      fullPage: true,
    });
  }
  for (const board of boards) {
    const label = await board.getAttribute("data-screen-label");
    await board.scrollIntoViewIfNeeded();
    await page.waitForTimeout(2500);
    await board.screenshot({
      path: path.join(outDir, `${label.replace(/\W+/g, "_")}.png`),
    });
  }
  console.log(`${file}: ${boards.length} boards`);
}
await browser.close();
server.close();
