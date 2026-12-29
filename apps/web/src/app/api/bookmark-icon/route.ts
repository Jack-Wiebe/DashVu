import type { NextRequest } from "next/server";

import { auth } from "@/auth";
import { getBookmarkIconForUser } from "@dashvu/api";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await auth();
  const userId = session?.user?.id;
  const id = req.nextUrl.searchParams.get("id");
  if (!userId || !id) {
    return new Response(null, { status: 404 });
  }

  const icon = await getBookmarkIconForUser(userId, id);
  if (!icon) {
    return new Response(null, {
      status: 404,
      headers: { "Cache-Control": "private, max-age=300" },
    });
  }

  return new Response(new Uint8Array(icon.bytes), {
    status: 200,
    headers: {
      "Content-Type": icon.contentType,
      "Cache-Control": "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
}
