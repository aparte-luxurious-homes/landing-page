/**
 * Site promotions. A promo here is config, not code: it runs until switched
 * off, and single dates can be skipped without touching a component.
 *
 * Every time is Africa/Lagos (WAT, UTC+1, no daylight saving). The schedule
 * logic lives in src/lib/promos/schedule.ts and is unit-tested there.
 */
import type { PromoSchedule } from "@/lib/promos/schedule.ts";

export interface CorncityFestPromo extends PromoSchedule {
  id: "corncity-fest";
  startTime: string;
  venueShort: string;
  links: {
    findStay: string;
    freeTicket: string;
    claimEmail: string;
  };
  /** The VIP qualifying rule. Kept in one string because it may change. */
  smallPrint: string;
}

const CLAIM_EMAIL = "marketing+ccf@aparte.ng";

export const corncityFest: CorncityFestPromo = {
  id: "corncity-fest",
  // Kill switch. NEXT_PUBLIC_PROMO_CCF_ENABLED="false" also turns it off.
  enabled: true,
  showFrom: "2026-12-06T00:00:00+01:00",
  // ISO datetime to end the series; null = runs until disabled.
  showUntil: null,
  // A Friday; the series repeats weekly from here.
  firstEventDate: "2026-12-18",
  // Fridays with no event, e.g. "2026-12-25". The banners then name the next
  // Friday that does go ahead.
  skipDates: [],
  startTime: "9pm",
  venueShort: "Alagbado, Lagos",
  links: {
    // Every verified stay. Relative so staging stays on staging; no UTM tags,
    // which would start a new analytics session on an internal link
    // (promo_click already records the placement).
    findStay: "/search-results",
    freeTicket:
      "https://tix.africa/discover/aparte-ccf?utm_source=aparte.ng&utm_medium=site_banner&utm_campaign=corncity_fest",
    claimEmail: CLAIM_EMAIL,
  },
  smallPrint: `VIP for paid bookings. Claim at ${CLAIM_EMAIL} with your booking reference.`,
};
