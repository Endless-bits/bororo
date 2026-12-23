"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from "react";
import { CATEGORIAS, FERIA, MARCA } from "@/lib/config";
import { diasEntre, fechaCorta, finDeSemana, hoyEnCali, llano, partes, suma } from "@/lib/fechas";
import { aterriza, despega, mide, pocoMovimiento, SAL, type Vuelo } from "@/lib/movimiento";
import type { Evento } from "@/lib/tipos";
import { Abajo, Atras, Chulo, Equis, Lupa, Pausa, Seguir } from "./Iconos";
import { Pie } from "./Pie";
import { Flyer, Tarjeta } from "./Tarjeta";
import { VistaEvento } from "./VistaEvento";

type Cuando = "hoy" | "finde" | "feria" | "fecha";
type Filtros = { q: string; cuando: Cuando | null; dia: string | null; cat: string | null };
type Seccion = { titulo: string; sub?: string; clase: string; eventos: Evento[] };

const VACIO: Filtros = { q: "", cuando: null, dia: null, cat: null };
const SITIOS_RUEDA = 21;

/* La dirección manda: /evento/x abre la capa, cualquier otra la cierra. */
const CAMBIO = "vitrina:direccion";
const escucha = (f: () => void) => {
  addEventListener("popstate", f);
  addEventListener(CAMBIO, f);
  return () => {
    removeEventListener("popstate", f);
    removeEventListener(CAMBIO, f);
  };
};
const slugActual = () => {
  const m = location.pathname.match(/^\/evento\/([^/]+)$/);
  return m ? decodeURIComponent(m[1]) : null;
};
const nada = () => () => {};

