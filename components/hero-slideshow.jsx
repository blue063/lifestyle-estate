"use client";

import { useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { useInView, useReducedMotion } from "motion/react";
import { useEstate } from "./site-context";

const estateSlides = villas => [
  { src: villas[0].terrace, villa: villas[0].name, caption: "terrace" },
  { src: villas[1].photo, villa: villas[1].name, caption: "garden" },
  { src: villas[0].photo, villa: villas[0].name, caption: "exterior" },
];
const rotationDelay = 6000;

export function HeroSlideshow({t, suspended, children, slides, caption=false, transitionName}) {
  const {villas}=useEstate();
  slides ||= estateSlides(villas);
  const region = useRef(null);
  const inView = useInView(region, {amount: 0.15});
  const reduced = useReducedMotion();
  const [viewport, api] = useEmblaCarousel({loop: true, align: "start", duration: 30});
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!api) return;
    const update = () => setIndex(api.selectedScrollSnap());
    update();
    api.on("select", update).on("reInit", update);
    return () => { api.off("select", update).off("reInit", update); };
  }, [api]);

  useEffect(() => {
    if (!api || reduced || !inView || suspended) return;
    let timer;
    let dragging = false;

    function clear() {
      window.clearTimeout(timer);
    }
    function schedule() {
      clear();
      if (!dragging && !document.hidden) {
        timer = window.setTimeout(() => api.scrollNext(), rotationDelay);
      }
    }
    function startDrag() {
      dragging = true;
      clear();
    }
    function endDrag() {
      dragging = false;
      schedule();
    }

    schedule();
    api.on("select", schedule).on("reInit", schedule)
      .on("pointerDown", startDrag).on("pointerUp", endDrag);
    document.addEventListener("visibilitychange", schedule);
    return () => {
      clear();
      api.off("select", schedule).off("reInit", schedule)
        .off("pointerDown", startDrag).off("pointerUp", endDrag);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [api, reduced, inView, suspended]);

  function navigate(forward) {
    if (forward) api?.scrollNext(!!reduced);
    else api?.scrollPrev(!!reduced);
  }
  function handleKey(event) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    navigate(event.key === "ArrowRight");
  }
  const current = slides[index];
  return <section ref={region} className="hero hero-slideshow" data-slot="carousel" aria-label={t.heroPhotos}
    onKeyDown={handleKey}>
    <div ref={viewport} className="slide-viewport" style={{viewTransitionName:transitionName}}>
      <div className="slide-track">
        {slides.map((slide,i)=><div key={slide.src} className="hero-slide" aria-hidden={i!==index}>
          <img src={slide.src} alt={slide.villa+" · "+t[slide.caption]} draggable={false}
            fetchPriority={i===0?"high":"auto"} />
        </div>)}
      </div>
    </div>
    <div className="hero-overlay" aria-hidden="true"/>
    {caption && <div className="slide-credit" aria-hidden="true">{current.villa} <span>·</span> {t[current.caption]}</div>}
    {children}
    <span className="sr-only" aria-live={reduced?"polite":"off"} aria-atomic="true">
      {index+1} / {slides.length} · {current.villa} · {t[current.caption]}
    </span>
  </section>;
}
