// The illustrated title's "Try your own rule change" link. src/app.js needs a browser, so its wiring is checked from
// source and the address it builds is resolved with sitePageHref alone.
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {sitePageHref} from "../../src/ui/showdown-3d/site-page.js";

test("the title's rule-change link opens the one Balance Lab from /, /3d/, a local server and the staged files", () => {
  const app = readFileSync("src/app.js", "utf8");
  assert.ok(app.includes('lab.href = `${sitePageHref(document.baseURI, "replay/")}?lab=showdown`;'), "src/app.js builds the link this way");
  const labFrom = (page) => `${sitePageHref(page, "replay/")}?lab=showdown`;
  const site = "https://alejandro-publius.github.io/cowboys-vs-wizards/";
  for (const page of [site, `${site}?menu=1`, `${site}index.html?practice=0`, `${site}3d/`, `${site}3d/?menu=1#camp`, `${site}3d/index.html`]) {
    assert.equal(labFrom(page), `${site}replay/?lab=showdown`, page);
  }
  assert.equal(labFrom("http://127.0.0.1:4173/3d/"), "http://127.0.0.1:4173/replay/?lab=showdown");
  assert.equal(labFrom("file:///tmp/dist/web/3d/index.html"), "file:///tmp/dist/web/replay/index.html?lab=showdown");
});
