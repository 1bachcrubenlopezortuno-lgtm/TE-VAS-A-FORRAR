// Formatos de texto comunes.

/** 32000 → «32.000 €». (toLocaleString('es-ES') no agrupa los números de 4 cifras). */
export function euros(n) {
  return `${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €`;
}

/** 0 → «A», 1 → «B»… */
export function letra(i) {
  return 'ABCD'[i];
}
