import type { Metadata } from "next";
import { Archivo, Archivo_Narrow, Fraunces } from "next/font/google";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import "./globals.css";

const fraunces = Fraunces({ subsets: ["latin"], axes: ["SOFT", "WONK", "opsz"], variable: "--font-cooper" });
const archivo = Archivo({ subsets: ["latin"], variable: "--font-body" });
const archivoNarrow = Archivo_Narrow({ subsets: ["latin"], variable: "--font-narrow" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
  title: { default: "Torque Wire: Chicago car news", template: "%s · Torque Wire" },
  description: "The day's most important car story every morning, plus road tests and auto show coverage from Chicago.",
  openGraph: { siteName: "Torque Wire", type: "website" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${archivo.variable} ${archivoNarrow.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* Apply the saved "On the lift" layout before the first paint, so it doesn't flash. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("tw-feed-view")==="tiles")document.documentElement.dataset.feedView="tiles"}catch(e){}`,
          }}
        />
      </head>
      <body>
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
