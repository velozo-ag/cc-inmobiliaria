function normalize(value) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

export function createAdminSearch(query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return () => true;
  return (...fields) => {
    const text = normalize(fields.join(" "));
    return terms.every((term) => text.includes(term));
  };
}
