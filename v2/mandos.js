// LOS MANDOS DE UN FOTOGRAMA heredan de los del preset y solo apuntan lo que cambia. Con 1800 mandos por preset, copiarlos ({ ...P }) costaba la mitad del fotograma en los presets ligeros
// y dejaba unos 10 MB de basura por segundo, que son tirones (30-dic-2026). Regla: a un motor le llega P; si necesita otra versión, hija(P, { … }), nunca { ...P }.
// Ojo: Object.keys(P) y JSON.stringify(P) solo ven lo apuntado. P.x, «x in P» y for…in lo ven todo.
export const hija = (P, mas) => Object.assign(Object.create(P), mas);
// c: el preset (o el de una capa); serie: los mandos de serie. Un preset guardado hace tiempo no trae los que han nacido después: esos salen de los de serie
const faltan = new WeakMap();
export function mandosDe(c, serie) { let F = faltan.get(c); if (!F) faltan.set(c, F = Object.keys(serie).filter(k => !(k in c))); const P = Object.create(c); for (const k of F) if (!(k in c)) P[k] = serie[k]; return P; }
