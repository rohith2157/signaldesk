import type { Metadata } from "next";
import { EB_Garamond, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-eb-garamond",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "SignalDesk — High-Intent Indian Startup Discovery & Grounded Outreach",
    template: "%s | SignalDesk",
  },
  description:
    "Open-source, zero-paid-API startup discovery & founder outreach workspace for Indian Startups. Rarity-weighted bilateral ranking, $0.00/1k MX/SMTP verification, and grounded [ai.connection] drafting.",
};

const THEME_INIT_SCRIPT = `(function(){try{var s=localStorage.getItem("signaldesk-theme")||localStorage.getItem("mapped-theme");var d=s==="dark"||(!s&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.dataset.theme=d?"dark":"light";}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ebGaramond.variable} ${plusJakartaSans.variable} ${jetBrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen bg-[#f3f5f8] text-[#14171c] dark:bg-[#050505] dark:text-[#f5f5f5] font-sans antialiased selection:bg-[#0032ff]/15 selection:text-[#0032ff] dark:selection:text-[#9db1ff]">
        {children}
      </body>
    </html>
  );
}
