import { createFileRoute } from "@tanstack/react-router";

import { buildSitemap } from "@/lib/seo-files";
import { SITE_URL } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: ({ request }) =>
        new Response(buildSitemap(undefined, new URL(request.url).origin === "https://tadqeeq.lovable.app" ? "https://tadqeeq.lovable.app" : SITE_URL), {
          headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
