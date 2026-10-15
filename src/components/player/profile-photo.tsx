"use client";

import { useEffect, useState } from "react";

/** Bounded retries recover temporary session/network failures, including a 60s rate limit. */
function Photo({src, name, className}: {src:string; name:string; className?:string}) {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!failed || attempt >= 2) return;
    const timer = setTimeout(() => { setFailed(false); setAttempt(n => n + 1); }, attempt === 0 ? 1500 : 65_000);
    return () => clearTimeout(timer);
  }, [failed, attempt]);
  const url = attempt && src.startsWith("/api/profile/")
    ? `${src}${src.includes("?") ? "&" : "?"}retry=${attempt}` : src;
  return <>
    {failed && <span aria-label={name}>{name.slice(0,2).toUpperCase()}</span>}
    {/* eslint-disable-next-line @next/next/no-img-element -- authenticated media endpoint */}
    <img key={attempt} src={url} alt="" className={className} style={failed ? {display:"none"} : undefined} onError={() => setFailed(true)}/>
  </>;
}

export function ProfilePhoto({src, name, className="size-full object-cover"}: {src?:string|null; name:string; className?:string}) {
  return src ? <Photo key={src} src={src} name={name} className={className}/> : <span aria-label={name}>{name.slice(0,2).toUpperCase()}</span>;
}
