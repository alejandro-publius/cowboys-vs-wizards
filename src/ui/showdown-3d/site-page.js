// The illustrated build is served at the site root and its /3d/ alias. Offline directories need index.html.
export function sitePageHref(base, directory) {
  const url = new URL(base);
  url.search = "";
  url.hash = "";
  url.pathname = url.pathname.replace(/[^/]*$/, "").replace(/3d\/$/, "") + directory + (url.protocol === "file:" ? "index.html" : "");
  return url.href;
}

export const pokerHref = base => sitePageHref(base, "poker/");
