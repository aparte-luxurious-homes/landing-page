"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname } from "next/navigation";

import { trackEvent } from "@/analytics";
import { corncityFest as promo } from "@/config/promos";
import { PROMO_CCF_ENABLED } from "@/config/env";
import { promoDates, type PromoDates } from "@/lib/promos/schedule.ts";
import { isCheckoutPath } from "@/lib/promos/routes.ts";
import {
  CONFETTI_COLORS,
  FOOTER_DESKTOP,
  FOOTER_MOBILE,
  HOME_DESKTOP,
  HOME_MOBILE,
  type ConfettiPiece,
} from "./confetti";

/**
 * Corncity Fest: Aparte's weekly Friday party. The banners exist to drive
 * bookings, so "Find a stay" is the primary action and the free Tix ticket
 * the secondary one. Schedule and copy come from src/config/promos.ts.
 *
 * Below 768px both placements switch to the stacked mobile layout. This
 * repo's Tailwind `md` is 900px, hence the explicit min-[768px] variants.
 */

type Placement = "home_banner" | "footer_strip";
type Cta = "find_stay" | "free_ticket" | "claim_email";

const TEAL = "#07303A";

/** Teal, a 45% teal wash, then the doodle tile: texture that never competes with the copy. */
const BACKGROUND: CSSProperties = {
  backgroundColor: TEAL,
  // The gradient comes first so it sits on top of the tile.
  backgroundImage:
    "linear-gradient(rgba(7, 48, 58, 0.45), rgba(7, 48, 58, 0.45)), url('/promos/doodle-tile.svg')",
  backgroundSize: "100% 100%, 220px 220px",
  backgroundRepeat: "no-repeat, repeat",
};

const LOGO_SRC = "/promos/corncity-fest-logo.jpg";
const LOGO_ALT = "Corncity Fest by aparte.ng";

/**
 * The time to render for. The first render must match the server's HTML, so
 * it uses `renderedAt` (the server's clock) when the page passes one, else
 * renders nothing. After mount it moves to the browser's clock: ISR and
 * static pages can serve HTML that is days old, and the date copy changes
 * every Saturday at 06:00.
 */
function usePromo(renderedAt?: number): PromoDates | null {
  const [now, setNow] = useState<number | null>(renderedAt ?? null);
  useEffect(() => setNow(Date.now()), []);
  return now === null ? null : promoDates(promo, new Date(now), PROMO_CCF_ENABLED);
}

function useTracking(placement: Placement, dates: PromoDates | null) {
  const pathname = usePathname();
  const viewed = useRef<string | null>(null);
  useEffect(() => {
    // Once per page view (a client navigation is a new page view).
    if (!dates || viewed.current === pathname) return;
    viewed.current = pathname;
    trackEvent("promo_view", { promo_id: promo.id, placement, event_date: dates.eventDate });
  }, [dates, pathname, placement]);

  return (cta: Cta) => () =>
    trackEvent("promo_click", {
      promo_id: promo.id,
      placement,
      cta,
      event_date: dates?.eventDate,
    });
}

