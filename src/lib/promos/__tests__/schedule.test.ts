import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  eventRolloverMs,
  isPromoVisible,
  nextEventDate,
  promoDates,
  type PromoSchedule,
} from "../schedule.ts";

/** The production Corncity Fest schedule (src/config/promos.ts). */
const base: PromoSchedule = {
  enabled: true,
  showFrom: "2026-12-06T00:00:00+01:00",
  showUntil: null,
  firstEventDate: "2026-12-18",
  skipDates: [],
};

/** A wall-clock time in Lagos (UTC+1). */
const wat = (local: string) => new Date(`${local}+01:00`);

describe("isPromoVisible", () => {
  it("is hidden before showFrom", () => {
    assert.equal(isPromoVisible(base, wat("2026-12-05T23:59:59")), false);
    assert.equal(isPromoVisible(base, wat("2026-12-06T00:00:00")), true);
  });

  it("is hidden by the kill switch, in config or env", () => {
    const now = wat("2026-12-10T12:00:00");
    assert.equal(isPromoVisible({ ...base, enabled: false }, now), false);
    assert.equal(isPromoVisible(base, now, false), false);
    assert.equal(isPromoVisible(base, now, true), true);
  });

  it("is hidden once showUntil has passed", () => {
    // Ends on Saturday 16 Jan, after the 15 Jan party.
    const ended = { ...base, showUntil: "2027-01-16T12:00:00+01:00" };
    assert.equal(isPromoVisible(ended, wat("2027-01-15T22:00:00")), true);
    assert.equal(isPromoVisible(ended, wat("2027-01-16T12:00:00")), false);
    assert.equal(isPromoVisible(ended, wat("2027-03-01T12:00:00")), false);
  });

  it("goes quiet after the last party when the next one would be past showUntil", () => {
    // Ends Sunday 10 Jan: 8 Jan is the last edition, so from 06:00 on the 9th
    // there is nothing left to advertise ("Next: Friday 15 January" would lie).
    const ended = { ...base, showUntil: "2027-01-10T00:00:00+01:00" };
    assert.equal(nextEventDate(ended, wat("2027-01-08T22:00:00")), "2027-01-08");
    assert.equal(isPromoVisible(ended, wat("2027-01-09T05:59:00")), true);
    assert.equal(isPromoVisible(ended, wat("2027-01-09T06:00:00")), false);
  });

  it("keeps running months later when showUntil is null", () => {
    const now = wat("2027-07-14T12:00:00");
    assert.equal(isPromoVisible(base, now), true);
    assert.equal(nextEventDate(base, now), "2027-07-16");
  });

  it("never names an event after showUntil", () => {
    // The series ends on Wednesday 23 Dec: the next Friday (25th) is out.
    const ended = { ...base, showUntil: "2026-12-23T12:00:00+01:00" };
    assert.equal(nextEventDate(ended, wat("2026-12-19T07:00:00")), null);
    assert.equal(isPromoVisible(ended, wat("2026-12-19T07:00:00")), false);
  });
});

describe("nextEventDate", () => {
  it("rolls over at 06:00 WAT the Saturday after an edition", () => {
    assert.equal(nextEventDate(base, wat("2026-12-19T05:59:59")), "2026-12-18");
    assert.equal(nextEventDate(base, wat("2026-12-19T06:00:00")), "2026-12-25");
  });

  it("puts the rollover at 05:00 UTC", () => {
    assert.equal(new Date(eventRolloverMs("2026-12-18")).toISOString(), "2026-12-19T05:00:00.000Z");
  });

  it("skips a cancelled Friday and names the one after", () => {
    const skipping = { ...base, skipDates: ["2026-12-25"] };
    assert.equal(nextEventDate(skipping, wat("2026-12-19T06:00:00")), "2027-01-01");
  });

  it("is null when every candidate is skipped", () => {
    const all = { ...base, skipDates: ["2026-12-18"], showUntil: "2026-12-20T00:00:00+01:00" };
    assert.equal(nextEventDate(all, wat("2026-12-10T12:00:00")), null);
  });
});

describe("promoDates (the copy)", () => {
  it("says 'from 18 December' before the first edition", () => {
    const d = promoDates(base, wat("2026-12-06T09:00:00"));
    assert.ok(d);
    assert.equal(d.beforeFirstEdition, true);
    assert.equal(d.long, "Every Friday from 18 December");
    assert.equal(d.short, "Every Friday from 18 Dec");
    assert.equal(d.firstShort, "18 Dec");
    assert.equal(d.eventDate, "2026-12-18");
  });

  it("still says 'from 18 December' during the first party", () => {
    assert.equal(promoDates(base, wat("2026-12-19T02:00:00"))?.long, "Every Friday from 18 December");
  });

  it("says 'Next: Friday 25 December' from 06:00 on 19 December", () => {
    const d = promoDates(base, wat("2026-12-19T06:00:00"));
    assert.ok(d);
    assert.equal(d.beforeFirstEdition, false);
    assert.equal(d.long, "Every Friday · Next: Friday 25 December");
    assert.equal(d.short, "Every Friday · Next: 25 Dec");
    assert.equal(d.firstShort, "18 Dec");
  });

  it("names Friday 1 January when 25 December is skipped", () => {
    const d = promoDates({ ...base, skipDates: ["2026-12-25"] }, wat("2026-12-19T06:00:00"));
    assert.equal(d?.long, "Every Friday · Next: Friday 1 January");
  });

  it("counts the first edition that goes ahead as the start", () => {
    const d = promoDates({ ...base, skipDates: ["2026-12-18"] }, wat("2026-12-10T12:00:00"));
    assert.equal(d?.long, "Every Friday from 25 December");
    assert.equal(d?.beforeFirstEdition, true);
  });

  it("is null when hidden", () => {
    assert.equal(promoDates(base, wat("2026-12-10T12:00:00"), false), null);
  });
});
