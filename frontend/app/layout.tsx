import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";

export const metadata: Metadata = {
  title: "Pantry: Recipe & Grocery Manager",
  description:
    "Track your ingredients, create recipes, and generate grocery lists automatically.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Toaster
          position="bottom-right"
          reverseOrder={true}
          toastOptions={{
            style: { background: "var(--accent-green-light)", color: "#fff" },
          }}
        />
        {children}
      </body>
    </html>
  );
}
