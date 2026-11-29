import { NextResponse } from "next/server";

const NO_STORE = { "Cache-Control": "no-store" };

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: NO_STORE });
}

export function error(status: number, code: string, message: string) {
  return json({ error: { code, message } }, status);
}
