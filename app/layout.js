import { Shippori_Mincho_B1 } from "next/font/google";
import "./globals.css";

// One typeface for the whole site. It covers Japanese and accented Latin
// letters too, so quotes in other languages still look right.
const mincho = Shippori_Mincho_B1({
  weight: "700",
  subsets: ["latin", "latin-ext"],
  variable: "--mincho",
});

export const metadata = {
  title: { default: "mkazm", template: "%s | mkazm" },
  description:
    "Student and self-taught dev. Physics, compsci, literature, philosophy, and a lot of quotes.",
};

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#18232e" },
    { media: "(prefers-color-scheme: dark)", color: "#070d13" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={mincho.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
