"use client";
import { useId, useState } from "react";
import { CalendarDays, ChevronDown, House, UsersRound } from "lucide-react";
import { Calendar } from "./ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { useEstate } from "./site-context";
import { blocked, dayKey, locales, nextDay } from "@/lib/content";

function asDate(value) { return value ? new Date(value + "T12:00:00") : undefined; }
export function shortDate(value, lang) {
  return value ? new Intl.DateTimeFormat(locales[lang], {day:"numeric",month:"short",year:"numeric"}).format(asDate(value)) : "";
}
function calendarLabels(t) {
  return {labelNext:()=>t.nextMonth, labelPrevious:()=>t.prevMonth};
}
function Field({icon:Icon, label, controlId, children}) {
  return <div className="field"><Icon size={19} strokeWidth={1.35} aria-hidden/>
    <div className="field-body"><label className="field-label" htmlFor={controlId}>{label}</label>{children}</div>
  </div>;
}
function DateField({label, value, minimum, villa, checkIn, lang, t, onChange}) {
  const [open,setOpen] = useState(false);
  const controlId = useId();
  function select(date) {
    onChange(date ? dayKey(date) : "");
    setOpen(false);
  }
  return <Field icon={CalendarDays} label={label} controlId={controlId}>
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger id={controlId} type="button" aria-label={label} className="picker-trigger">
        <span>{shortDate(value,lang) || t.dates}</span><ChevronDown size={14}/>
      </PopoverTrigger>
      <PopoverContent aria-label={label}>
        <Calendar mode="single" autoFocus lang={lang} labels={calendarLabels(t)}
          selected={asDate(value)} defaultMonth={asDate(value || minimum)} startMonth={asDate(minimum)}
          disabled={date=>dayKey(date)<minimum || Boolean(checkIn && villa && blocked(villa,dayKey(date)))}
          onSelect={select}/>
        {value && <button type="button" className="clear-date" onClick={()=>select(undefined)}>{t.clearDate}</button>}
      </PopoverContent>
    </Popover>
  </Field>;
}
function ChoiceField({icon, label, value, onChange, options}) {
  const controlId = useId();
  return <Field icon={icon} label={label} controlId={controlId}>
    <Select value={String(value)} onValueChange={onChange}>
      <SelectTrigger id={controlId} aria-label={label}><SelectValue>{options.find(([id])=>String(id)===String(value))?.[1]}</SelectValue></SelectTrigger>
      <SelectContent>{options.map(([id,name])=><SelectItem key={id} value={String(id)}>{name}</SelectItem>)}</SelectContent>
    </Select>
  </Field>;
}
export function SearchFields({t,lang,search,setSearch,today,compact=false,detail=false}) {
  const {villas}=useEstate();
  const villa = villas.find(v=>v.id===search.villa);
  function change(key,value) {
    setSearch(prev=>{
      const next={...prev,[key]:value};
      if (key==="start" && value && value>=next.end) next.end="";
      return next;
    });
  }
  return <div className={compact?"fields fields-compact":"fields"}>
    <DateField checkIn label={t.in} value={search.start} minimum={today} {...{lang,t,villa}} onChange={v=>change("start",v)}/>
    <DateField label={t.out} value={search.end} minimum={nextDay(search.start||today)} {...{lang,t,villa}} onChange={v=>change("end",v)}/>
    <ChoiceField icon={UsersRound} label={t.guests} value={search.guests} onChange={v=>change("guests",Number(v))}
      options={[...(!compact||detail?[[0,t.addGuests]]:[]),...Array.from({length:Math.max(...villas.map(v=>v.capacity))},(_,i)=>[i+1,t.count("guestsUnit",i+1)])]}/>
    {!detail && <ChoiceField icon={House} label={compact?t.villa:t.map} value={search.villa} onChange={v=>change("villa",v)}
      options={[["any",compact?t.any:t.phuket],...villas.map((v,i)=>[v.id,compact?v.name:(i===0?t.area0:t.area1)])]}/>}
  </div>;
}
export function StayCalendar({t,lang,search,setSearch,today}) {
  const {villas}=useEstate();
  const villa = villas.find(v=>v.id===search.villa);
  const choosingEnd = Boolean(search.start && !search.end);
  function choose(date) {
    const key=dayKey(date);
    setSearch(prev=>choosingEnd && key>prev.start ? {...prev,end:key} : {...prev,start:key,end:""});
  }
  return <Calendar className="range-calendar" mode="range" lang={lang} labels={calendarLabels(t)}
    key={(search.start || today).slice(0,7)} startMonth={asDate(today)} defaultMonth={asDate(search.start||today)}
    selected={search.start ? {from:asDate(search.start),to:asDate(search.end)} : undefined}
    disabled={date=>{
      const key=dayKey(date);
      return key<today || Boolean(villa && blocked(villa,key) && !(choosingEnd && key>search.start));
    }}
    onSelect={(_range,date)=>choose(date)}/>;
}
