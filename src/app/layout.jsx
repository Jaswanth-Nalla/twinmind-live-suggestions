import "./globals.css";

export const metadata = {
  title: "TwinMind Live Suggestions",
  description: "Real-time AI meeting copilot",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
