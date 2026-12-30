import { Signika_Negative } from "next/font/google";
import { scenes } from "@/lib/scenes";
import "./globals.css";
import Swarm from "./swarm";

const signika = Signika_Negative({ subsets: ["latin"], variable: "--signika" });

export const metadata = {
  metadataBase: new URL("https://mkazm.net"),
  title: { default: "mkazm", template: "%s | mkazm" },
  description: "Student and self-taught dev. Physics, compsci, literature, philosophy, and a lot of quotes.",
  openGraph: { siteName: "mkazm", type: "website" },
  twitter: { card: "summary_large_image" },
};

export const viewport = { themeColor: "#06060a", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={signika.variable}>
      <body>
        <Swarm scenes={scenes}>{children}</Swarm>
      </body>
    </html>
  );
}
