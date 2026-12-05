import { describe, expect, it } from "vitest";
import { clientIp, createRateLimiter } from "./rate-limit";

function limiterWithClock(limit = 3, windowMs = 60_000) {
  const clock = { time: 0 };
  const check = createRateLimiter({ limit, windowMs, now: () => clock.time });
  return { check, clock };
}

describe("createRateLimiter", () => {
  it("allows requests up to the limit and blocks the next one", () => {
    const { check } = limiterWithClock();
    expect([check("a"), check("a"), check("a")]).toEqual(Array(3).fill({ allowed: true }));
    expect(check("a")).toEqual({ allowed: false, retryAfterSeconds: 60 });
  });

  it("says how long to wait until the oldest request leaves the window", () => {
    const { check, clock } = limiterWithClock();
    check("a");
    clock.time = 20_000;
    check("a");
    check("a");
    clock.time = 30_500;
    expect(check("a")).toEqual({ allowed: false, retryAfterSeconds: 30 });
  });

  it("allows requests again once the window has passed", () => {
    const { check, clock } = limiterWithClock();
    for (let i = 0; i < 4; i++) check("a");
    clock.time = 60_000;
    expect(check("a")).toEqual({ allowed: true });
  });

  it("keeps each key separate", () => {
    const { check } = limiterWithClock(1);
    expect(check("a")).toEqual({ allowed: true });
    expect(check("b")).toEqual({ allowed: true });
    expect(check("a").allowed).toBe(false);
  });

  it("does not count blocked requests", () => {
    const { check, clock } = limiterWithClock(1);
    check("a");
    clock.time = 59_000;
    check("a"); // blocked
    clock.time = 60_000;
    expect(check("a")).toEqual({ allowed: true });
  });
});

describe("clientIp", () => {
  it.each([
    [{ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }, "203.0.113.7"],
    [{ "x-real-ip": "198.51.100.2" }, "198.51.100.2"],
    [{}, "unknown"],
  ])("reads %j as %s", (headers, ip) => {
    expect(clientIp(new Headers(headers))).toBe(ip);
  });
});
