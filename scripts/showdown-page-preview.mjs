const site = "https://alejandro-publius.github.io/cowboys-vs-wizards/";
const artwork = new URL("showdown-preview.webp", site).href;

// Build-time HTML for crawlers that do not run the game. /3d/ serves the same bytes as the root.
export function pagePreview(path, title, description) {
  const url = new URL(path, site).href;
  return `<meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Cowboys vs. Wizards">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${artwork}">
  <meta property="og:image:alt" content="The illustrated Showdown title with the Cowboy and Wizard facing off.">
  <meta name="twitter:card" content="summary_large_image">`;
}
