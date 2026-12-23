import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "../layers.css"; // first: declares the cascade-layer order
import "../globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "sonner";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { NavigationFeedback } from "@/components/navigation-feedback";
import koKR from "@astryxdesign/core/locales/ko-KR.generated.js";
import { AstryxAppProviders } from "@/components/astryx-app-providers";
import { UserProvider } from "@/contexts/user-context";
import { UserInteractionsProvider } from "@/contexts/user-interactions-context";
import { CollectionsProvider } from "@/contexts/collections-context";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { GoogleAnalytics } from "@/components/google-analytics";
import { GoogleAdSense } from "@/components/google-adsense";
import { ADSENSE_CLIENT } from "@/lib/adsense";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { toClientMessages } from "@/lib/client-messages";
import { getAlternates } from "@/lib/seo";
import { notFound } from "next/navigation";

// Only the strings of the Astryx components this app uses; the full catalog is
// 46 KB and would be embedded in every Korean page.
const ASTRYX_STRINGS =
  /^@astryx\.(avatar|banner|button|dialog|dropdownMenu|emptyState|field|input|inputClearButton|link|list|metadataList|searchField|selector|spinner|switch|textArea|textInput|token)\./;
const astryxKorean = Object.fromEntries(
  Object.entries(koKR).filter(([key]) => ASTRYX_STRINGS.test(key)),
);

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "metadata" });

  return {
    metadataBase: new URL("https://www.film-simulation.site"),
    title: {
      default: "film-simulation.site",
      template: "%s | film-simulation.site",
    },
    description: t("siteDescription"),
    openGraph: {
      type: "website",
      siteName: "film-simulation.site",
      title: "film-simulation.site",
      description: t("siteDescription"),
      images: [{ url: "/logo/og.png" }],
    },
    twitter: {
      card: "summary_large_image",
      images: ["/logo/og.png"],
    },
    icons: {
      icon: [
        { url: "/logo/favicon-32x32.png", sizes: "32x32", type: "image/png" },
        { url: "/logo/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      ],
      shortcut: "/logo/favicon.ico",
      apple: "/logo/apple-touch-icon.png",
    },
    manifest: "/logo/site.webmanifest",
    alternates: getAlternates("/"),
    verification: {
      other: {
        "naver-site-verification": "2c88e03135f926ee362c422f6bf2ea0541feac9c",
        ...(ADSENSE_CLIENT && { "google-adsense-account": ADSENSE_CLIENT }),
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = toClientMessages(await getMessages());

  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <head>
        <GoogleAnalytics />
        <GoogleAdSense />
        {/* No crossOrigin: <img> requests can't reuse a CORS connection */}
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_R2_PUBLIC_URL} />
        <link
          rel="stylesheet"
          as="style"
          crossOrigin="anonymous"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
      </head>
      <body className="bg-background font-sans antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider messages={messages}>
            <AstryxAppProviders
              locale={locale === "ko" ? "ko-KR" : "en"}
              messages={locale === "ko" ? { "ko-KR": astryxKorean } : undefined}
            >
              <UserProvider>
                <UserInteractionsProvider>
                  <CollectionsProvider>
                    <div className="flex min-h-screen flex-col font-sans text-base/normal text-foreground">
                      <Header />
                      <main className="flex flex-1 flex-col">{children}</main>
                      <Footer />
                    </div>
                    <NavigationFeedback />
                    <Toaster position="top-center" richColors />
                    <SpeedInsights />
                  </CollectionsProvider>
                </UserInteractionsProvider>
              </UserProvider>
            </AstryxAppProviders>
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
