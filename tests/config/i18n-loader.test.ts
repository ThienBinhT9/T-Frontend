import { describe, it, expect } from "vitest";
import viCommon from "@/locales/trendify.vi.json";
import enCommon from "@/locales/trendify.en.json";
import viAuth from "@/modules/auth/locales/auth.vi.json";
import enAuth from "@/modules/auth/locales/auth.en.json";
import viSettings from "@/modules/settings/locales/settings.vi.json";
import enSettings from "@/modules/settings/locales/settings.en.json";
import viMarketplace from "@/modules/marketplace/locales/marketplace.vi.json";
import enMarketplace from "@/modules/marketplace/locales/marketplace.en.json";
import viProfile from "@/modules/profile/locales/profile.vi.json";
import enProfile from "@/modules/profile/locales/profile.en.json";

describe("i18n Modular Dictionaries", () => {
  it("should contain required common keys for Vietnamese and English", () => {
    expect(viCommon.appName).toBe("Trendify");
    expect(enCommon.appName).toBe("Trendify");

    expect(viCommon.nav.home).toBeDefined();
    expect(enCommon.nav.home).toBeDefined();

    expect(viCommon.actions.submit).toBeDefined();
    expect(enCommon.actions.submit).toBeDefined();

    expect(viCommon.currency.format).toContain("₫");
    expect(enCommon.currency.format).toContain("VND");
  });

  it("should have all module locale files loaded without syntax errors", () => {
    expect(viAuth).toBeDefined();
    expect(enAuth).toBeDefined();
    expect(viSettings).toBeDefined();
    expect(enSettings).toBeDefined();
    expect(viMarketplace).toBeDefined();
    expect(enMarketplace).toBeDefined();
    expect(viProfile).toBeDefined();
    expect(enProfile).toBeDefined();
  });
});
