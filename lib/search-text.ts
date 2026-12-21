// Lower case with accents removed, to match businesses.search_text: "Café" -> "cafe".
export function plainText(value: string) {
  return value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}
