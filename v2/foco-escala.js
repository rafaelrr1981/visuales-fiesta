// La barra del foco: 6 marcas repartidas por igual (0,5 · 1 · 3 · 5 · 10 · ∞); entre marcas se interpola en dioptrías. La usan la app y el mando del otro teléfono
const FT = [0.5, 1, 3, 5, 10, Infinity];
export function focusDist(p) { const k = Math.min(4, Math.floor(p / 100)), f = p / 100 - k; if (p >= 500) return Infinity; const d0 = 1 / FT[k], d1 = FT[k + 1] === Infinity ? 0 : 1 / FT[k + 1], D = d0 + (d1 - d0) * f; return D <= 1e-4 ? Infinity : 1 / D; }
// dónde cae una distancia en la barra (al revés)
export function focusDe(d) { if (d <= FT[0]) return 0; for (let k = 0; k < 5; k++) if (d <= FT[k + 1]) { const a = 1 / FT[k], b = FT[k + 1] === Infinity ? 0 : 1 / FT[k + 1]; return (k + (1 / d - a) / (b - a)) * 100; } return 500; }
export function focusLabel(p) { const d = focusDist(p); return d === Infinity ? '∞' : d < 1 ? Math.round(d * 100) + ' cm' : d.toFixed(d < 5 ? 1 : 0).replace('.', ',') + ' m'; }
