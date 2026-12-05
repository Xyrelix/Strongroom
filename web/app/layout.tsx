import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Strongroom · multisig treasuries for Gno.land",
  description: "k-of-n safes with timelocks, spend allowances and realm governance on Gno.land.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