export function Vitrina({ eventos, hoy: hoyServidor, fijo }: { eventos: Evento[]; hoy: string; fijo: boolean }) {
  // La página se guarda en caché: el día se corrige con la hora de Cali al abrirla.
  const hoy = useSyncExternalStore(nada, () => (fijo ? hoyServidor : hoyEnCali()), () => hoyServidor);
  const slug = useSyncExternalStore(escucha, slugActual, () => null);
  const abierto = slug ? (eventos.find((e) => e.slug === slug) ?? null) : null;

  const home = useRef<HTMLDivElement>(null);
  const capa = useRef<HTMLDivElement>(null);
  const vuelo = useRef<Vuelo | null>(null);
  const origen = useRef<{ slug: string; fly: HTMLElement; enlace: HTMLElement } | null>(null);
  const saliendo = useRef(false);
  const regreso = useRef(false);

  const [f, setF] = useState<Filtros>(VACIO);
  const [tocado, setTocado] = useState(false);
  const [ciudad, setCiudad] = useState(false);
  const [pausada, setPausada] = useState(false);
  const [fondo, setFondo] = useState<string>();

  const filtra = (cambio: Partial<Filtros>) => {
    setTocado(true);
    setF((x) => ({ ...x, ...cambio }));
  };

  /* Filtros ↔ dirección, para poder compartir "Salsa en Feria" */
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    const cuando = p.get("cuando");
    const cat = p.get("categoria");
    const inicial: Filtros = {
      q: p.get("q") ?? "",
      cuando: cuando && /^\d{4}-\d\d-\d\d$/.test(cuando) ? "fecha" : (["hoy", "finde", "feria"].find((k) => k === cuando) as Cuando | undefined) ?? null,
      dia: cuando && /^\d{4}-\d\d-\d\d$/.test(cuando) ? cuando : null,
      cat: cat && CATEGORIAS.includes(cat) ? cat : null,
    };
    if (inicial.q || inicial.cuando || inicial.cat) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- la dirección solo se conoce en el navegador
      setF(inicial);
      setTocado(true);
    }
  }, []);
  useEffect(() => {
    if (!tocado) return;
    const t = setTimeout(() => {
      if (location.pathname !== "/") return;
      const p = new URLSearchParams();
      if (f.q.trim()) p.set("q", f.q.trim());
      const cuando = f.dia ?? (f.cuando === "fecha" ? null : f.cuando);
      if (cuando) p.set("cuando", cuando);
      if (f.cat) p.set("categoria", f.cat);
      const s = p.toString();
      if (s !== location.search.slice(1)) history.replaceState(history.state, "", s ? `/?${s}` : "/");
    }, 300);
    return () => clearTimeout(t);
  }, [f, tocado]);

  /* La home queda viva debajo de la capa, pero quieta e inalcanzable */
  useLayoutEffect(() => {
    const h = home.current;
    if (h) h.inert = !!abierto;
  }, [abierto]);
  useEffect(() => {
    if (!abierto) return;
    const antes = document.title;
    document.title = `${abierto.nombre} · ${fechaCorta(abierto.fecha)} | ${MARCA}`;
    return () => {
      document.title = antes;
    };
  }, [abierto]);

  useLayoutEffect(() => {
    saliendo.current = false;
    const c = capa.current;
    if (!c || !slug) return;
    if (vuelo.current) despega(c, vuelo.current);
    else if (regreso.current) c.querySelector("[data-evscr]")?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180 });
    vuelo.current = null;
    regreso.current = false;
  }, [slug]);

  function abre(s: string, e: MouseEvent<HTMLAnchorElement>) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    if (saliendo.current) return;
    const enlace = e.currentTarget;
    const fly = enlace.querySelector<HTMLElement>(".fly");
    const imagen = fly?.querySelector("img")?.currentSrc ?? "";
    if (fly) vuelo.current = { medida: mide(fly), fly, deHome: !slug, imagen };
    if (fly && !slug) origen.current = { slug: s, fly, enlace };
    setFondo(imagen || undefined);
    setCiudad(false);
    const nivel = slug ? (Number(history.state?.capa) || 0) + 1 : 1;
    history.pushState({ capa: nivel }, "", `/evento/${s}`);
    dispatchEvent(new Event(CAMBIO));
  }

  function vuelve(alInicio = false) {
    const c = capa.current;
    if (!c || saliendo.current) return;
    const nivel = Number(history.state?.capa) || 0;
    if (nivel > 1 && !alInicio) {
      regreso.current = true;
      setFondo(undefined);
      history.back();
      return;
    }
    saliendo.current = true;
    const o = origen.current;
    const fly =
      o && o.slug === slug && o.fly.isConnected
        ? o.fly
        : (home.current?.querySelector<HTMLElement>(`[data-ev="${CSS.escape(slug ?? "")}"] .fly`) ?? null);
    aterriza(c, fly, () => {
      addEventListener("popstate", () => {
        requestAnimationFrame(() => { if (o?.enlace.isConnected) o.enlace.focus({ preventScroll: true }); });
      }, { once: true });
      if (nivel > 0) history.go(-nivel);
      else {
        history.pushState(null, "", "/");
        dispatchEvent(new Event(CAMBIO));
      }
    });
  }

  /* Qué se muestra */
  const vienen = eventos.filter((e) => e.fecha >= hoy);
  const finde = finDeSemana(hoy);
  const rangos: Record<string, readonly [string, string]> = { hoy: [hoy, hoy], finde, feria: [FERIA.desde, FERIA.hasta] };
  const entre = (e: Evento, [a, b]: readonly [string, string]) => e.fecha >= a && e.fecha <= b;
  const q = llano(f.q.trim());
  const hayFiltro = !!(q || f.cat || (f.cuando && f.cuando !== "fecha") || f.dia);

  let secciones: Seccion[];
  let vacio = "";
  if (!hayFiltro) {
    secciones = [
      { titulo: "Destacados", clase: "sec dest", eventos: vienen.filter((e) => e.destacado !== null).sort((a, b) => a.destacado! - b.destacado!) },
      { titulo: "Feria de Cali", sub: FERIA.texto, clase: "sec feria", eventos: vienen.filter((e) => entre(e, rangos.feria)) },
      { titulo: "Este fin de semana", clase: "sec finde", eventos: vienen.filter((e) => entre(e, finde)) },
      {
        // Lo de más de una semana, y lo cercano que no salió arriba: ningún evento queda escondido.
        titulo: "Próximos", clase: "sec grid",
        eventos: vienen.filter((e) => e.fecha > suma(hoy, 7) || !(entre(e, rangos.feria) || entre(e, finde))),
      },
    ].filter((s) => s.eventos.length > 0);
  } else {
    const rango = f.dia ? ([f.dia, f.dia] as const) : f.cuando ? rangos[f.cuando] : undefined;
    const xs = eventos.filter(
      (e) =>
        (!q || llano([e.nombre, e.lugar ?? "", ...e.artistas].join(" ")).includes(q)) &&
        (!f.cat || e.categorias.includes(f.cat)) &&
        (!rango || entre(e, rango)),
    );
    const orden = [...xs.filter((e) => e.fecha >= hoy), ...xs.filter((e) => e.fecha < hoy)];
    if (orden.length) {
      secciones = [{ titulo: orden.length === 1 ? "1 evento" : `${orden.length} eventos`, clase: "sec grid", eventos: orden }];
    } else {
      vacio = q
        ? `Nada con “${f.q.trim()}”.`
        : f.cuando === "hoy" && !f.cat
          ? "Hoy no hay eventos."
          : f.dia && !f.cat
            ? `El ${fechaCorta(f.dia).toLowerCase()} no hay eventos.`
            : "No hay eventos con ese filtro.";
      secciones = [{ titulo: "Lo que viene", clase: "sec grid", eventos: vienen.slice(0, 4) }];
    }
  }

  const conFlyer = vienen.filter((e) => e.flyer);
  const rueda = [
    ...conFlyer.filter((e) => e.rueda !== null).sort((a, b) => a.rueda! - b.rueda!),
    ...conFlyer.filter((e) => e.rueda === null && e.destacado !== null),
    ...conFlyer.filter((e) => e.rueda === null && e.destacado === null),
  ].slice(0, 7);

  const ultimo = vienen.at(-1)?.fecha ?? hoy;
  const dias = Array.from({ length: Math.min(60, Math.max(28, diasEntre(hoy, ultimo) + 1)) }, (_, i) => suma(hoy, i));
  const conEvento = new Set(vienen.map((e) => e.fecha));

  /* Filtros: el fondo se desliza hasta la píldora activa */
  const colocado = useRef(false);
  const ajusta = useRef(() => {});
  useLayoutEffect(() => {
    ajusta.current = () => {
      const pista = home.current?.querySelector<HTMLElement>("[data-when]");
      const ind = pista?.querySelector<HTMLElement>("[data-ind]");
      if (!pista || !ind) return;
      const on = pista.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!on) {
        ind.style.opacity = "0";
        return;
      }
      const nuevo = ind.style.opacity !== "1";
      if (nuevo) ind.style.transition = "opacity .2s";
      ind.style.width = on.offsetWidth + "px";
      ind.style.transform = `translateX(${on.offsetLeft}px)`;
      ind.style.opacity = "1";
      if (nuevo) {
        ind.getBoundingClientRect();
        ind.style.transition = "";
      }
    };
    ajusta.current();
  });
  useLayoutEffect(() => {
    const on = home.current?.querySelector<HTMLElement>('[data-when] [aria-pressed="true"]');
    const riel = on?.closest<HTMLElement>(".rail");
    if (on && riel) {
      riel.scrollTo({
        left: on.offsetLeft - (riel.clientWidth - on.offsetWidth) / 2,
        behavior: colocado.current && !pocoMovimiento() ? "smooth" : "auto",
      });
    }
    colocado.current = true;
  }, [f.cuando]);
  useEffect(() => {
    const h = home.current;
    if (!h) return;
    const ro = new ResizeObserver(() => ajusta.current());
    ro.observe(h);
    document.fonts.ready.then(() => ajusta.current());
    return () => ro.disconnect();
  }, []);

  /* Entrada escalonada: 50 ms entre tarjetas. Las que faltan por verse esperan 18 px más
     abajo y suben al aparecer; nunca se vuelven transparentes, porque en el celular ya
     están a la vista cuando el observador avisa y se vería un salto negro. */
  const vistas = useRef(new WeakSet<Element>());
  const ojo = useRef<IntersectionObserver | null>(null);
  useLayoutEffect(() => {
    const h = home.current;
    if (!h) return;
    const primera = !ojo.current;
    ojo.current ??= new IntersectionObserver(
      (es) => {
        let i = 0;
        for (const x of es) {
          if (!x.isIntersecting) continue;
          ojo.current?.unobserve(x.target);
          (x.target as HTMLElement).style.translate = "";
          x.target.animate([{ translate: "0 18px" }, { translate: "none" }], { duration: 280, delay: Math.min(i++, 4) * 50, easing: SAL, fill: "backwards" });
        }
      },
      { rootMargin: "0px 0px -4% 0px" },
    );
    const quieto = pocoMovimiento();
    h.querySelectorAll<HTMLElement>(".card").forEach((c) => {
      if (vistas.current.has(c)) return;
      vistas.current.add(c);
      // Las que ya se ven al cargar entraron con CSS; repetirlas haría un parpadeo.
      const r = c.getBoundingClientRect();
      if (quieto || (primera && r.top < innerHeight * 0.96 && r.left < innerWidth)) return;
      c.style.translate = "0 18px";
      ojo.current?.observe(c);
    });
  });
  useEffect(() => () => {
    ojo.current?.disconnect();
    ojo.current = null;
    vistas.current = new WeakSet();
  }, []);

  /* El menú de ciudad se cierra al tocar fuera o con Escape */
  useEffect(() => {
    if (!ciudad) return;
    const fuera = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !(e.target as Element).closest("[data-ciudad]")) setCiudad(false);
    };
    addEventListener("pointerdown", fuera);
    addEventListener("keydown", fuera);
    return () => {
      removeEventListener("pointerdown", fuera);
      removeEventListener("keydown", fuera);
    };
  }, [ciudad]);

  const cuandos: [Cuando, string][] = [
    ["hoy", "Hoy"],
    ["finde", "Este fin de semana"],
    ...(hoy <= FERIA.hasta ? ([["feria", "Feria de Cali"]] as [Cuando, string][]) : []),
    ["fecha", f.dia ? fechaCorta(f.dia) : "Elegir fecha"],
  ];

  return (
    <>
      <div className={"app pagina" + (tocado ? "" : " carga")} ref={home}>
        <div className="scr">
          <header className="top">
            <div className="wrap">
              <span className="brand">{MARCA}</span>
              <label className="search">
                <Lupa />
                <input
                  type="text" enterKeyHint="search" autoComplete="off" aria-label="Busca un evento, artista o lugar"
                  placeholder="Busca un evento, artista o lugar" value={f.q} onChange={(e) => filtra({ q: e.target.value })}
                />
                {f.q && <button type="button" className="round tap" aria-label="Borrar búsqueda" onClick={() => filtra({ q: "" })}><Equis t={18} /></button>}
              </label>
              <button type="button" className="city tap" data-ciudad aria-expanded={ciudad} aria-label="Ciudad: Cali. Cambiar" onClick={() => setCiudad(!ciudad)}>Cali<Abajo /></button>
            </div>
            {ciudad && (
              <div className="menu" data-ciudad>
                <div style={{ background: "#2C2C32", fontWeight: 700 }}>Cali<Chulo /></div>
                <div style={{ color: "#A9A9B2" }}>Medellín<span style={{ fontSize: 14 }}>Próximamente</span></div>
                <div style={{ color: "#A9A9B2" }}>Bogotá<span style={{ fontSize: 14 }}>Próximamente</span></div>
              </div>
            )}
          </header>

          {!q && (
            <section className={"hero" + (pausada ? " quieto" : "")}>
              <div className="arc" aria-hidden="true">
                <div className="wheel" data-wheel>
                  {rueda.length > 0 && Array.from({ length: SITIOS_RUEDA }, (_, i) => {
                    const ev = rueda[i % rueda.length];
                    return (
                      <Link
                        key={i} href={`/evento/${ev.slug}`} prefetch={false} tabIndex={-1} draggable={false}
                        style={{ transform: `rotate(${((i * 360) / SITIOS_RUEDA).toFixed(3)}deg) translateY(calc(var(--R) * -1))` } as CSSProperties}
                        onClick={(e) => abre(ev.slug, e)}
                      >
                        <span className="fly tap"><Flyer ev={ev} sizes="232px" urgente={i < 3 || i > SITIOS_RUEDA - 3} /></span>
                      </Link>
                    );
                  })}
                </div>
              </div>
              <h1>¿Pa’ dónde vamos?</h1>
              <button type="button" className="round pausa tap" aria-label={pausada ? "Reanudar movimiento" : "Pausar movimiento"} onClick={() => setPausada(!pausada)}>
                {pausada ? <Seguir /> : <Pausa />}
              </button>
            </section>
          )}

          <div className="filters">
            <div className="rail">
              <div className="track" role="group" aria-label="Cuándo" data-when>
                <span className="ind" data-ind />
                {cuandos.map(([k, texto]) => (
                  <button key={k} type="button" className="pill tap" aria-pressed={f.cuando === k} onClick={() => filtra({ cuando: f.cuando === k ? null : k, dia: null })}>{texto}</button>
                ))}
              </div>
            </div>
            {f.cuando === "fecha" && (
              <div className="rail" role="group" aria-label="Elegir fecha">
                {dias.map((d) => {
                  const p = partes(d);
                  const hay = conEvento.has(d);
                  return (
                    <button
                      key={d} type="button" className={"day tap" + (hay ? " hay" : "")} aria-pressed={f.dia === d}
                      aria-label={fechaCorta(d) + (hay ? ", con eventos" : "")} onClick={() => filtra({ dia: f.dia === d ? null : d })}
                    >{p.dia}<b>{p.n}</b>{p.mes}<i /></button>
                  );
                })}
              </div>
            )}
            <div className="rail" role="group" aria-label="Categoría">
              {CATEGORIAS.map((k) => (
                <button key={k} type="button" className="cat tap" aria-pressed={f.cat === k} onClick={() => filtra({ cat: f.cat === k ? null : k })}>{k}</button>
              ))}
            </div>
          </div>

          <main>
            {vacio && (
              <section className="wrap vacio" aria-live="polite">
                <strong>{vacio}</strong>
                <p style={{ padding: "16px 0 22px", color: "#A9A9B2", maxWidth: "40ch" }}>Prueba con otra fecha o mira lo que viene.</p>
                <button type="button" className="chip tap" onClick={() => filtra(VACIO)}>Quitar filtros</button>
              </section>
            )}
            {/* Por posición: al filtrar, las tarjetas que ya están cambian de evento sin volver a entrar */}
            {secciones.map((s, i) => (
              <section key={i} className={s.clase}>
                <div className="wrap shead"><h2>{s.titulo}</h2><span style={{ color: "#A9A9B2" }}>{s.sub}</span></div>
                <div className="list">{s.eventos.map((e, j) => <Tarjeta key={j} ev={e} hoy={hoy} onAbrir={abre} />)}</div>
              </section>
            ))}
          </main>
          <Pie />
        </div>
      </div>

      {abierto && (
        <div className="app capa" key={abierto.slug}>
          <div className="lay" ref={capa}>
            <VistaEvento
              ev={abierto} eventos={eventos} hoy={hoy} onAbrir={abre} fondoFlyer={fondo} onVerMas={() => vuelve(true)}
              volver={<button type="button" className="vol tap" data-back onClick={() => vuelve()}><Atras />Volver</button>}
            />
          </div>
        </div>
      )}
    </>
  );
}
