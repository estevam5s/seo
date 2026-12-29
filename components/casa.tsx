"use client";
import Link from "next/link"; import { useState } from "react";
/** Faixas de foto que abrem ao passar o mouse, como no modelo. */
export function Faixas({ l }: { l: { h: string; f: string; t: string; p: string }[] }) { const [k, s] = useState(0); return <div className="fxs">{l.map((x, i) => <Link key={x.h} href={x.h} className={i === k ? "on" : ""} onPointerEnter={() => s(i)} onFocus={() => s(i)}><img src={`/fotos/${x.f}.webp`} alt="" loading="lazy" width={1400} height={900} /><span className="t"><h3>{x.t}</h3><p>{x.p}</p></span></Link>)}</div>; }
