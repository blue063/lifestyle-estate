"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  BedDouble,
  CarFront,
  Check,
  ChefHat,
  ChevronDown,
  ChevronRight,
  CircleArrowUp,
  Globe2,
  MapPin,
  Menu,
  PartyPopper,
  Search,
  UsersRound,
  Waves,
  X,
} from "lucide-react";
import { Button } from "./ui/button";
import { Panel } from "./ui/dialog";
import { Booking, initialSearch } from "./booking";
import { SearchFields } from "./search-fields";
import { AdminChat } from "./admin-chat";
import { Popover, PopoverTrigger, PopoverContent } from "./ui/popover";
import { VillaDetail } from "./villa-detail";
import { Reveal } from "./movement";
import { HeroSlideshow } from "./hero-slideshow";
import { GalleryHome, LayoutPicker, TerraceHome } from "./estate-layouts";
import { phuketToday, langs } from "@/lib/content";
import {
  SiteContext,
  resolveVillas,
  resolveCopy,
  useEstate,
} from "./site-context";
import { track } from "@/lib/api";

function Mark() {
  return (
    <span aria-hidden className="monogram">
      <i>L</i>
      <b>E</b>
    </span>
  );
}
function Brand() {
  const { site } = useEstate();
  return (
    <span className="brand">
      <Mark />
      <span>{site.brand}</span>
    </span>
  );
}
function Specs({ villa, t }) {
  return (
    <div className="specs">
      <span>
        <BedDouble />
        {t.count("bedrooms", villa.beds)}
      </span>
      <span>
        <UsersRound />
        {t.count("guestsUnit", villa.capacity)}
      </span>
      <span>
        <Waves />
        {villa.id === "rung" ? t.seaView : t.pool}
      </span>
    </div>
  );
}
function Journal({ t }) {
  const { villas } = useEstate();
  const [article, setArticle] = useState(null);
  return article === null ? (
    <div className="journal-list">
      {[1, 2].map((n) => (
        <button key={n} onClick={() => setArticle(n)}>
          <img src={villas[n - 1].photo} alt="" />
          <span>{t["article" + n]}</span>
          <ChevronRight size={18} />
        </button>
      ))}
    </div>
  ) : (
    <article className="article">
      <img src={villas[article - 1].photo} alt={villas[article - 1].name} />
      <h3>{t["article" + article]}</h3>
      <p>{t["article" + article + "body"]}</p>
      <Button variant="outline" onClick={() => setArticle(null)}>
        {t.back}
      </Button>
    </article>
  );
}
export default function Estate({ site, layout = "signature", initialVilla }) {
  const villas = useMemo(() => resolveVillas(site), [site]);
  const first = villas.find((v) => v.id === initialVilla) || null;
  const measured = useRef(false),
    viewed = useRef(null);
  function villaFromHash() {
    return villas.find((v) => location.hash === "#villa-" + v.id) || first;
  }
  const [layoutMenu, setLayoutMenu] = useState(false);
  const lastVilla = useRef(null);
  const [lang, setLang] = useState(site.language),
    [menu, setMenu] = useState(false),
    [langMenu, setLangMenu] = useState(false),
    [detail, setDetail] = useState(first),
    [dialog, setDialog] = useState(null),
    [subject, setSubject] = useState(""),
    [search, setSearch] = useState(initialSearch),
    [today, setToday] = useState(""),
    [entry, setEntry] = useState(0);
  const langTrigger = useRef(null),
    opener = useRef(null),
    menuTrigger = useRef(null);
  const t = resolveCopy(site, lang);
  useEffect(() => {
    setToday(phuketToday());
    let selected = site.language;
    try {
      const saved = localStorage.getItem("le-language");
      if (Object.hasOwn(langs, saved)) {
        setLang(saved);
        selected = saved;
      }
    } catch {}
    if (!measured.current) {
      measured.current = true;
      track(site, "page", selected, first?.id);
    }
    const sync = () => {
      setDetail(villaFromHash());
      setMenu(false);
      setLangMenu(false);
      setLayoutMenu(false);
      setDialog(null);
    };
    setDetail(villaFromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    try {
      localStorage.setItem("le-language", lang);
    } catch {}
  }, [lang]);
  useEffect(() => {
    function escape(e) {
      if (e.key === "Escape" && menu) {
        menuTrigger.current?.focus();
        setMenu(false);
      }
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [menu]);
  useEffect(() => {
    if (!today) return;
    if (detail && viewed.current !== detail.id)
      track(site, "villa", lang, detail.id);
    viewed.current = detail?.id;
  }, [detail, today, lang, site]);
  function remember() {
    opener.current = document.activeElement;
  }
  useEffect(() => {
    if (dialog === "contact") track(site, "open_chat", lang, detail?.id);
  }, [dialog]);
  function open(name, text = "") {
    remember();
    setMenu(false);
    setLangMenu(false);
    setLayoutMenu(false);
    setSubject(text);
    setDialog(name);
  }
  function booking(villa = null, fromSearch = false) {
    setSearch((s) => ({
      ...s,
      guests: s.guests || 2,
      villa: villa?.id || s.villa,
    }));
    setEntry(fromSearch || villa ? 1 : 0);
    open("booking");
  }
  function section(id) {
    if (initialVilla) {
      location.assign("/#" + id);
      return;
    }
    setDetail(null);
    setMenu(false);
    setLangMenu(false);
    setDialog(null);
    if (location.hash !== "#" + id) location.hash = id;
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView());
  }
  function toDetail(villa) {
    lastVilla.current = villa.id;
    function show() {
      flushSync(() => setDetail(villa));
      location.hash = "villa-" + villa.id;
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    if (
      layout !== "signature" &&
      document.startViewTransition &&
      !matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      document.startViewTransition(show);
    else show();
  }
  function nav(key) {
    if (key === "navVillas") section("villas");
    else if (key === "exp") section("experiences");
    else open(key);
  }
  function updateLanguage(id) {
    setLang(id);
    setLangMenu(false);
    langTrigger.current?.focus();
  }
  const navKeys = ["navVillas", "exp", "story", "journal", "contact"];
  const suspended = Boolean(dialog || menu || langMenu || layoutMenu);
  const searchForm = (
    <div className="frame search-anchor">
      <form
        className="search-bar"
        onSubmit={(e) => {
          e.preventDefault();
          booking(null, true);
        }}
      >
        <h2 className="phone-search-title">{t.plan}</h2>
        <SearchFields
          {...{ t, lang, search, setSearch, today: today || "2000-01-01" }}
        />
        <Button type="submit" className="search-submit">
          <Search size={17} />
          {t.search}
        </Button>
      </form>
    </div>
  );

  return (
    <SiteContext.Provider value={{ site, villas, lang, detail }}>
      <main id="top" data-layout={layout}>
        <a
          className="skip-link"
          href="#villas"
          onClick={(e) => {
            e.preventDefault();
            section("villas");
          }}
        >
          {t.skip}
        </a>
        <header className="site-header">
          <div className="header-inner">
            <a
              href="#top"
              className="brand-link"
              aria-label={t.home}
              onClick={(e) => {
                e.preventDefault();
                section("top");
              }}
            >
              <Brand />
            </a>
            <nav aria-label={t.menu} className="desktop-nav">
              {navKeys.map((k) => (
                <button key={k} onClick={() => nav(k)}>
                  {t[k]}
                </button>
              ))}
            </nav>
            <div className="nav-end">
              {site.picker && (
                <LayoutPicker
                  {...{ layout, t, detail }}
                  open={layoutMenu}
                  onOpenChange={(value) => {
                    setLayoutMenu(value);
                    setMenu(false);
                    setLangMenu(false);
                  }}
                />
              )}
              <Popover
                open={langMenu}
                onOpenChange={(value) => {
                  setLangMenu(value);
                  setMenu(false);
                  setLayoutMenu(false);
                }}
              >
                <PopoverTrigger
                  className="lang-trigger"
                  ref={langTrigger}
                  aria-label={t.language}
                >
                  <Globe2 size={15} />
                  {lang === "zh" ? "ZH" : lang.toUpperCase()}
                  <ChevronDown size={12} />
                </PopoverTrigger>
                <PopoverContent
                  className="language-list"
                  align="end"
                  aria-label={t.language}
                >
                  {Object.entries(langs).map(([id, name]) => (
                    <button
                      key={id}
                      lang={id}
                      onClick={() => updateLanguage(id)}
                      aria-pressed={id === lang}
                    >
                      {name}
                      {lang === id && <Check size={14} />}
                    </button>
                  ))}
                </PopoverContent>
              </Popover>
              <Button className="header-book" onClick={() => booking()}>
                {t.check}
              </Button>
              <button
                ref={menuTrigger}
                className="mobile-menu"
                aria-expanded={menu}
                aria-label={menu ? t.menuClose : t.menu}
                onClick={() => {
                  setMenu(!menu);
                  setLangMenu(false);
                }}
              >
                {menu ? <X /> : <Menu />}
              </button>
            </div>
          </div>
          {menu && (
            <nav aria-label={t.menu} className="mobile-links">
              {navKeys.map((k) => (
                <button key={k} onClick={() => nav(k)}>
                  {t[k]}
                </button>
              ))}
              <Button onClick={() => booking()}>{t.check}</Button>
            </nav>
          )}
        </header>
        {detail ? (
          <VillaDetail
            key={detail.id}
            villa={detail}
            {...{ layout, t, lang, search, setSearch }}
            today={today || "2000-01-01"}
            onBook={booking}
          />
        ) : (
          <>
            {layout === "terrace" ? (
              <TerraceHome
                {...{ t, suspended, searchForm }}
                onVilla={toDetail}
                onExplore={() => section("villas")}
              />
            ) : layout === "gallery" ? (
              <GalleryHome
                {...{ t, suspended, searchForm }}
                initialVilla={lastVilla.current}
                onVilla={toDetail}
                onBook={booking}
              />
            ) : (
              <>
                <HeroSlideshow t={t} suspended={suspended}>
                  <div className="frame hero-inner">
                    <div className="hero-copy">
                      <p className="phone-location">
                        <MapPin size={14} aria-hidden />
                        {t.island}
                      </p>
                      <h1>
                        <span>{t.heroA}</span>
                        <span>{t.heroB}</span>
                      </h1>
                      <p className="hero-intro">{t.intro}</p>
                      <div className="hero-actions">
                        <Button
                          variant="light"
                          onClick={() => section("villas")}
                        >
                          {t.explore}
                        </Button>
                        <Button onClick={() => booking()}>{t.check}</Button>
                      </div>
                    </div>
                  </div>
                </HeroSlideshow>
                {searchForm}
                <section id="villas" className="frame collection">
                  <div className="section-heading">
                    <div>
                      <h2>{t.collection}</h2>
                    </div>
                    <p>{t.collectionIntro}</p>
                  </div>
                  <div className="villa-grid">
                    {villas.map((v, i) => (
                      <Reveal key={v.id} className="villa-card">
                        <a
                          className="villa-link"
                          href={"/villas/" + v.id + "/"}
                          onClick={(e) => {
                            e.preventDefault();
                            toDetail(v);
                          }}
                        >
                          <div className="card-image">
                            <picture>
                              <source
                                media="(max-width: 680px)"
                                srcSet={v.photo}
                              />
                              <img src={v.collection} alt={v.name} />
                            </picture>
                          </div>
                          <div className="card-content">
                            <p className="phone-location">
                              <MapPin size={14} aria-hidden />
                              {i === 0 ? t.area0 : t.area1}
                            </p>
                            <div className="card-title">
                              <h3>{v.name}</h3>
                              <span className="card-action">
                                {t.exploreVilla}
                                <ChevronRight size={15} />
                              </span>
                            </div>
                            <Specs villa={v} t={t} />
                          </div>
                        </a>
                      </Reveal>
                    ))}
                  </div>
                </section>
              </>
            )}
            <section id="experiences" className="experience-band">
              <div className="frame exp-inner">
                <div>
                  <span className="eyeline">
                    <span className="gold-rule" />
                    {t.exp}
                  </span>
                  <h2>{t.services}</h2>
                </div>
                <div className="service-list">
                  {[
                    [ChefHat, "chef"],
                    [PartyPopper, "event"],
                    [CarFront, "transfer"],
                  ].map(([Icon, k]) => (
                    <button key={k} onClick={() => open("contact", t[k])}>
                      <Icon size={25} strokeWidth={1.3} />
                      <span>
                        <strong>{t[k]}</strong>
                        <small>{t[k + "Text"]}</small>
                      </span>
                      <ChevronRight size={16} />
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
        <footer>
          <div className="frame footer-inner">
            <a
              href="#top"
              className="brand-link"
              onClick={(e) => {
                e.preventDefault();
                section("top");
              }}
            >
              <Brand />
            </a>
            <span className="foot-loc">{t.island}</span>
            <button onClick={() => open("contact")}>{t.contact}</button>
            <button
              aria-label={t.top}
              className="top-link"
              onClick={() =>
                window.scrollTo({
                  top: 0,
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                })
              }
            >
              <CircleArrowUp size={21} />
            </button>
          </div>
        </footer>
        <AdminChat
          key={detail?.id || "all"}
          t={t}
          search={search}
          onBook={(stay) => {
            if (!stay) return booking(detail);
            setSearch({ ...stay, guests: stay.guests || 2 });
            setEntry(stay.start && stay.end ? 1 : 0);
            open("booking");
          }}
          open={dialog === "contact"}
          onOpen={() => open("contact")}
          onClose={() => setDialog(null)}
          hidden={suspended}
          topic={subject || detail?.name || ""}
          restoreFocus={opener}
        />
        {dialog === "booking" ? (
          <Booking
            {...{ t, lang, search, setSearch, entry }}
            onDone={() => section("top")}
            today={today || phuketToday()}
            onClose={() => setDialog(null)}
            restoreFocus={opener}
          />
        ) : (
          (dialog === "story" || dialog === "journal") && (
            <Panel
              open
              onClose={() => setDialog(null)}
              title={t[dialog]}
              closeLabel={t.close}
              restoreFocus={opener}
            >
              {dialog === "story" ? (
                <article className="article">
                  <img src={villas[0].photo} alt={villas[0].name} />
                  <p>{t.storyText}</p>
                  <Button onClick={() => section("villas")}>{t.explore}</Button>
                </article>
              ) : (
                <Journal t={t} />
              )}
            </Panel>
          )
        )}
      </main>
    </SiteContext.Provider>
  );
}
