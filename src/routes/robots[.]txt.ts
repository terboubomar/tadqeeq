import { createFileRoute } from "@tanstack/react-router";

import { isPlatformHost, requestHost } from "@/lib/login-host";
import { buildRobots } from "@/lib/seo-files";

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      // platform.tadqeeq.app is the signed-in app: nothing there for search engines (the public site is tadqeeq.app).
      GET: ({ request }) =>
        new Response(isPlatformHost(requestHost(request)) ? "User-agent: *\nDisallow: /\n" : buildRobots(), {
          headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
        }),
    },
  },
});
