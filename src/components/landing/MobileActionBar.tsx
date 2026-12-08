"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Phones only: once the hero has scrolled away, keep the two main actions within thumb reach.
 * The bar steps aside while the quiz or the signup form is on screen, since those have their own
 * buttons.
 */
export function MobileActionBar() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    const busy = ["quiz", "waitlist"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => !!el);
    if (!hero) return;

    let pastHero = false;
    const inView = new Set<Element>();
    const update = () => setVisible(pastHero && inView.size === 0);

    const heroIo = new IntersectionObserver(([e]) => {
      pastHero = !e.isIntersecting;
      update();
    });
    const busyIo = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) inView.add(e.target);
          else inView.delete(e.target);
        }
        update();
      },
      { rootMargin: "-30% 0px -30% 0px" },
    );
    heroIo.observe(hero);
    busy.forEach((el) => busyIo.observe(el));
    return () => {
      heroIo.disconnect();
      busyIo.disconnect();
    };
  }, []);

  return (
    <div
      className="action-bar fixed inset-x-0 bottom-0 z-30 border-t border-rule bg-face/95 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgba(26,54,93,0.12)] backdrop-blur-md md:hidden"
      data-hidden={visible ? undefined : ""}
      aria-hidden={!visible}
      inert={!visible}
    >
      <div className="flex gap-3">
        <Link
          href="/#quiz"
          className="press flex-1 rounded-sm bg-orange py-3 text-center font-bold text-navy-deep"
        >
          Free quiz
        </Link>
        <Link
          href="/#waitlist"
          className="press flex-1 rounded-sm bg-navy py-3 text-center font-bold text-face"
        >
          Join the list
        </Link>
      </div>
    </div>
  );
}