function Confetti({ pieces }: { pieces: readonly ConfettiPiece[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      {pieces.map(([x, y, w, h, kind, color, rotate], i) => (
        <span
          key={i}
          className="absolute block"
          style={{
            left: `${x}%`,
            ...(typeof y === "string" ? { top: y } : y < 0 ? { bottom: -y } : { top: y }),
            width: w,
            height: h,
            borderRadius: kind === "d" ? "50%" : 1,
            background: CONFETTI_COLORS[color],
            transform: `rotate(${rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
}

function Logo({ className }: { className: string }) {
  return (
    <div className={`shrink-0 overflow-hidden rounded-full bg-[#EEECD8] ${className}`}>
      {/* The badge sits on a cream square: scaled to 140% so it fills the circle. */}
      <img
        src={LOGO_SRC}
        alt={LOGO_ALT}
        width={400}
        height={400}
        loading="lazy"
        decoding="async"
        className="block h-[140%] w-[140%] max-w-none -ml-[20%] -mt-[20%] object-cover"
      />
    </div>
  );
}

function FindStay({ onClick, className }: { onClick: () => void; className: string }) {
  return (
    <a
      href={promo.links.findStay}
      onClick={onClick}
      className={`items-center justify-center rounded-full bg-[#E0AE4E] font-sans text-[15px] font-bold text-[#07303A] no-underline transition-colors hover:bg-[#F0C469] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07303A] ${className}`}
    >
      Find a stay
    </a>
  );
}

function FreeTicket({ onClick, className, children }: { onClick: () => void; className: string; children: string }) {
  return (
    <a
      href={promo.links.freeTicket}
      target="_blank"
      rel="noopener"
      onClick={onClick}
      className={`font-sans font-semibold text-[#F4F1EA] underline underline-offset-[3px] hover:text-[#E8C77E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4F1EA] rounded-sm ${className}`}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

function SmallPrint({ onClick }: { onClick: () => void }) {
  const [before, after] = promo.smallPrint.split(promo.links.claimEmail);
  return (
    <p className="m-0 font-sans text-xs leading-[1.4] text-[#9FB5B1]">
      {before}
      {after !== undefined ? (
        <>
          <a
            href={`mailto:${promo.links.claimEmail}`}
            onClick={onClick}
            className="font-sans text-xs text-[#9FB5B1] underline underline-offset-2 hover:text-[#F4F1EA]"
          >
            {promo.links.claimEmail}
          </a>
          {after}
        </>
      ) : null}
    </p>
  );
}

const BODY = "Book and pay for any stay on aparte.ng and your VIP ticket to our Friday night party is on us. DJs, live artists, food and drinks till dawn";

/** Homepage, directly below the search bar. */
export function PromoBanner({ renderedAt }: { renderedAt?: number }) {
  const dates = usePromo(renderedAt);
  const click = useTracking("home_banner", dates);
  if (!dates) return null;

  return (
    <div className="mx-auto w-full max-w-screen-xl px-4 pt-4 sm:px-6 md:px-8">
      <aside
        aria-label="Corncity Fest promotion"
        style={BACKGROUND}
        className="relative overflow-hidden rounded-[18px] font-sans text-[#F4F1EA] min-[768px]:rounded-[20px]"
      >
        {/* Mobile: stacked. */}
        <div className="min-[768px]:hidden">
          <Confetti pieces={HOME_MOBILE} />
          <div className="relative z-[1] flex flex-col gap-3 p-5">
            <div className="flex items-center gap-4">
              <Logo className="h-16 w-16" />
              <p className="m-0 flex flex-col gap-0.5 font-bold uppercase tracking-[0.08em] text-[#E0AE4E] [&>span]:text-[11px]">
                <span>Corncity Fest</span>
                <span>{dates.short}</span>
                <span>{promo.startTime} till dawn</span>
              </p>
            </div>
            <h2 className="m-0 font-serif text-2xl font-bold not-italic leading-[1.15] text-[#F4F1EA]">
              Book a stay. Party VIP.
            </h2>
            <p className="m-0 text-sm leading-normal text-[#C9D6D3]">{BODY}.</p>
            <div className="flex flex-col items-stretch gap-2.5">
              <FindStay onClick={click("find_stay")} className="flex min-h-[44px] px-5" />
              <FreeTicket onClick={click("free_ticket")} className="self-center text-sm">
                Just want in? Free tickets on Tix
              </FreeTicket>
            </div>
            <SmallPrint onClick={click("claim_email")} />
          </div>
        </div>

        {/* Desktop. */}
        <div className="hidden min-[768px]:block">
          <Confetti pieces={HOME_DESKTOP} />
          <div className="relative z-[1] flex items-center gap-6 px-7 py-5 min-[1024px]:gap-7 min-[1024px]:px-8">
            <Logo className="h-24 w-24 min-[1024px]:h-28 min-[1024px]:w-28" />
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-[#E0AE4E]">
                Corncity Fest · {dates.long} · {promo.startTime} till dawn
              </p>
              <h2 className="m-0 font-serif text-[28px] font-bold not-italic leading-[1.1] text-[#F4F1EA]">
                Book a stay. Party VIP.
              </h2>
              <p className="m-0 text-sm leading-normal text-[#C9D6D3]">{BODY} in Alagbado.</p>
              <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-2">
                <FindStay onClick={click("find_stay")} className="inline-flex min-h-[44px] px-6" />
                <FreeTicket onClick={click("free_ticket")} className="text-sm">
                  Just want in? Free tickets on Tix
                </FreeTicket>
              </div>
              <SmallPrint onClick={click("claim_email")} />
            </div>
            {/* Decorative ticket. Hidden below 1024px, where it would squeeze the copy. */}
            <div
              aria-hidden="true"
              className="hidden w-[168px] shrink-0 flex-col gap-1 rounded-xl border-2 border-dashed border-[#07303A] bg-[#E0AE4E] px-3.5 py-3 text-[#07303A] outline outline-[6px] outline-[#E0AE4E] min-[1024px]:flex"
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.1em]">Corncity Fest</span>
              <span className="font-serif text-[32px] font-bold not-italic leading-none">VIP</span>
              <span className="text-xs font-semibold leading-[1.3]">Reserved for Aparte guests</span>
              <span className="my-0.5 h-px bg-[#07303A] opacity-35" />
              <span className="text-[11px] font-semibold">
                Fridays from {dates.firstShort} · {promo.startTime}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}

/**
 * Directly above the site footer, on every page except checkout. Renders
 * after mount only (no server clock to match): it sits at the bottom of the
 * page, so appearing late does not move anything the visitor is reading.
 */
export function PromoFooterStrip({ className = "" }: { className?: string }) {
  const pathname = usePathname();
  const hidden = isCheckoutPath(pathname);
  const dates = usePromo();
  const click = useTracking("footer_strip", hidden ? null : dates);
  if (!dates || hidden) return null;

  return (
    <aside
      aria-label="Corncity Fest promotion"
      style={BACKGROUND}
      className={`relative overflow-hidden font-sans text-[#F4F1EA] ${className}`}
    >
      {/* Mobile: stacked. */}
      <div className="min-[768px]:hidden">
        <Confetti pieces={FOOTER_MOBILE} />
        <div className="relative z-[1] flex flex-col justify-center gap-2.5 px-5 py-4">
          <div className="flex items-center gap-3">
            <Logo className="h-12 w-12" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <h2 className="m-0 font-serif text-[17px] font-bold not-italic leading-[1.2] text-[#F4F1EA]">
                Book a stay, party VIP
              </h2>
              <p className="m-0 text-[13px] leading-[1.4] text-[#C9D6D3]">
                Corncity Fest · Fridays · {promo.startTime} till dawn
              </p>
            </div>
          </div>
          <FindStay onClick={click("find_stay")} className="flex min-h-[44px] px-5" />
          <FreeTicket onClick={click("free_ticket")} className="self-center text-[13px]">
            Or get a free ticket
          </FreeTicket>
        </div>
      </div>

      {/* Desktop: one row, 84px. */}
      <div className="hidden min-[768px]:block">
        <Confetti pieces={FOOTER_DESKTOP} />
        <div className="relative z-[1] mx-auto flex min-h-[84px] max-w-[1280px] items-center gap-[18px] px-10 py-2">
          <Logo className="h-14 w-14" />
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <h2 className="m-0 font-serif text-xl font-bold not-italic leading-[1.2] text-[#F4F1EA]">
              Book a stay, party VIP at Corncity Fest
            </h2>
            <p className="m-0 text-sm leading-[1.4] text-[#C9D6D3]">
              {dates.long} · {promo.startTime} till dawn · {promo.venueShort}
            </p>
          </div>
          <FreeTicket onClick={click("free_ticket")} className="shrink-0 text-sm">
            Free tickets
          </FreeTicket>
          <FindStay onClick={click("find_stay")} className="inline-flex min-h-[44px] shrink-0 px-6" />
        </div>
      </div>
    </aside>
  );
}
