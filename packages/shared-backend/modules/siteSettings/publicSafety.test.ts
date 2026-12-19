/// <reference types="bun-types" />
import { describe, expect, test } from "bun:test";
import { filterPublicSafeSettings, isPublicSafeSettingKey } from "./publicSafety";

describe("herkese acik site_settings — sir sizmasi korumasi", () => {
  test("2026-09-08'de acikta bulunan uc kimlik artik gizlenir", () => {
    // Bu ucu birlikte Google Ads hesabina TAM ERISIM demekti.
    expect(isPublicSafeSettingKey("google_ads_client_id")).toBe(false);
    expect(isPublicSafeSettingKey("google_ads_client_secret")).toBe(false);
    expect(isPublicSafeSettingKey("google_ads_refresh_token")).toBe(false);
  });

  test("diger sir kaliplari da gizlenir", () => {
    for (const k of ["smtp_password", "paytr_merchant_salt", "some_api_key", "x_access_token", "private_pem", "aws_credential", "slack_webhook_url"]) {
      expect(isPublicSafeSettingKey(k)).toBe(false);
    }
  });

  test("MESRU ayarlar gizlenmez — site bozulmamali", () => {
    for (const k of ["site_title", "brand_name", "contact_info", "ga4_measurement_id", "gtm_container_id", "facebook_pixel_id", "app_locales", "footer_copyright", "cookie_consent"]) {
      expect(isPublicSafeSettingKey(k)).toBe(true);
    }
  });

  test("design_tokens istisnasi: adinda 'token' gecer ama tema degiskenidir", () => {
    // Kor bir desen bunu da gizler ve sitenin gorunumunu bozardi.
    expect(isPublicSafeSettingKey("design_tokens")).toBe(true);
  });

  test("bos/gecersiz anahtar gosterilmez (fail-closed)", () => {
    expect(isPublicSafeSettingKey("")).toBe(false);
    expect(isPublicSafeSettingKey(null)).toBe(false);
    expect(isPublicSafeSettingKey(undefined)).toBe(false);
  });

  test("liste suzgeci sirlari ayiklar, digerlerini birakir", () => {
    const rows = [
      { key: "site_title" },
      { key: "google_ads_refresh_token" },
      { key: "design_tokens" },
      { key: "smtp_password" },
    ];
    expect(filterPublicSafeSettings(rows).map((r) => r.key)).toEqual(["site_title", "design_tokens"]);
  });
});
