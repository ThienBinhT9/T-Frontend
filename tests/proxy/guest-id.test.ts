import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { COOKIE_KEYS, COOKIE_MAX_AGE } from "@/constants/cookies";
import { proxy } from "@/proxy";

describe("Proxy / Anonymous guest_id Provisioning & Preservation", () => {
  it("should generate guest_id on both request.cookies and response Set-Cookie on first visit", async () => {
    const request = new NextRequest("http://localhost:3000/vi");

    const response = await proxy(request);

    const requestGuestId = request.cookies.get(COOKIE_KEYS.GUEST_ID)?.value;
    const responseCookie = response.cookies.get(COOKIE_KEYS.GUEST_ID);

    expect(requestGuestId).toBeTruthy();
    expect(responseCookie?.value).toBe(requestGuestId);
    expect(responseCookie?.maxAge).toBe(COOKIE_MAX_AGE.GUEST);
    expect(responseCookie?.httpOnly).toBe(true);
  });

  it("should preserve existing guest_id without issuing a new Set-Cookie", async () => {
    const request = new NextRequest("http://localhost:3000/vi", {
      headers: {
        cookie: `${COOKIE_KEYS.GUEST_ID}=guest_keep_999`,
      },
    });

    const response = await proxy(request);

    expect(request.cookies.get(COOKIE_KEYS.GUEST_ID)?.value).toBe("guest_keep_999");
    expect(response.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
  });

  it("should skip guest_id generation for Link prefetch requests", async () => {
    const prefetchPurposeReq = new NextRequest("http://localhost:3000/vi", {
      headers: { purpose: "prefetch" },
    });
    const routerPrefetchReq = new NextRequest("http://localhost:3000/vi", {
      headers: { "next-router-prefetch": "1" },
    });

    const res1 = await proxy(prefetchPurposeReq);
    const res2 = await proxy(routerPrefetchReq);

    expect(prefetchPurposeReq.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
    expect(res1.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
    expect(routerPrefetchReq.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
    expect(res2.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
  });

  it("should wipe expired JWT cookies on ?sessionExpired=true while keeping guest_id intact", async () => {
    const request = new NextRequest("http://localhost:3000/vi/login?sessionExpired=true", {
      headers: {
        cookie: `${COOKIE_KEYS.GUEST_ID}=guest_audit_001; ${COOKIE_KEYS.ACCESS_TOKEN}=dead_at; ${COOKIE_KEYS.REFRESH_TOKEN}=dead_rt`,
      },
    });

    const response = await proxy(request);

    expect(response.status).toBe(200);
    expect(response.cookies.get(COOKIE_KEYS.ACCESS_TOKEN)?.value).toBe("");
    expect(response.cookies.get(COOKIE_KEYS.REFRESH_TOKEN)?.value).toBe("");
    expect(request.cookies.get(COOKIE_KEYS.GUEST_ID)?.value).toBe("guest_audit_001");
    expect(response.cookies.get(COOKIE_KEYS.GUEST_ID)).toBeUndefined();
  });
});
