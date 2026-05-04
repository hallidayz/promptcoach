import "./globals.css";

export const metadata = {
  title: "CheckAlt Prompt Intelligence",
  description: "Internal AI prompt optimization tool — CheckAlt",
  robots: "noindex, nofollow",   // prevent search engine indexing of internal tool
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
