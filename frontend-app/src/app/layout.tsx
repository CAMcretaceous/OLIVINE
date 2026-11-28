import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OLIVINE — AI-Powered Business Operating System",
  description: "Your business. Your language. Your AI.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark h-full antialiased">
      <body className="min-h-full bg-[#071426] text-[#EAF3FF] flex flex-col font-sans">
        {children}
      </body>
    </html>
  );
}
