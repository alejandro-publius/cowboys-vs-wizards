// Runs inside the page, including the browser replay that denies WebGL.
export async function checkTitleArt() {
  const page = document.scrollingElement;
  if (page.scrollWidth > innerWidth || page.scrollHeight > innerHeight) {
    throw new Error(`The opening needs ${page.scrollWidth}×${page.scrollHeight} at ${innerWidth}×${innerHeight}`);
  }
  const title = document.querySelector("#title-screen");
  const art = title.querySelector(".opening-stage");
  if (!art?.checkVisibility()) throw new Error("Hidden Showdown illustration");
  const frame = art.getBoundingClientRect();
  if (frame.left < 0 || frame.top < 0 || frame.right > innerWidth + 1 || frame.bottom > innerHeight + 1) {
    throw new Error(`Showdown illustration outside the viewport: ${JSON.stringify(frame)}`);
  }
  const source = getComputedStyle(art).backgroundImage.match(/^url\("(data:image\/webp;[^"]+)"\)$/)?.[1];
  if (!source) throw new Error("Missing embedded Showdown illustration");
  const image = new Image();
  image.src = source;
  await image.decode();
  if (image.naturalWidth !== 1672 || image.naturalHeight !== 941) {
    throw new Error("Unexpected Showdown title artwork");
  }
  const crop = document.body.hasAttribute("data-showdown-retro") ? 369 : 710;
  if (Math.abs(frame.height - frame.width * crop / 1672) > 1) {
    throw new Error("The Showdown illustration must keep its proportions");
  }
  if (art.getAttribute("aria-hidden") !== "true" || !/Cowboys vs. Wizards\s+Showdown/.test(title.querySelector("h1").textContent)) {
    throw new Error("The illustrated title needs a live heading");
  }
  const atmosphere = art.querySelector(".opening-atmosphere");
  if (matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)").matches) {
    if (atmosphere.checkVisibility()) throw new Error("The title should use the still painting");
  } else {
    const painting = atmosphere.getBoundingClientRect();
    // Reference points measured on the original painting, before the responsive crop.
    for (const [selector, x, y] of [[".opening-bullet", 833, 530], [".opening-crystal", 925, 536]]) {
      const box = atmosphere.querySelector(selector).getBoundingClientRect();
      const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
      if (Math.abs(cx - painting.x - painting.width * x / 1672) > 2 ||
          Math.abs(cy - painting.y - painting.height * y / 941) > 2 ||
          cy < frame.top || cy > frame.bottom) throw new Error(`Title light left its painted subject: ${selector}`);
    }
  }
  for (const button of title.querySelectorAll("nav button")) {
    const bounds = button.getBoundingClientRect();
    const center = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    if (bounds.width < 44 || bounds.height < 44 || !button.contains(center)) {
      throw new Error(`Covered or undersized menu button: ${button.id}`);
    }
  }
}
