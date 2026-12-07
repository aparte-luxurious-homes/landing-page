/**
 * Routes where no promo strip renders: a guest paying or confirming must not
 * be pulled out of checkout. Dependency-free so `node --test` can run it.
 */

/** Exact path, or anything under it. */
export const NO_PROMO_PREFIXES = [
  "/confirm-booking",
  "/booking-validation",
  "/complete-profile",
  "/pay",
] as const;

/** Aparte Link checkout: /{slug}/book. */
const LINK_CHECKOUT = /^\/[^/]+\/book\/?$/;

export function isCheckoutPath(pathname: string | null | undefined): boolean {
  if (!pathname) return false;
  return (
    NO_PROMO_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    LINK_CHECKOUT.test(pathname)
  );
}
