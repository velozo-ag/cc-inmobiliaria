import Image from "next/image";
import Link from "next/link";
import {
  PiClockLight,
  PiMapPinLight,
  PiPhoneLight,
  PiStarFill,
  PiWhatsappLogoLight,
} from "react-icons/pi";
import { SITE_CONFIG, buildWhatsAppUrl } from "@/data/properties";

export default function Footer() {
  const whatsappUrl = buildWhatsAppUrl(
    `Hola ${SITE_CONFIG.brandName}, quisiera recibir información y disponibilidad de propiedades.`
  );
  const reviewsLabel =
    SITE_CONFIG.googleReviewsCount === "1" ? "1 reseña" : `${SITE_CONFIG.googleReviewsCount} reseñas`;

  return (
    <footer className="border-t border-white/15 bg-[#121312] text-white py-14 px-4">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 pb-10 border-b border-white/15">
        <div className="md:col-span-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-11 overflow-hidden shrink-0">
              <Image
                src={SITE_CONFIG.logoDarkUrl}
                alt={SITE_CONFIG.brandName}
                fill
                className="object-contain scale-[1.34]"
                sizes="56px"
              />
            </div>
            <span className="font-serif font-medium tracking-tight text-lg text-white">
              {SITE_CONFIG.brandName}
            </span>
          </div>
          <p className="text-sm text-white/70 max-w-sm leading-relaxed">
            {SITE_CONFIG.brandTagline}. Atención directa en {SITE_CONFIG.locationLabel}.
          </p>
          <div className="pt-1 inline-flex flex-wrap items-center gap-2 text-xs px-3 py-1.5 rounded-none bg-white/[0.06] border border-white/15 max-w-full tabular-nums">
            <PiStarFill className="w-3.5 h-3.5 text-[#DFC182] shrink-0" />
            <span className="text-white/90">
              {SITE_CONFIG.googleRating} en Google Maps ({reviewsLabel})
            </span>
          </div>
        </div>

        <div className="md:col-span-3 space-y-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/55">
            Propiedades y Estudio
          </p>
          <ul className="space-y-2.5">
            <li>
              <Link href="/catalogo" className="text-white/80 hover:text-white hover:underline transition-colors">
                Todas las propiedades
              </Link>
            </li>
            <li>
              <Link href="/mapa" className="text-white/80 hover:text-white hover:underline transition-colors">
                Mapa de propiedades
              </Link>
            </li>
            <li>
              <Link
                href="/tasacion"
                className="inline-flex items-center gap-2 text-white font-medium hover:underline transition-colors"
              >
                <span aria-hidden="true" className="w-1.5 h-1.5 bg-[var(--brand-accent)] shrink-0" />
                <span>Tasaciones MP 20</span>
              </Link>
            </li>
            <li>
              <Link href="/about" className="text-white/80 hover:text-white hover:underline transition-colors">
                Sobre CC Inmobiliaria
              </Link>
            </li>
            <li>
              <Link href="/#barrios" className="text-white/80 hover:text-white hover:underline transition-colors">
                Barrios de Corrientes
              </Link>
            </li>
          </ul>
        </div>

        <div className="md:col-span-4 space-y-3 text-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/55">
            Oficina y Contacto
          </p>
          <div className="space-y-2.5 text-white/75">
            <p className="flex items-center gap-2">
              <PiMapPinLight className="w-4 h-4 shrink-0 text-white/85" />
              <a href={`https://www.google.com/maps/search/?api=1&query=${SITE_CONFIG.officeCoords.lat},${SITE_CONFIG.officeCoords.lng}`}
                target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 decoration-white/40 hover:decoration-white">
                {SITE_CONFIG.addressDisplay}
              </a>
            </p>
            <div className="flex items-start gap-2 tabular-nums">
              <PiPhoneLight className="w-4 h-4 shrink-0 mt-0.5 text-white/85" />
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <a href={SITE_CONFIG.phones[0].href} className="text-white font-medium hover:underline">
                  {SITE_CONFIG.phones[0].display}
                </a>
                <span className="text-white/40">·</span>
                <a href={SITE_CONFIG.phones[1].href} className="text-white font-medium hover:underline">
                  {SITE_CONFIG.phones[1].display}
                </a>
              </div>
            </div>
            <p className="flex items-center gap-2 text-xs text-white/65">
              <PiClockLight className="w-4 h-4 shrink-0 text-white/75" />
              <span>{SITE_CONFIG.officeHours}</span>
            </p>
          </div>
          <div className="pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-none bg-[var(--brand-accent)] hover:bg-[var(--brand-accent-hover)] active:scale-[0.98] text-white text-xs font-medium transition-all duration-200"
            >
              <PiWhatsappLogoLight className="w-4 h-4" />
              <span>Abrir WhatsApp directo</span>
            </a>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-white/55">
        <span>
          {SITE_CONFIG.brandName}. Compra, venta, alquiler y tasaciones en Corrientes.
        </span>
        <span>{SITE_CONFIG.locationLabel}, Argentina</span>
      </div>
    </footer>
  );
}
