/** Bounces the icon of a like or bookmark button that was just pressed. */
export function popIcon(event?: React.MouseEvent) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  event?.currentTarget
    .querySelector("svg")
    ?.animate(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.35)" },
        { transform: "scale(1)" },
      ],
      { duration: 230, easing: "ease-out" },
    );
}
