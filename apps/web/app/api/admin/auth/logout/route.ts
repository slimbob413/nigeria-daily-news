import { NextResponse } from "next/server";

import { clearSessionCookie, requireApiSession } from "../../../../../server/middleware/auth";

export async function POST() {
  const session = await requireApiSession();
  if (session instanceof NextResponse) {
    return session;
  }

  clearSessionCookie();
  return NextResponse.json({ ok: true });
}
