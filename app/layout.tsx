import type { Metadata } from "next";
import {
  Bricolage_Grotesque,
  Caveat_Brush,
  Instrument_Sans,
  Instrument_Serif,
  Space_Mono,
} from "next/font/google";
import { MotionProvider } from "@/components/motion-provider";
import { AccountProvider } from "@/lib/account";
import { EventChatbot } from "@/components/chat/event-chatbot";
import { NavigationProgress } from "@/components/navigation-progress";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  weight: "800",
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-display",
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: true,
  adjustFontFallback: true,
  variable: "--font-body",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: "italic",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-serif",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-mono",
});

const caveatBrush = Caveat_Brush({
  subsets: ["latin"],
  weight: "400",
  display: "swap",
  preload: false,
  adjustFontFallback: true,
  variable: "--font-hand",
});

export const metadata: Metadata = {
  title: "The Agent Trio — AI Event Planner",
  description:
    "Three AI agents (Mastermind, Workhorse, and Devil's Advocate) debate, validate, and build your event schedule, INR budget split, and checklist.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${bricolage.variable} ${instrumentSans.variable} ${instrumentSerif.variable} ${spaceMono.variable} ${caveatBrush.variable}`}
    >
      <body className="antialiased">
        <AccountProvider>
          <MotionProvider>
            <NavigationProgress />
            {children}
            <EventChatbot />
          </MotionProvider>
        </AccountProvider>
      </body>
    </html>
  );
}
