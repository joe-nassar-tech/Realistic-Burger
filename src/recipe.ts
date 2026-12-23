export const house = [
  "Sauce",
  "Lettuce",
  "Patty",
  "Cheese",
  "Bacon",
  "Tomato",
  "Onion",
  "Pickles",
] as const;
export type Food = (typeof house)[number];
export const cents = {
  Patty: 250,
  Cheese: 75,
  Bacon: 150,
  Lettuce: 40,
  Tomato: 55,
  Onion: 35,
  Pickles: 40,
  Sauce: 35,
};
export const menu = Object.keys(cents) as Food[];
export const layers = ["BottomBun", ...house, "TopBun"] as const;
export const rest = [
  0, 0.388, 0.461, 0.586, 0.903, 0.978, 1.071, 1.238, 1.359, 1.46,
];
export const price = (r: readonly Food[]) =>
  r.reduce((v, x) => v + cents[x], 200);
export const money = (v: number) => "$" + (v / 100).toFixed(2);
export function layout(r: readonly Food[]) {
  let h = rest[1];
  return [
    0,
    ...r.map((k) => {
      const i = layers.indexOf(k),
        y = h;
      h += rest[i + 1] - rest[i];
      return y;
    }),
    h,
  ];
}
export type Action =
  Food | "undo" | "reset" | "clear" | { from: number; to?: number };
export function change(r: Food[], a: Action, history: Food[][]) {
  if (a === "undo") return history.pop() ?? r;
  let n = r.slice();
  if (typeof a === "object") {
    if (!Number.isInteger(a.from) || !n[a.from]) return r;
    const [f] = n.splice(a.from, 1);
    if (a.to !== undefined) n.splice(a.to, 0, f);
  } else if (a === "clear") n = [];
  else if (a === "reset") n = [...house];
  else if (a === "Patty" && r.filter((x) => x === a).length >= 3) return r;
  else n.push(a);
  history.push(r);
  return n;
}
export type Line = { r: Food[]; qty: number };
export function save(cart: Line[], index: number, r: Food[]) {
  return index < 0
    ? [...cart, { r, qty: 1 }]
    : cart.map((l, i) => (i === index ? { ...l, r } : l));
}
