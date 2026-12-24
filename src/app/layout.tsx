import type { Metadata } from "next";
import "./globals.css";
import { ChartBarIcon } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { LogoutButton } from "@/components/logout-button";

const title = "Developer Metrics";

// Apply the stored preference before first paint to avoid a light-theme flash.
const themeScript = `(() => {
  let theme = "system";
  try { theme = localStorage.getItem("devmetrics-theme") || "system"; } catch {}
  document.documentElement.classList.toggle("dark", theme === "dark" ||
    (theme !== "light" && window.matchMedia("(prefers-color-scheme: dark)").matches));
})();`;

export const metadata: Metadata = {
  title: `${title} Dashboard`,
  description: "GitHub developer productivity metrics",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="font-sans">
        <div className="flex min-h-screen flex-col bg-background">
          <header className="border-b">
            <div className="container mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-4">
              <h1 className="flex items-center text-xl font-semibold">
                <ChartBarIcon className="mr-2 h-6 w-6 text-green-600 dark:text-green-400" />
                {title}
              </h1>
              <nav className="flex flex-wrap items-center gap-4">
                <a href="/" className="text-sm hover:text-primary">
                  Dashboard
                </a>
                <a href="/config" className="text-sm hover:text-primary">
                  Config
                </a>
                <a href="/changelog" className="text-sm hover:text-primary">
                  Changelog
                </a>
                <ThemeToggle />
                <LogoutButton />
              </nav>
            </div>
          </header>
          <main className="container mx-auto flex-1 px-4 py-6">{children}</main>
          <footer className="mt-auto border-t">
            <div className="container mx-auto flex items-center justify-between px-4 py-4 text-sm text-muted-foreground">
              <div className="flex items-center">
                <ChartBarIcon className="mr-1 h-4 w-4 text-green-600 dark:text-green-400" />
                <span className="mr-1 font-medium">devmetrics</span> v0.2.0
              </div>
              <div className="flex gap-4">
                <a href="/changelog" className="hover:text-primary">
                  Changelog
                </a>
                <a
                  href="https://github.com/yourusername/devmetrics"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-primary"
                >
                  GitHub
                </a>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
