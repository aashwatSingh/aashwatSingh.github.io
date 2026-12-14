import { findTrackByIsrc } from "@/lib/content";

/**
 * Resolves the official 30-second Deezer preview for a catalogue track and redirects to it.
 * Deezer's preview links are signed and expire after a few minutes, so they are looked up on
 * demand. Only ISRCs listed in src/data/releases.ts are accepted and only Deezer's CDN is a
 * possible destination, so this can't be used as an open proxy or redirect.
 */
export async function GET(request: Request, ctx: RouteContext<"/api/preview/[isrc]">) {
  const { isrc } = await ctx.params;
  const hit = findTrackByIsrc(isrc);
  if (!hit) return new Response("Unknown track", { status: 404 });

  if (hit.track.preview) {
    return Response.redirect(new URL(hit.track.preview, request.url), 302);
  }

  try {
    const res = await fetch(`https://api.deezer.com/track/${hit.track.deezerId}`, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(6000),
    });
    const data = (await res.json()) as { preview?: string; error?: unknown };
    const preview = data.preview ? new URL(data.preview) : null;
    if (!preview || preview.protocol !== "https:" || !preview.hostname.endsWith(".dzcdn.net")) {
      return new Response("Preview unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
    }
    return new Response(null, {
      status: 302,
      headers: { Location: preview.toString(), "Cache-Control": "private, max-age=300" },
    });
  } catch {
    return new Response("Preview unavailable", { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
