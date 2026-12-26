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

// The home-screen icon opens "/". Someone already signed in goes straight to the portal, once per
// launch. Inline and first in <head>, so it runs offline and is not held up by the fonts.
const OPEN_PORTAL_ON_LAUNCH = `try {
  var installed = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  if (installed && !sessionStorage.getItem('oyo_launched')) {
    sessionStorage.setItem('oyo_launched', '1');
    if (location.pathname === '/' && localStorage.getItem('oyo_signed_in')) location.replace('/portal');
  }
} catch (e) {}`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: OPEN_PORTAL_ON_LAUNCH }} />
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

