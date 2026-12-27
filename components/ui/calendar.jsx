"use client";
import { useEffect, useRef } from "react";
import { DayPicker } from "react-day-picker";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { enGB, th, zhCN, ru } from "react-day-picker/locale";
import { dayKey, locales } from "@/lib/content";
import { Button } from "./button";
import { cn } from "@/lib/utils";

const languages = {en:enGB, th, zh:zhCN, ru};
function CalendarDayButton({day, modifiers, className, ...props}) {
  const ref = useRef(null);
  useEffect(() => { if (modifiers.focused) ref.current?.focus(); }, [modifiers.focused]);
  return <Button ref={ref} type="button" variant="ghost" data-day={dayKey(day.date)}
    className={cn("calendar-day", className)} {...props}/>;
}
function CalendarChevron({orientation}) {
  const Icon = orientation === "left" ? ChevronLeft : ChevronRight;
  return <Icon aria-hidden size={17}/>;
}
export function Calendar({lang, className, ...props}) {
  return <div data-slot="calendar" className={cn("estate-calendar", className)}>
    <DayPicker showOutsideDays={false} locale={languages[lang]} weekStartsOn={1}
      formatters={{formatCaption:date=>new Intl.DateTimeFormat(locales[lang],{month:"long",year:"numeric"}).format(date)}}
      components={{Chevron:CalendarChevron, DayButton:CalendarDayButton}} {...props}/>
  </div>;
}
