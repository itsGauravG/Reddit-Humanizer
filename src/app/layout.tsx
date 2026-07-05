import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Reddit Humanizer | Internal Tool",
  description: "AI content humanization pipeline for Reddit posts and comments",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-brand-dark text-brand-text antialiased">
        {children}
      </body>
    </html>
  );
}
