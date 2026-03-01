import { NextResponse } from "next/server";

import {
  createSessionToken,
  setSessionCookie,
  validateCredentials,
} from "../../../../../server/middleware/auth";

export async function POST(req: Request) {
  const body = await req.json();
  const { email, password } = body;

  if (!email || !password || !validateCredentials(email, password)) {
    return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
  }

  const token = createSessionToken(email);
  setSessionCookie(token);

  return NextResponse.json({ ok: true });
}
