"use client";
import { useRef, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLocale } from "next-intl";
import { MAPS } from "@/lib/game-data";

export function MapsCarousel() {
  const en = useLocale() === "en";
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  function move(direction: number) {
    const node = track.current;
    if (!node) return;
    const first = node.children[0] as HTMLElement;
    const second = node.children[1] as HTMLElement;
    node.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft), behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }
  return <div className="mk-current-carousel" role="region" aria-roledescription="carousel" aria-label={en ? "All matchmaking maps" : "Todos os mapas do matchmaking"}>
    <div className="mk-carousel-controls"><span>{MAPS.length} {en ? "maps · swipe or use the arrows" : "mapas · arraste ou use as setas"}</span><div><button type="button" onClick={() => move(-1)} disabled={index === 0} aria-label={en ? "Previous map" : "Mapa anterior"}><ChevronLeft /></button><button type="button" onClick={() => move(1)} disabled={index >= MAPS.length - 1} aria-label={en ? "Next map" : "Próximo mapa"}><ChevronRight /></button></div></div>
    <div ref={track} className="mk-carousel-track" data-lenis-prevent tabIndex={0} onScroll={() => {
      const node = track.current!;
      const cards = [...node.children] as HTMLElement[];
      const last = node.scrollLeft + node.clientWidth >= node.scrollWidth - 2;
      setIndex(last ? MAPS.length - 1 : cards.reduce((best, card, i) => Math.abs(card.offsetLeft - node.offsetLeft - node.scrollLeft) < Math.abs(cards[best].offsetLeft - node.offsetLeft - node.scrollLeft) ? i : best, 0));
    }}>
      {MAPS.map((map, i) => <article key={map.slug} className="mk-game-card" role="group" aria-roledescription="slide" aria-label={`${i + 1} / ${MAPS.length}: ${map.name}`}>
        {map.image && <Image src={map.image} alt={map.name} fill sizes="(min-width: 1024px) 25vw, (min-width: 640px) 45vw, 85vw" className="mk-game-card-art" />}
        <span className="mk-game-card-shade" /><span className="mk-game-card-content"><strong>{map.name}</strong><span className="mk-game-products"><span>{map.mode}</span></span><span className="mk-game-card-cta">{en ? "In the current pool" : "No pool atual"}</span></span>
      </article>)}
    </div>
    <p className="mk-carousel-count" aria-live="polite">{index + 1} / {MAPS.length}</p>
  </div>;
}
