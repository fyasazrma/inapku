import localFont from "next/font/local";
import "./globals.css";

const dmSerifDisplay = localFont({
  src: "./fonts/DMSerifDisplay-Regular.ttf",
  weight: "400",
  style: "normal",
  variable: "--font-dm-serif-display",
  display: "swap",
});

const manrope = localFont({
  src: "./fonts/Manrope-Variable.ttf",
  weight: "400 700",
  style: "normal",
  variable: "--font-manrope",
  display: "swap",
});

export const metadata = {
  title: "InapKu — Penginapan Nyaman & Hangat",
  description:
    "Pulang sejenak di InapKu. Penginapan dengan suasana hangat, kamar nyaman, dan pemandangan menenangkan.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      className={`${dmSerifDisplay.variable} ${manrope.variable}`}
    >
      <body className="min-h-screen bg-bg text-ink font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
