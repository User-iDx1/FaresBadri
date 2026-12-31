import React, { useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";

type Destination = { id: string; title: string; description: string };

const destinations: Destination[] = [
  { id: "home", title: "الرئيسية", description: "العودة إلى بداية الموقع" },
  { id: "about", title: "من أنا", description: "نبذة وتعريف" },
  { id: "services", title: "الخدمات", description: "الخدمات المتاحة" },
  { id: "builder", title: "منشئ المشاريع", description: "تجهيز طلب مشروع" },
  { id: "projects", title: "المشاريع", description: "الأعمال والتجارب" },
  { id: "articles", title: "المقالات", description: "المحتوى والمقالات" },
  { id: "content", title: "الحسابات", description: "منصات التواصل والمحتوى" },
  { id: "faq", title: "الأسئلة الشائعة", description: "إجابات ومعلومات" },
  { id: "booking", title: "الحجز والتواصل", description: "طلب موعد أو تواصل" }
];

function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const value = query.trim().toLocaleLowerCase();
    return destinations.filter(item => !value || `${item.title} ${item.description}`.toLocaleLowerCase().includes(value));
  }, [query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen(value => !value);
      }
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (open) {
      const input = document.querySelector<HTMLInputElement>("#fb-command-search");
      input?.focus();
    } else setQuery("");
  }, [open]);

  const go = (id: string) => {
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", `#${id}`);
    }
    setOpen(false);
  };

  return <>
    <button className="fb-command-trigger" type="button" onClick={() => setOpen(true)} aria-label="فتح البحث السريع">
      <span aria-hidden="true">⌕</span><span>بحث سريع</span><kbd>Ctrl K</kbd>
    </button>
    {open && <div className="fb-command-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
      <section className="fb-command-dialog" role="dialog" aria-modal="true" aria-labelledby="fb-command-title">
        <div className="fb-command-head">
          <div><strong id="fb-command-title">التنقل السريع</strong><small>ابحث عن قسم في الموقع</small></div>
          <button type="button" onClick={() => setOpen(false)} aria-label="إغلاق">Esc</button>
        </div>
        <input id="fb-command-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="اكتب اسم القسم..." autoComplete="off" />
        <div className="fb-command-results">
          {filtered.map(item => <button className="fb-command-item" type="button" key={item.id} onClick={() => go(item.id)}>
            <span className="fb-command-icon" aria-hidden="true">↗</span>
            <span><b>{item.title}</b><small>{item.description}</small></span>
            <span className="fb-command-arrow">←</span>
          </button>)}
          {filtered.length === 0 && <p className="fb-command-empty">ما لقينا قسم بهذا الاسم.</p>}
        </div>
        <footer><span>التنقل بلوحة المفاتيح</span><span><kbd>Ctrl</kbd> + <kbd>K</kbd> للفتح</span></footer>
      </section>
    </div>}
  </>;
}

function App() {
  return <CommandPalette />;
}

const host = document.createElement("div");
host.id = "fares-react-enhancements";
document.body.appendChild(host);
createRoot(host).render(<App />);
