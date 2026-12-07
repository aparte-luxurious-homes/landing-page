import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { isCheckoutPath } from "../routes.ts";

describe("isCheckoutPath", () => {
  it("hides the strip on checkout, payment and confirmation", () => {
    for (const path of [
      "/confirm-booking",
      "/booking-validation",
      "/complete-profile",
      "/pay/abc123",
      "/ade-shortlets/book",
      "/ade-shortlets/book/",
    ]) {
      assert.equal(isCheckoutPath(path), true, path);
    }
  });

  it("shows it everywhere else", () => {
    for (const path of [
      "/",
      "/search-results",
      "/property-details/123",
      "/ade-shortlets",
      "/blog/booking-tips",
      "/payments-faq",
      "/catalog/ade/some-flat",
      "/account/bookings/42",
    ]) {
      assert.equal(isCheckoutPath(path), false, path);
    }
  });

  it("treats a missing pathname as not checkout", () => {
    assert.equal(isCheckoutPath(null), false);
  });
});
