"use client";
import { useEffect, useRef, useState } from "react";
import { Check, Search } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { SearchFields, StayCalendar, shortDate } from "./search-fields";
import { BookingSteps } from "./booking-steps";
import { Button } from "./ui/button";
import { Panel } from "./ui/dialog";
import { available, nightsBetween, rate } from "@/lib/content";
import { estateApi, track } from "@/lib/api";
import { useEstate, ContactLinks } from "./site-context";
export const initialSearch = { start: "", end: "", guests: 0, villa: "any" };
export function Booking({
  t,
  lang,
  search,
  setSearch,
  today,
  entry,
  onClose,
  onDone,
  restoreFocus,
}) {
  const { site, villas } = useEstate();
  const [busy, setBusy] = useState(false),
    [problem, setProblem] = useState("");
  const [guest, setGuest] = useState({ name: "", email: "", consent: false });
  const counted = useRef("");
  const [step, setStep] = useState(entry),
    [showResults, setShowResults] = useState(
      entry === 1 && Boolean(search.start && search.end),
    ),
    [error, setError] = useState(false),
    [chosen, setChosen] = useState(null),
    [reference, setReference] = useState("");
  const resultsRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const valid = search.start >= today && search.end > search.start;
  const guests = search.guests || 2;
  const matches = valid
    ? villas.filter(
        (v) =>
          (search.villa === "any" || v.id === search.villa) &&
          available(v, search.start, search.end, guests),
      )
    : [];
  const duration = valid ? nightsBetween(search.start, search.end) : 0;
  const total = chosen ? chosen.rate * duration + chosen.fee : 0;
  useEffect(() => {
    if (step === 1 && showResults && valid) {
      const key = JSON.stringify(search);
      if (counted.current !== key) {
        counted.current = key;
        track(site, "search", lang, search.villa === "any" ? "" : search.villa);
      }
    }
  }, [step, showResults, valid, search, site, lang]);
  const titles = [t.plan, t.select, t.pay, t.confirmation];
  function find() {
    if (!valid) {
      setError(true);
      setShowResults(false);
      return;
    }
    setError(false);
    setShowResults(true);
    setStep(1);
    requestAnimationFrame(() =>
      resultsRef.current?.scrollIntoView({ block: "nearest" }),
    );
  }
  function change(update) {
    setError(false);
    setShowResults(false);
    setSearch(update);
  }
  async function confirm(e) {
    e.preventDefault();
    if (busy || !guest.name.trim() || !guest.consent || !site.requests) return;
    setBusy(true);
    setProblem("");
    try {
      const result = await estateApi({
        action: "request",
        ...guest,
        name: guest.name.trim(),
        email: guest.email.trim(),
        lang,
        villa: chosen.id,
        start: search.start,
        end: search.end,
        guests,
        total,
      });
      setReference(result.reference);
      setStep(3);
    } catch (e) {
      setProblem(
        e.message === "unavailable"
          ? t.changed
          : e.message === "limit"
            ? t.tryLater
            : t.requestError,
      );
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    if (step >= 2) document.querySelector(".panel-body")?.scrollTo(0, 0);
  }, [step]);
  return (
    <Panel
      open
      onClose={onClose}
      title={titles[step]}
      closeLabel={t.close}
      restoreFocus={restoreFocus}
      wide
    >
      {!site.requests ? (
        <div className="stay-request">
          <p>{t.paused}</p>
          <ContactLinks site={site} t={t} />
        </div>
      ) : (
        <>
          <BookingSteps step={step} labels={[t.s1, t.s2, t.s3, t.s4]} />
          <motion.div
            key={step}
            className="booking-step-page"
            initial={reduceMotion ? false : { opacity: 0.3, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.34, ease: "easeOut" }}
          >
            {step <= 1 && (
              <>
                <SearchFields
                  {...{ t, lang, search, today }}
                  setSearch={change}
                  compact
                />
                {step === 1 && (
                  <StayCalendar
                    {...{ t, lang, search, today }}
                    setSearch={change}
                  />
                )}
                {error && (
                  <p role="alert" className="error">
                    {t.rangeError}
                  </p>
                )}
                <div className="booking-actions">
                  <small>{t.estimate}</small>
                  <Button
                    onClick={() => {
                      if (step === 0) {
                        setStep(1);
                        setShowResults(false);
                      } else find();
                    }}
                  >
                    <Search size={16} />
                    {step === 0 ? t.select : t.find}
                  </Button>
                </div>
                {step === 1 && showResults && (
                  <section
                    ref={resultsRef}
                    className="matches"
                    aria-live="polite"
                  >
                    <h3>{t.result}</h3>
                    {matches.length ? (
                      matches.map((v) => (
                        <div className="match" key={v.id}>
                          <img src={v.photo} alt="" />
                          <div>
                            <strong>{v.name}</strong>
                            <small>
                              {rate(v.rate, lang)} / {t.perNight}
                              {v.fee
                                ? " + " + rate(v.fee, lang) + " " + t.fee
                                : ""}
                            </small>
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => {
                              setChosen(v);
                              setProblem("");
                              setStep(2);
                            }}
                          >
                            {t.choose}
                          </Button>
                        </div>
                      ))
                    ) : (
                      <p>{t.empty}</p>
                    )}
                  </section>
                )}
              </>
            )}
            {step >= 2 && chosen && (
              <>
                {step === 3 && (
                  <div className="receipt">
                    <Check size={22} />
                    <div>
                      {t.receipt}
                      <strong>{reference}</strong>
                    </div>
                  </div>
                )}
                <div className="summary">
                  <img src={chosen.photo} alt={chosen.name} />
                  <div>
                    <h3>{chosen.name}</h3>
                    <p>
                      {shortDate(search.start, lang)} –{" "}
                      {shortDate(search.end, lang)}
                    </p>
                    <p>
                      {t.count("night", duration)} ·{" "}
                      {t.count("guestsUnit", guests)}
                    </p>
                  </div>
                </div>
                <div className="sumline">
                  <span>
                    {rate(chosen.rate, lang)} × {t.count("night", duration)}
                  </span>
                  <strong>{rate(chosen.rate * duration, lang)}</strong>
                </div>
                {chosen.fee > 0 && (
                  <div className="sumline">
                    <span>{t.fee}</span>
                    <strong>{rate(chosen.fee, lang)}</strong>
                  </div>
                )}
                <div className="sumline grand">
                  <span>{t.total}</span>
                  <strong>{rate(total, lang)}</strong>
                </div>
                <p className="demo-note">{t.estimate}</p>
                {step === 2 ? (
                  <form className="stay-request" onSubmit={confirm}>
                    {t.policies && (
                      <p style={{ whiteSpace: "pre-line" }}>{t.policies}</p>
                    )}
                    <label>
                      {t.guestName}
                      <input
                        required
                        autoComplete="name"
                        value={guest.name}
                        maxLength={100}
                        onChange={(e) =>
                          setGuest({ ...guest, name: e.target.value })
                        }
                      />
                    </label>
                    <label>
                      {t.email}
                      <input
                        required
                        autoComplete="email"
                        value={guest.email}
                        maxLength={254}
                        type="email"
                        onChange={(e) =>
                          setGuest({ ...guest, email: e.target.value })
                        }
                      />
                    </label>
                    <label className="permission">
                      <input
                        required
                        type="checkbox"
                        checked={guest.consent}
                        onChange={(e) =>
                          setGuest({ ...guest, consent: e.target.checked })
                        }
                      />
                      {t.consent}
                    </label>
                    {problem && (
                      <p role="alert" className="error">
                        {problem}
                      </p>
                    )}
                    <div className="booking-actions">
                      <Button
                        type="button"
                        disabled={busy}
                        variant="outline"
                        onClick={() => setStep(1)}
                      >
                        {t.back}
                      </Button>
                      <Button
                        type="submit"
                        disabled={busy || !guest.name.trim()}
                      >
                        {busy ? "…" : t.confirm}
                      </Button>
                    </div>
                  </form>
                ) : (
                  <div className="booking-actions">
                    <Button onClick={onDone}>{t.done}</Button>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </>
      )}
    </Panel>
  );
}
