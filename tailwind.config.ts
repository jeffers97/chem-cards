import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: { extend: { fontFamily: { pixel: ["'Press Start 2P'", "monospace"], sans: ["Inter", "system-ui", "sans-serif"] } } },
} satisfies Config;
