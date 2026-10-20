import type { Metadata, Viewport } from "next";
import "@/styles/design-system.css";
import { AuthProvider } from "@/contexts/AuthContext";
import { ConnectivityProvider } from "@/contexts/ConnectivityContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ElectionDataProvider } from "@/contexts/ElectionDataContext";
import { SmoothScrollProvider } from "@/components/common/SmoothScrollProvider";

export const metadata: Metadata = {
  title: "Oyo State Election Monitoring & Verification Platform",
  description: "Independent, evidence-backed digital election monitoring, observation and verification infrastructure for Oyo State.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Oyo Election Monitor",
  },
};

export const viewport: Viewport = {
  themeColor: "#2e170c",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <SmoothScrollProvider>
          <ThemeProvider>
            <ElectionDataProvider>
              <AuthProvider>
                <ConnectivityProvider>
                  {children}
                </ConnectivityProvider>
              </AuthProvider>
            </ElectionDataProvider>
          </ThemeProvider>
        </SmoothScrollProvider>
      </body>
    </html>
  );
}

