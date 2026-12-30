import type { Metadata, Viewport } from "next";
import { Fraunces, Public_Sans } from "next/font/google";
import "./globals.css";
import { Nav } from "@/components/Nav";

// Fraunces for headings and figures over Public Sans, the owner's pick on
// December 30, 2026 in place of Saira, which read as a stock default.
const ironBody = Public_Sans({ subsets: ["latin"], variable: "--font-iron-body" });
const ironDisplay = Fraunces({
  subsets: ["latin"],
  axes: ["opsz"],
  variable: "--font-iron-display",
});

export const metadata: Metadata = {
  title: "Health",
  description:
    "Daily calorie and protein tracking against your own recipes, and lifting against a December deadline.",
};

export const viewport: Viewport = {
  // The bar in light. `Nav` keeps it on the bar's colour after that.
  themeColor: "#f7f6f3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${ironBody.variable} ${ironDisplay.variable}`}>
      <head>
        {/* Apply the stored theme before paint so there's no flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem('nc-theme');if(t)document.documentElement.setAttribute('data-theme',t)}catch(e){}`,
          }}
        />
      </head>
      <body>
        <Nav />
        <main className="mx-auto w-full max-w-6xl px-4 pb-24 pt-6 sm:px-6">
          {children}
        </main>
      </body>
    </html>
  );
}
