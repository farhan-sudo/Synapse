import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import EmotionRegistry from "@/lib/registry";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Nebula - Spatial Canvas OS",
  description: "An infinite canvas for spatial thinking and organization",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetbrainsMono.variable} antialiased`}
      >
        <EmotionRegistry>{children}</EmotionRegistry>
      </body>
    </html>
  );
}
