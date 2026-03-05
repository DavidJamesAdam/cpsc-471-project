import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pantry: Recipe & Grocery Manager",
  description: "Track your ingredients, create recipes, and generate grocery lists automatically.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}