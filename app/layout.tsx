import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Schibsted_Grotesk } from "next/font/google";
import "./globals.css";
import { site } from "@/content/site";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { FooterGate } from "@/components/layout/FooterGate";
import { AmbientMount } from "@/components/fx/AmbientMount";
import { PageEnter } from "@/components/fx/PageEnter";
import { ExperienceRoot, PreloaderCounter } from "@/components/canvas/ExperienceRoot";

const grotesk = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
  display: "swap",
});

// Monospace is reserved for system readouts: the preloader counter and scene coordinates.
const readout = JetBrains_Mono({
  variable: "--font-readout",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "Vixonix: connect your data, decide with AI, get the work done", template: "%s | Vixonix" },
  description: site.description,
  icons: { icon: "/icon.svg" },
};

export const viewport: Viewport = {
  themeColor: "#0f1a24",
  colorScheme: "dark",
};

/**
 * Runs before first paint. Holds the page for the entrance sequence unless the visitor
 * prefers reduced motion or the low tier is forced. A timeout guarantees the page is
 * never left hidden if scripts fail.
 */
const introScript = `(function(){var d=document.documentElement;
var q=new URLSearchParams(location.search).get('quality');
var rm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
if(rm||q==='low'){d.dataset.intro='done';return;}
try{history.scrollRestoration='manual'}catch(e){}
d.dataset.intro='pending';
setTimeout(function(){if(d.dataset.intro==='pending')d.dataset.intro='done'},10000);})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-CA"
      className={`${grotesk.variable} ${readout.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: introScript }} />
      </head>
      <body className="min-h-dvh">
        <a
          href="#main"
          className="sr-only z-[60] rounded-[3px] bg-mist px-4 py-2 text-night focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <ExperienceRoot />
        <AmbientMount />
        <PageEnter />
        <PreloaderCounter />
        <Header />
        <main id="main" data-hide-during-intro className="relative z-10">
          {children}
        </main>
        <FooterGate>
          <Footer />
        </FooterGate>
      </body>
    </html>
  );
}
