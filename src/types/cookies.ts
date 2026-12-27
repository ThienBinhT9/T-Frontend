import { COOKIE_KEYS } from "@/constants/cookies";
import { NextRequest, NextResponse } from "next/server";

export type TCookieKey = (typeof COOKIE_KEYS)[keyof typeof COOKIE_KEYS];

export interface ICookieOptions {
  path?: string;
  maxAge?: number;
  sameSite?: "lax" | "strict" | "none";
  secure?: boolean;
  httpOnly?: boolean;
}

export type TCookieStore = Pick<
  NextRequest["cookies"] | NextResponse["cookies"],
  "get" | "set" | "delete"
>;
