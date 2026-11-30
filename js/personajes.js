// Amigos que salen en el comodín de la llamada.

/** Los activos; si no hay ninguno, el reparto provisional. */
export function amigosActivos(personajes) {
  const amigos = personajes?.amigos ?? [];
  const activos = amigos.filter((a) => a.activo === true);
  return activos.length > 0 ? activos : amigos.filter((a) => a.provisional === true);
}
