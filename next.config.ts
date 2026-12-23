import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  images: {
    loader: "custom",
    loaderFile: "./lib/image-loader.ts",
  },
  // Recipe, profile and category pages are ISR: Vercel caches them until
  // revalidatePath() purges them. Don't add CDN-Cache-Control there, because
  // on-demand revalidation can't purge copies cached by that header.
  headers: async () => [
    {
      // Static SEO files
      source: "/(sitemap.xml|robots.txt)",
      headers: [
        {
          key: "CDN-Cache-Control",
          value: "public, max-age=86400, stale-while-revalidate=86400",
        },
      ],
    },
  ],
};

export default withNextIntl(nextConfig);
