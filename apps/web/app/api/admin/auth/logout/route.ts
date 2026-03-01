import { NextResponse } from "next/server";

import { clearSessionCookie } from "../../../../../server/middleware/auth";

export async function POST() {
  clearSessionCookie();
  return NextResponse.json({ ok: true });
}
