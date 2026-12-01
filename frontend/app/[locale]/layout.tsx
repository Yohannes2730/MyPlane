import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import type { ReactNode } from "react";
import { Providers } from "../providers";
import { ServiceWorkerRegistration } from "@/components/service-worker-registration";
import { locales } from "@/lib/locales";
import "./globals.css";

export const metadata: Metadata = {
  title: "MyPlane — Personal planning",
  description: "A calm space for your plans, activities, and reminders.",
  manifest: "/manifest.webmanifest",
  applicationName: "MyPlane",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "MyPlane" },
};

export const viewport: Viewport = {
  themeColor: "#f7f8f6",
  width: "device-width",
  initialScale: 1,
};

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();

  const messages = await getMessages();

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider locale={locale} messages={messages}>
          <Providers>
            {children}
            <ServiceWorkerRegistration />
          </Providers>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
