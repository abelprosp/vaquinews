"use client";
import { useState, useEffect } from "react";
import {
  Menu,
  Search,
  Bookmark,
  X,
  Clock3,
  ChevronLeft,
  ChevronRight,
  MapPin,
} from "lucide-react";
type Post = Record<"id" | "title" | "cat" | "summary" | "date" | "image" | "author", string>;
const date = (p: Post) =>
  new Date(p.date.slice(0, 10) + "T12:00:00").toLocaleDateString("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
const readSaved = (): string[] => {
  try {
    const v = JSON.parse(localStorage.vaqui || "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
};
// Escapes a URL for use inside a quoted CSS url("...") value.
const cssUrl = (u: string) => u.replace(/["\\\n\r]/g, (c) => "\\" + c);
const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export default function Home() {
  const [loading, load] = useState(true);
  const [posts, set] = useState<Post[]>([]),
    [saved, save] = useState<string[]>([]),
    [tab, choose] = useState("Início"),
    [panel, show] = useState(""),
    [q, query] = useState(""),
    [i, slide] = useState(0),
    [key, open] = useState(""),
    [body, write] = useState<string[]>([]),
    [error, fail] = useState(false);
  useEffect(() => {
    save(readSaved());
    const sync = () => {
      open(location.hash.slice(1));
      window.scrollTo(0, 0);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === "Escape") show("");
    };
    sync();
    window.addEventListener("popstate", sync);
    window.addEventListener("keydown", esc);
    fetch("/api/posts")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((p) => {
        set(p || []);
      })
      .catch(() => {
        fail(true);
        set([]);
      })
      .finally(() => load(false));
    return () => {
      window.removeEventListener("popstate", sync);
      window.removeEventListener("keydown", esc);
    };
  }, []);
  const current = posts.find((p) => p.id === key);
  useEffect(() => {
    if (!current) return;
    let active = true;
    write(["Carregando…"]);
    fetch("/api/posts?id=" + current.id)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((lines) => active && write(lines))
      .catch(
        () =>
          active &&
          write(["Não foi possível carregar o texto. Atualize a página."]),
      );
    return () => {
      active = false;
    };
  }, [current]);
  function go(t: string, id = "") {
    history.pushState({}, "", id ? "#" + id : location.pathname);
    open(id);
    choose(t);
    show("");
    slide(0);
    window.scrollTo(0, 0);
  }
  function mark(p: Post) {
    const a = saved.includes(p.id)
      ? saved.filter((x) => x !== p.id)
      : [...saved, p.id];
    save(a);
    localStorage.vaqui = JSON.stringify(a);
  }
  const tabs = [
    "Início",
    ...new Set([
      "Negócios",
      "Economia",
      "Agronegócio",
      "Indústria",
      "Inovação",
      "Artigos",
      ...posts.map((p) => p.cat),
    ]),
  ];
  const list = posts.filter(
    (p) =>
      tab === "Início" ||
      (tab === "Salvos"
        ? saved.includes(p.id)
        : tab === "Busca"
          ? norm(p.title + p.summary + p.cat).includes(norm(q))
          : p.cat === tab),
  );
  const hero = list[i],
    home = tab === "Início" && list.length > 0;
  const bookmark = (p: Post) => (
    <button
      className="save"
      aria-label={
        saved.includes(p.id) ? "Remover dos salvos" : "Salvar matéria"
      }
      onClick={() => mark(p)}
    >
      <Bookmark
        size={20}
        fill={saved.includes(p.id) ? "currentColor" : "none"}
      />
    </button>
  );
  function card(p: Post) {
    return (
      <article key={p.id}>
        <a
          href={"#" + p.id}
          onClick={(e) => {
            e.preventDefault();
            go(tab, p.id);
          }}
        >
          <img src={p.image} alt="" />
          <div>
            <b>{p.cat}</b>
            <h3>{p.title}</h3>
            <small>
              <Clock3 />
              {date(p)}
            </small>
          </div>
        </a>
        {bookmark(p)}
      </article>
    );
  }
  return (
    <>
      <header>
        <div className="bar wrap">
          <button
            aria-expanded={panel === "menu"}
            aria-controls="menu-panel"
            onClick={() => show(panel === "menu" ? "" : "menu")}
          >
            <Menu />
            <span className="hide-sm">Menu</span>
          </button>
          <button onClick={() => go("Início")}>
            <img className="logo" src="/logo.png" alt="VAQUI News" />
          </button>
          <div className="actions">
            <button
              aria-label="Buscar"
              onClick={() => {
                query("");
                go("Busca");
              }}
            >
              <Search />
            </button>
            <button aria-label="Salvos" onClick={() => go("Salvos")}>
              <Bookmark />
              <span className="hide-sm">Salvos</span>
            </button>
          </div>
        </div>
        <nav>
          {tabs.map((t) => (
            <button
              key={t}
              className={tab === t ? "on" : ""}
              aria-current={tab === t ? "page" : undefined}
              onClick={() => go(t)}
            >
              {t}
            </button>
          ))}
        </nav>
      </header>
      {panel && (
        <div className="shade" onClick={() => show("")}>
          <aside
            id="menu-panel"
            role="dialog"
            aria-modal="true"
            aria-label="Menu de seções"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => show("")}>
              <X /> Fechar
            </button>
            {[...tabs, "Salvos", "Busca"].map((t) => (
              <button key={t} onClick={() => go(t)}>
                {t}
              </button>
            ))}
          </aside>
        </div>
      )}
      <main className="wrap">
        {loading ? (
          <p>Carregando notícias…</p>
        ) : current ? (
          <section className="read">
            <button onClick={() => go(tab)}>
              <ChevronLeft /> Voltar
            </button>
            <b>{current.cat}</b>
            <h1>{current.title}</h1>
            <p>{current.summary}</p>
            <small>
              {current.author} · {date(current)} {bookmark(current)}
            </small>
            <img src={current.image} alt="" />
            {body.map((line, j) =>
              line.startsWith("img:https://") ? (
                <img key={j} src={line.slice(4)} alt="" />
              ) : (
                <p key={j}>{line}</p>
              ),
            )}
          </section>
        ) : (
          <>
            {home && (
              <div className="top">
                <section
                  className="hero"
                  style={{
                    backgroundImage:
                      'linear-gradient(0deg,rgba(0,0,0,.94),rgba(0,0,0,.52) 43%,transparent 85%),url("' +
                      cssUrl(hero.image) +
                      '")',
                  }}
                >
                  <a
                    href={"#" + hero.id}
                    onClick={(e) => {
                      e.preventDefault();
                      go(tab, hero.id);
                    }}
                  >
                    <b>{hero.cat}</b>
                    <h1>{hero.title}</h1>
                    <p>{hero.summary}</p>
                  </a>
                  {list.length > 1 && (
                    <div className="controls">
                      {list.slice(0, 4).map((p, j) => (
                        <button
                          key={p.id}
                          aria-label={"Destaque " + (j + 1)}
                          className={i === j ? "active" : ""}
                          onClick={() => slide(j)}
                        />
                      ))}
                      <button
                        className="arrow prev"
                        aria-label="Anterior"
                        onClick={() =>
                          slide(
                            (i + Math.min(4, list.length) - 1) %
                              Math.min(4, list.length),
                          )
                        }
                      >
                        <ChevronLeft />
                      </button>
                      <button
                        className="arrow next"
                        aria-label="Próximo"
                        onClick={() =>
                          slide((i + 1) % Math.min(4, list.length))
                        }
                      >
                        <ChevronRight />
                      </button>
                    </div>
                  )}
                </section>
                <section className="side">
                  {list
                    .slice(0, 4)
                    .filter((p) => p !== hero)
                    .map(card)}
                </section>
              </div>
            )}
            {tab === "Busca" && (
              <input
                autoFocus
                placeholder="Buscar notícias e artigos"
                value={q}
                onChange={(e) => query(e.target.value)}
              />
            )}
            {(!home || list.length > 4) && (
              <>
                <h2>{tab === "Início" ? "Últimas notícias" : tab}</h2>
                <div className="grid">{list.slice(home ? 4 : 0).map(card)}</div>
              </>
            )}
            {!list.length && (
              <p>
                {error
                  ? "Não foi possível consultar o Notion. Verifique a conexão e atualize a página."
                  : tab === "Salvos"
                    ? "Use o ícone de marcador para salvar matérias neste dispositivo."
                    : tab === "Início" ? "Ainda não há notícias publicadas." : "Nenhuma matéria encontrada."}
              </p>
            )}
          </>
        )}
      </main>
      <footer>
        <MapPin size={16} />
        Vale do Taquari, RS
      </footer>
    </>
  );
}
