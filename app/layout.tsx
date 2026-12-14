import "./globals.css";
export const metadata = { title: "AI Hub", description: "Free-tier model router and usage monitor" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
