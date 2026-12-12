// Deterministik 2 ondalık hassasiyetli hasar/can aritmetiği.
// İç temsil yüzdelik tam sayıdır (centi): her işlem tam sayı üzerinde yapılır, sonuç 2 ondalıklı sayı olarak
// saklanır. Böylece 0.1 + 0.2 = 0.3 tam çıkar, kayıt dosyası mevcut tam sayı can değerleriyle uyumlu kalır.
export const SCALE = 100;
export const toC = (x) => Math.round((Number(x) || 0) * SCALE + (x >= 0 ? 1e-7 : -1e-7));
export const fromC = (c) => c / SCALE;
export const q = (x) => fromC(toC(x)); // 2 ondalığa yuvarla
// pozitif küçük bir hasar asla 0'a düşmez (en az 0.01)
export const qpos = (x) => (x > 0 ? Math.max(0.01, q(x)) : 0);
export const add = (a, b) => fromC(toC(a) + toC(b));
export const sub = (a, b) => fromC(toC(a) - toC(b));
export const mul = (a, k) => fromC(Math.round(toC(a) * k));
export const min = (a, b) => (toC(a) <= toC(b) ? q(a) : q(b));
// Ekran metni: tam sayı ise ondalıksız, değilse en fazla 2 ondalık (sonda sıfır yok): 1, 0.3, 0.1, 2.5, 12.25
export function fmt(x) {
  const c = toC(x);
  if (c % SCALE === 0) return String(c / SCALE);
  return (c / SCALE).toFixed(2).replace(/0$/, '');
}
