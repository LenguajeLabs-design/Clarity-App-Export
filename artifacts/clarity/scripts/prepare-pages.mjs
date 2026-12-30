import { createHash } from "node:crypto";
import { copyFile, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const output = fileURLToPath(new URL("../dist/public/", import.meta.url));
// Physical entry pages preserve clean direct links without hash routing or a
// 404 redirect. Keep this list aligned with App.tsx when introducing routes.
for (const route of ["today", "inbox", "projects", "upcoming", "review", "done", "settings"]) {
  await mkdir(path.join(output, route), { recursive: true });
  await copyFile(path.join(output, "index.html"), path.join(output, route, "index.html"));
}
await copyFile(path.join(output, "index.html"), path.join(output, "404.html"));
await writeFile(path.join(output, ".nojekyll"), "");

// Service worker: everything needed to open the app, listed by its final name.
const base = process.env.BASE_PATH ? `/${process.env.BASE_PATH.replace(/^\/+|\/+$/g, "")}/`.replace("//", "/") : "/";
const page = await readFile(path.join(output, "index.html"), "utf8");
const files = [
  ...(await readdir(path.join(output, "assets"))).filter((name) => !name.endsWith(".map")).map((name) => `assets/${name}`),
  "manifest.json", "clarity-ripple-v3.svg", "clarity-ripple-v3-192.png",
];
const hash = createHash("sha256").update(page);
for (const file of files) hash.update(file).update(await readFile(path.join(output, file)));
const values = {
  __VERSION__: hash.digest("hex").slice(0, 16),
  __BASE__: base,
  __ASSETS__: files.map((file) => base + file),
  __PAGE__: page,
};
const template = await readFile(new URL("./service-worker.template.js", import.meta.url), "utf8");
const worker = template.replace(/__(?:VERSION|BASE|ASSETS|PAGE)__/g, (key) => JSON.stringify(values[key]));
await writeFile(path.join(output, "sw.js"), worker);
