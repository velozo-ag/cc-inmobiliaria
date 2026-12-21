"use client";

import { useEffect, useRef, useState } from "react";
import Image from "@/components/property/PropertyImage";
import Link from "next/link";
import { PiBookmarkSimple, PiBookmarkSimpleFill, PiXLight, PiWhatsappLogoLight, PiArrowUpRight, PiColumns, PiList, PiCaretLeft, PiCaretRight } from "react-icons/pi";
import { savedInquiryUrl, toggleSaved, useSavedItems } from "@/components/property/SavedProperties";
import { getOperationLabel } from "@/data/properties";
import styles from "./SavedDrawer.module.css";

const area = (value) => value > 0 ? `${value.toLocaleString("es-AR")} m²` : null;
const details = [
  ["Precio", (item) => item.priceLabel],
  ["Ubicación", (item) => item.location],
  ["Superficie total", (item) => area(item.totalM2)],
  ["Sup. cubierta", (item) => area(item.coveredM2)],
  ["Dormitorios", (item) => item.bedrooms],
  ["Baños", (item) => item.bathrooms],
  ["Cochera", (item) => item.hasGarage == null ? null : item.hasGarage ? "Sí" : "No"],
];

function SavedComparison({ items, close }) {
  const viewport = useRef(null);
  const [first, setFirst] = useState(0);
  const [visible, setVisible] = useState(2);
  useEffect(() => {
    const panel = viewport.current;
    const update = () => {
      const width = panel.querySelector("th").getBoundingClientRect().width;
      if (!width) return;
      setVisible(Math.round(panel.clientWidth / width));
      setFirst(Math.round(panel.scrollLeft / width));
    };
    const observer = new ResizeObserver(update);
    observer.observe(panel.querySelector("table"));
    panel.addEventListener("scroll", update);
    return () => {
      observer.disconnect();
      panel.removeEventListener("scroll", update);
    };
  }, [items.length]);
  const move = (direction) => {
    const panel = viewport.current;
    panel.scrollBy({ left: direction * panel.querySelector("th").getBoundingClientRect().width });
  };
  return (
    <>
    {items.length > visible && (
      <div className={styles.pager}>
        <button type="button" aria-label="Propiedad anterior" disabled={first === 0} onClick={() => move(-1)}><PiCaretLeft /></button>
        <span>{first + 1} a {Math.min(first + visible, items.length)} de {items.length}</span>
        <button type="button" aria-label="Propiedad siguiente" disabled={first + visible >= items.length} onClick={() => move(1)}><PiCaretRight /></button>
      </div>
    )}
    <div ref={viewport} className={styles.comparison} role="region" aria-label="Comparación de guardadas" tabIndex={0}
      style={{ "--count": items.length }}>
      <table>
        <thead>
          <tr>
            {items.map((item) => (
              <th scope="col" key={item.slug}>
                <Link href={`/${item.slug}`} onClick={close}>
                  <Image src={item.image} width={256} height={160} alt="" />
                  <span className={styles.eyebrow}>{getOperationLabel(item)}</span>
                  <span className="line-clamp-2 font-sans text-lg leading-tight">{item.title}</span>
                </Link>
                <button type="button" onClick={() => toggleSaved(item.slug)} aria-label={`Quitar ${item.title} de guardadas`}>
                  <PiBookmarkSimpleFill size={19} />
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {details.map(([label, read]) => items.some((item) => read(item) != null) && (
            <tr key={label}>
              {items.map((item) => (
                <td key={item.slug}>
                  <span>{label}</span>
                  {read(item) ?? "Sin dato"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </>
  );
}

export default function SavedDrawer({ properties, lightText }) {
  const items = useSavedItems(properties);
  const dialog = useRef(null);
  const count = items.length;
  const [compare, setCompare] = useState(false);
  const comparing = compare && count > 1;
  if (compare && count < 2) setCompare(false);
  const Bookmark = count ? PiBookmarkSimpleFill : PiBookmarkSimple;
  const close = () => dialog.current?.close();

  return (
    <>
      <button
        type="button"
        className={styles.trigger}
        data-light={lightText}
        aria-label={`Propiedades guardadas (${count})`}
        aria-haspopup="dialog"
        title="Propiedades guardadas"
        onClick={() => dialog.current.showModal()}
      >
        <Bookmark key={count} size={25} />
        {count > 0 && <span className={styles.badge} key={`count-${count}`}>{count}</span>}
      </button>
      <dialog
        ref={dialog}
        className={styles.drawer}
        data-comparing={comparing}
        onClose={() => setCompare(false)}
        aria-labelledby="saved-title"
        data-lenis-prevent=""
        onClick={(event) => {
          if (event.target === event.currentTarget && event.clientX < event.currentTarget.getBoundingClientRect().left) close();
        }}
      >
        <div className={styles.heading}>
          <div>
            <p className={styles.eyebrow}>CC Inmobiliaria</p>
            <h2 id="saved-title" aria-live="polite" className="font-sans text-3xl tracking-tight mt-2">
              {comparing ? `Comparando ${count} propiedades` : "Mis guardadas"}
            </h2>
          </div>
          <button type="button" onClick={close} aria-label="Cerrar guardadas"><PiXLight size={24} /></button>
        </div>
        <p className="sr-only" role="status">{count} propiedades guardadas</p>
        {count ? (
          <>
            <ul className={styles.list} hidden={comparing}>
              {items.map((item) => (
                <li key={item.slug}>
                  <Link href={`/${item.slug}`} onClick={close} className={styles.row}>
                    <Image src={item.image} alt="" width={128} height={80} />
                    <div>
                      <p className={styles.eyebrow}>{getOperationLabel(item)}</p>
                      <h3 className="font-sans text-xl leading-tight line-clamp-2">{item.title}</h3>
                      <p className="text-xs text-[#5A5852] line-clamp-2">{item.location}</p>
                      <p className="text-sm font-semibold tabular-nums">{item.priceLabel}</p>
                    </div>
                  </Link>
                  <button type="button" onClick={() => toggleSaved(item.slug)} aria-label={`Quitar ${item.title} de guardadas`} title="Quitar de guardadas">
                    <PiBookmarkSimpleFill size={21} />
                  </button>
                </li>
              ))}
            </ul>
            {comparing && <SavedComparison items={items} close={close} />}
            <div className={styles.actions}>
              {count > 1 && (
                <button type="button" onClick={() => setCompare(!comparing)}>
                  {comparing ? <><PiList size={18} /> Volver a mi lista</> : <><PiColumns size={18} /> Comparar propiedades ({count})</>}
                </button>
              )}
              <a href={savedInquiryUrl(items)} target="_blank" rel="noopener noreferrer">
                <PiWhatsappLogoLight size={19} /> {count > 1 ? "Consultar todas por WhatsApp" : "Consultar por WhatsApp"}
              </a>
            </div>
          </>
        ) : (
          <div className={styles.empty}>
            <PiBookmarkSimple size={38} color="var(--brand-accent)" />
            <h3 className="font-sans text-2xl">Todavía no guardaste propiedades</h3>
            <p className="text-sm leading-relaxed">Tocá la banderita de una propiedad para volver a verla o compararla con otras en este navegador.</p>
            <Link href="/catalogo" onClick={close}>Explorar propiedades <PiArrowUpRight /></Link>
          </div>
        )}
      </dialog>
    </>
  );
}
