// Cardboard box that drops across the page when the merch section enters the viewport.
// Markup taken from the reference bundle.
export const BOX_SVG = `<svg viewBox="0 0 220 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    <linearGradient id="bx-front" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#c99a63"/><stop offset="1" stop-color="#a97a45"/>
    </linearGradient>
    <linearGradient id="bx-side" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#93652f"/><stop offset="1" stop-color="#7d5427"/>
    </linearGradient>
  </defs>
  <!-- top -->
  <polygon points="10,40 60,10 210,10 160,40" fill="#d8ac76"/>
  <polygon points="85,40 135,10 150,10 100,40" fill="#e8d9b8" opacity=".85"/>
  <!-- side -->
  <polygon points="160,40 210,10 210,150 160,180" fill="url(#bx-side)"/>
  <!-- front -->
  <rect x="10" y="40" width="150" height="140" fill="url(#bx-front)"/>
  <rect x="78" y="40" width="22" height="46" fill="#e8d9b8" opacity=".85"/>
  <!-- edges -->
  <path d="M10 40 L60 10 L210 10 L210 150 L160 180 L10 180 Z M160 40 L210 10 M160 40 L160 180 M10 40 L160 40" fill="none" stroke="#5e3f1c" stroke-width="2" stroke-linejoin="round"/>
</svg>`;
