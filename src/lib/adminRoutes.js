export const ADMIN_SECTIONS = {
  inmuebles: "Inmuebles",
  propietarios: "Propietarios",
  contactos: "Contactos",
  incrementos: "Incrementos",
};

export function adminDestination(section) {
  return typeof section === "string" && Object.hasOwn(ADMIN_SECTIONS, section)
    ? `/admin/${section}`
    : "/admin/inmuebles";
}
