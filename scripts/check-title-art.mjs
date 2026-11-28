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
  const full = title.querySelector("#menu-saloon") &&
    matchMedia("(min-width: 1050px) and (min-height: 620px) and (forced-colors: none)").matches;
  if (Math.abs(frame.height - frame.width * (full ? 941 : 710) / 1672) > 1) {
    throw new Error("The Showdown illustration must keep its proportions");
  }
  if (art.getAttribute("aria-hidden") !== "true" || !/Cowboys vs. Wizards\s+Showdown/.test(title.querySelector("h1").textContent)) {
    throw new Error("The illustrated title needs a live heading");
  }
  for (const button of title.querySelectorAll("nav button")) {
    const bounds = button.getBoundingClientRect();
    const center = document.elementFromPoint(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    if (bounds.width < 44 || bounds.height < 44 || !button.contains(center)) {
      throw new Error(`Covered or undersized menu button: ${button.id}`);
    }
  }
}
