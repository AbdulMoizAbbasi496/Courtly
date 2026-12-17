import { beforeAll, describe, expect, it } from "vitest";
import { homeFor, safeNext, signSession, verifySession } from "@/lib/session";
import { rateLimit } from "@/lib/rate-limit";

beforeAll(() => {
  process.env.SESSION_SECRET = "test-secret-that-is-at-least-32-characters-long";
});

describe("session token", () => {
  it("signs and verifies", async () => {
    const token = await signSession({ userId: 7, role: "owner", name: "Ali" });
    expect(await verifySession(token)).toEqual({ userId: 7, role: "owner", name: "Ali" });
  });
  it("rejects tampered or missing tokens", async () => {
    const token = await signSession({ userId: 7, role: "player", name: "Ali" });
    const [h, , s] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ userId: 1, role: "admin", name: "x" })).toString("base64url");
    expect(await verifySession(`${h}.${forged}.${s}`)).toBeNull();
    expect(await verifySession(undefined)).toBeNull();
  });
});

describe("safeNext (open-redirect guard)", () => {
  it("allows same-site paths only", () => {
    expect(safeNext("/courts/5")).toBe("/courts/5");
    expect(safeNext("//evil.com")).toBe("/");
    expect(safeNext("https://evil.com")).toBe("/");
    expect(safeNext("/\\evil.com")).toBe("/");
    expect(safeNext(null, "/account")).toBe("/account");
  });
  it("sends each role to its home", () => {
    expect(homeFor("admin")).toBe("/admin");
    expect(homeFor("owner")).toBe("/owner/dashboard");
    expect(homeFor("player")).toBe("/account");
  });
});

describe("rateLimit", () => {
  it("blocks after the limit and resets after the window", () => {
    const t = 1_000_000;
    for (let i = 0; i < 5; i++) expect(rateLimit("k", 5, 1000, t).ok).toBe(true);
    expect(rateLimit("k", 5, 1000, t).ok).toBe(false);
    expect(rateLimit("k", 5, 1000, t + 1001).ok).toBe(true);
  });
});
