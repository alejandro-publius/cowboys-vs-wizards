const frame = document.querySelector("#proof-frame");
const status = document.querySelector("#proof-state");
const choices = Array.from(document.querySelectorAll("button[data-frame]"));
for (const choice of choices) {
  choice.addEventListener("click", () => {
    const hit = choice.dataset.frame === "contact";
    const life = hit ? 1 : 3;
    frame.src = hit ? "contact.webp" : "before.webp";
    frame.alt = `Unity render. Skeleton and brass camp bell each have ${life} life ${hit ? "at" : "before"} contact.`;
    status.textContent = `Frame ${hit ? 60 : 59}. Skeleton ${life} life. Brass camp bell ${life} life.`;
    for (const button of choices) button.setAttribute("aria-pressed", String(button === choice));
  });
}
