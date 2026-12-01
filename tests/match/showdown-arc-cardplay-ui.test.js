// Component-level test of the actual guide and its two-step play controls with an in-memory DOM.
// This exercises interaction and visible text, without a browser, layout or navigation.
import assert from "node:assert/strict";
import test from "node:test";
import {arcCardplay} from "../../src/ui/showdown-3d/arc-cardplay.js";

class Element {
  constructor(tag) {
    this.tag = tag;
    this.children = [];
    this.dataset = {};
    this.style = {};
    this.attrs = {};
    this.listeners = {};
  }
  append(...nodes) { this.children.push(...nodes); }
  replaceChildren(...nodes) { this.children = nodes; }
  addEventListener(type, callback) { this.listeners[type] = callback; }
  setAttribute(key, value) { this.attrs[key] = value; }
  showModal() { this.open = true; }
  focus() {}
  scrollIntoView() {}
  *tree() {
    yield this;
    for (const child of this.children) yield* child.tree();
  }
  querySelector(selector) {
    return [...this.tree()].find(node => selector.startsWith(".")
      ? (node.className ?? "").split(" ").includes(selector.slice(1))
      : node.attrs["aria-current"] === "page");
  }
}

test("guide controls complete a chosen Gear search, a mill-and-recovery combo and a targeted Scorch", t => {
  const root = new Element("body");
  globalThis.matchMedia = () => ({matches:false});
  globalThis.document = {body:root, createElement:tag=>new Element(tag)};
  t.after(() => { delete globalThis.document; delete globalThis.matchMedia; });
  const click = text => {
    const control = [...root.tree()].find(node => node.tag === "button" && node.textContent === text);
    assert.ok(control, `visible button: ${text}`);
    control.listeners.click();
  };
  const card = type => {
    const control = [...root.tree()].find(node => node.dataset.card === type);
    assert.ok(control, `card in hand: ${type}`);
    control.listeners.click();
  };
  const reads = text => [...root.tree()].some(node => node.textContent?.includes(text));
  arcCardplay({standalone:true})();
  assert.ok(reads("The frontier supply run"));
  click("Play as Cowboys"); card("cowboy-express-quartermaster"); click("Summon");
  click("Survey Satchel"); card("cowboy-survey-satchel"); click("Equip Express Quartermaster · slot 1");
  assert.ok(reads("now carries Survey Satchel"));
  click("Card guide"); click("II · The Veiled Coast"); click("Play as Wizards");
  card("wizard-drowned-bellkeeper"); click("Summon"); click("Mill my deck");
  assert.ok(reads("Milled Headless Horseman and Imp"));
  card("wizard-message-in-a-bottle"); click("Cast"); click("Headless Horseman");
  assert.ok([...root.tree()].some(node => node.dataset.card === "wizard-headless-horseman"));
  click("Card guide"); click("III · Frostcrown Divide"); click("Play as Wizards");
  card("wizard-witchfire-ticket"); click("Cast on Sheriff · slot 1");
  assert.ok(reads("Scorch · 2 turns"));
  click("End turn"); assert.ok(reads("Your turn · 3"));
});
