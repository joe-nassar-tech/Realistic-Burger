import { house, layout, type Food } from "./recipe";
const quality = new URLSearchParams(globalThis.location?.search).get("quality");
export const mobile = quality
  ? quality === "mobile"
  : globalThis.innerWidth <= 760 || navigator.hardwareConcurrency <= 4;
export const reduced = globalThis.matchMedia?.(
  "(prefers-reduced-motion: reduce)",
).matches;
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const triple: Food[] = [...house, "Patty", "Patty"];
export type Shot = {
  r: Food[];
  kind: "idle" | "add" | "edit" | "fail" | "wrap";
  t: number;
  park: boolean;
  first: boolean;
  old?: Food[];
  yaw: number;
};
export const opening = (): Shot => ({
  r: [...house],
  kind: "idle",
  t: 0,
  park: false,
  first: false,
  yaw: 0,
});
export function sample(s: Shot) {
  const t = s.t;
  const r = s.first && s.kind === "edit" && t < 0.34 ? s.old! : s.r;
  const y = layout(r),
    last = y.length - 1;
  const step = t - (s.first ? 0.34 : 0);
  const wrap = s.kind === "wrap" ? t : -1;
  const fail = s.kind === "fail" ? t : -2;
  const lean = smooth(fail / 1.01) * (1 - smooth((fail - 1.13) / 0.55));
  const pop = s.first ? Math.sin(Math.PI * clamp(t / 0.58)) : 0;
  const parked = s.park ? (s.first ? smooth(t / 0.34) : 1) : 0;
  const old = s.old ? layout(s.old) : y;
  const crown = y[last],
    base = mix(old.at(-1)!, crown, smooth(step / 0.28));
  const top = base + parked * 0.86 * (1 - clamp(wrap / 0.54) ** 2);
  const height = top + 0.78;
  const fall = (i: number) =>
    s.kind === "add" && i === last - 1 ? 0.45 + (s.first ? 0.34 : 0) : -10;
  const impact = (dt: number) =>
    dt < 0 ? 0 : Math.sin(dt * 17) * Math.exp(-dt * 8);
  let ripple = impact(wrap - 0.54) * 0.13;
  const parts = (["BottomBun", ...r, "TopBun"] as const).map((name, i) => {
    const end = i === last;
    const dt = t - fall(i),
      drop = 1 - clamp(1 + dt / 0.39) ** 2;
    const visible = !(s.kind === "add" && i === last - 1) || dt >= -0.39;
    const lift = end
      ? 0
      : s.kind === "add" && i === last - 1
        ? 0.73 * drop
        : Math.min(i * 0.049, 0.52) * pop;
    let pos = end ? top : y[i] + lift;
    if (s.kind === "edit" && !end)
      pos = mix(old[i] ?? old.at(-1)!, y[i], smooth(step / 0.32)) + lift;
    const sway = Math.sin(clamp(-dt / 0.4) * Math.PI);
    if (!end && i) ripple += impact(dt) * (name === "Patty" ? 0.115 : 0.035);
    return {
      name,
      pos,
      visible,
      spin: name === "Onion" ? sway * 1.3 : 0,
      tilt: (name === "Lettuce" ? 0.32 * Math.sin(dt * 24) : 0.12) * sway,
      squash:
        (s.kind === "add" && i === last - 1 ? smooth((dt + 0.39) / 0.09) : 1) *
        (1 -
          (name === "Cheese"
            ? 0.68 * sway + 0.19 * impact(dt)
            : 0.08 * impact(dt))),
      pour: name === "Sauce" && dt >= -0.39 ? drop : 0,
    };
  });
  const ghost = lean > 0;
  if (ghost)
    parts.push({
      name: "Patty",
      pos: crown + 0.64 - 0.49 * lean,
      visible: true,
      spin: 0,
      tilt: -lean * 0.4,
      squash: smooth(lean * 7),
      pour: 0,
    });
  return {
    parts,
    lean,
    ripple,
    height: height + pop * 0.12,
    wrap,
    seal: smooth((wrap - 2) / 0.23),
  };
}
