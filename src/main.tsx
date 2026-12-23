import DeveloperSidebar from "./DeveloperSidebar";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDown,
  ArrowUp,
  ArrowRight,
  Check,
  ChevronDown,
  Layers,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Undo2,
  Volume2,
  VolumeX,
  X,
  Trash2,
  Rotate3D,
} from "lucide-react";
import gsap from "gsap";
import Stage, { type Driver } from "./Stage";
import { reduced, opening, sample, triple, type Shot } from "./motion";
import {
  house,
  menu,
  change,
  save,
  money,
  price,
  cents,
  type Food,
  type Action,
  type Line,
} from "./recipe";
import "@fontsource/lilita-one/latin.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/dm-sans/latin-800.css";
import "./style.css";

class Boundary extends Component<{ children: ReactNode; fail: () => void }> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  componentDidCatch() {
    this.props.fail();
  }
  render() {
    return this.state.error ? null : this.props.children;
  }
}
function Logo() {
  return (
    <strong className="logo">
      <svg
        viewBox="0 0 64 60"
        width="58"
        fill="none"
        stroke="currentColor"
        strokeWidth="4"
        strokeLinecap="round"
      >
        <path d="M6 29C3 0 58 -6 58 29Z M6 47Q6 55 16 55H48Q58 55 58 47Z" />
        <path
          d="M7 35Q13 31 19 35T31 35T43 35T56 35Q63 39 56 42H7Q1 40 7 35Z"
          fill="currentColor"
        />
        <path d="M21 17v2m21-2v2m-15 1q5 6 10 0" strokeWidth="3" />
      </svg>
      STACK
    </strong>
  );
}
function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      aria-label={title}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="row">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function loadCart(): Line[] {
  try {
    return JSON.parse(localStorage.stackCart || "[]");
  } catch {
    return [];
  }
}
let audio: AudioContext | undefined;
const sounds = new Set<OscillatorNode>();
function stop() {
  sounds.forEach((o) => o.stop());
  sounds.clear();
}
function tone(freq = 240, seconds = 0.16, end = freq * 0.47) {
  if (!audio) return;
  const o = audio.createOscillator(),
    g = audio.createGain(),
    now = audio.currentTime;
  o.frequency.value = freq;
  o.frequency.exponentialRampToValueAtTime(end, now + seconds);
  g.gain.value = 0.16;
  g.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  o.connect(g).connect(audio.destination);
  o.start();
  o.stop(now + seconds);
  sounds.add(o);
  o.onended = () => {
    sounds.delete(o);
    o.disconnect();
    g.disconnect();
  };
}
function App() {
  const [d] = useState<Driver>(() => ({ shot: opening(), draw: () => {} }));
  const [ready, setReady] = useState(false),
    [broken, setBroken] = useState(
      () => !document.createElement("canvas").getContext("webgl2"),
    );
  const [state] = useState(() => ({
    history: [] as Food[][],
    queue: [] as (Action | "wrap")[],
    line: -1,
    mute: false,
    tl: null as gsap.core.Timeline | null,
  }));
  const [r, setR] = useState(d.shot.r),
    [cart, setCart] = useState(loadCart),
    [modal, setModal] = useState(""),
    [mute, setMute] = useState(false),
    [busy, setBusy] = useState(false);
  const seal = useRef<HTMLDivElement>(null),
    note = useRef<HTMLDivElement>(null);
  const total = cart.reduce((s, l) => s + price(l.r) * l.qty, 0);
  const title = (a: Food[]) =>
    a.join() == house.join()
      ? "House Stack"
      : a.join() == triple.join()
        ? "Triple Stack"
        : "Custom Stack";
  useEffect(() => {
    try {
      localStorage.stackCart = JSON.stringify(cart);
    } catch {}
  }, [cart]);
  function unlock() {
    if (!state.mute && window.AudioContext) {
      audio ??= new AudioContext();
      void audio.resume();
    }
  }
  function toggle() {
    setMute((state.mute = !state.mute));
    if (state.mute) stop();
    else unlock();
  }
  function draw() {
    d.draw();
    const { kind } = d.shot;
    if (kind === "wrap") {
      const k = sample(d.shot).seal;
      seal.current!.style.setProperty(
        "--fade",
        String(Math.min(1, Math.max(0, (3 - k) / 1.7))),
      );
      seal.current!.style.transform = "scale(" + k + ") rotate(-10deg)";
    }
    note.current!.hidden = kind !== "fail";
  }
  function run(shot: Shot, duration: number, done: () => void, cues: number[]) {
    d.shot = shot;
    const tl = (state.tl = gsap.timeline({
      onComplete: () => {
        state.tl = null;
        done();
      },
    }));
    tl.to(shot, { t: duration, duration, ease: "none", onUpdate: draw }, 0);
    cues.forEach((v, i) =>
      tl.call(
        () => {
          if (state.mute) return;
          const food = shot.r.at(-1);
          if (v === 1.13) tone(105, 0.38, 620);
          else if (food === "Patty" || v === 2) tone(125, 0.36, 34);
          else tone(310 + i * 29, 0.19);
        },
        [],
        v,
      ),
    );
    if (reduced || broken) tl.duration(0.08);
    draw();
  }
  useEffect(() => {
    gsap.ticker.lagSmoothing(0);
    function key(e: KeyboardEvent) {
      if (
        (e.target as HTMLElement).closest(
          "input,textarea,select,[contenteditable]",
        ) ||
        e.ctrlKey ||
        e.altKey ||
        e.metaKey ||
        e.repeat
      )
        return;
      const k = e.key.toLowerCase();
      if (k === "m") toggle();
      if (k === "f")
        void (
          document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen()
        ).catch(() => {});
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [ready, broken]);
  function pump() {
    if (state.tl) return;
    const a = state.queue.shift();
    if (!a) return;
    const prev = d.shot,
      old = prev.r;
    const wrap = a === "wrap";
    const next = wrap ? old : change(old, a, state.history);
    const failed = a === "Patty" && old === next;
    const first = !prev.park && !wrap;
    const add = typeof a === "string" && menu.includes(a as Food);
    const kind = wrap ? "wrap" : failed ? "fail" : add ? "add" : "edit";
    const delay = first ? 0.34 : 0;
    setR(next);
    run(
      {
        kind,
        r: next,
        t: 0,
        old,
        first,
        park: wrap ? prev.park : true,
        yaw: prev.yaw,
      },
      wrap ? 2.44 : failed ? 1.8 : delay + (add ? 0.68 : 0.38),
      () => {
        d.shot = {
          ...opening(),
          r: next,
          park: !wrap,
          yaw: wrap ? 0 : d.shot.yaw,
        };
        if (wrap) {
          const index = state.line;
          setCart((c) => save(c, index, next));
          state.line = -1;
          setBusy(false);
          setModal("Your bag");
          seal.current!.style.transform = "scale(0)";
        }
        draw();
        pump();
      },
      wrap
        ? [0.54, 1, 1.4, 1.76, 2]
        : failed
          ? [0.88, 1.13]
          : [delay + (add ? 0.45 : 0.19)],
    );
  }
  function enqueue(a: Action | "wrap") {
    if (busy) return;
    unlock();
    if (a === "wrap") setBusy(true);
    state.queue.push(a);
    pump();
  }
  function reopen(i: number) {
    state.tl?.kill();
    stop();
    state.tl = null;
    state.queue = [];
    state.history = [];
    state.line = i;
    d.shot = { ...opening(), r: cart[i].r, park: true };
    setR(d.shot.r);
    draw();
    setModal("");
  }
  function quantity(i: number, qty: number) {
    if (qty === 0 && state.line >= i)
      state.line = state.line === i ? -1 : state.line - 1;
    setCart(
      cart.map((l, j) => (i === j ? { ...l, qty } : l)).filter((l) => l.qty),
    );
  }
  const failed = () => setBroken(true);
  const scene = (
    <div className="scene">
      {!broken && (
        <Boundary fail={failed}>
          <Stage driver={d} ready={() => setReady(true)} fail={failed} />
        </Boundary>
      )}
      {!ready && !broken && (
        <img
          className="poster"
          src="/images/05-stack.png"
          alt="Loading burger"
        />
      )}
      {broken && (
        <div className="flat">
          {["BottomBun", ...r, "TopBun"].reverse().map((n, i) => (
            <img key={i} src={"/food/" + n + ".webp"} alt={n} />
          ))}
        </div>
      )}
      <div ref={note} className="note" role="status" hidden>
        Three’s the limit.
      </div>
      <div ref={seal} className="seal" aria-hidden="true">
        <span>STACK</span>
        <small>{r.filter((n) => n === "Patty").length} × PATTY</small>
      </div>
    </div>
  );
  return (
    <main className="shop">
      <DeveloperSidebar />
      <header>
        <Logo />
        <div className="checkers" />
        <button
          className="sound"
          aria-label={mute ? "Unmute" : "Mute"}
          onClick={toggle}
        >
          {mute ? <VolumeX /> : <Volume2 />}
        </button>
        <button
          className="bag"
          disabled={busy}
          onClick={() => setModal("Your bag")}
        >
          <ShoppingBag size={20} />
          Bag <span>{cart.reduce((v, l) => v + l.qty, 0)}</span>
        </button>
      </header>
      <div className="workspace">
        <article>
          <h1>
            Drop
            <br /> it.
            <svg
              viewBox="0 0 120 90"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M6 10C24 72 79 53 60 29C40 6 19 87 112 62M90 50L113 62L99 82" />
            </svg>
          </h1>
          <div className="details">
            <button
              className="recipe"
              disabled={busy}
              onClick={() => setModal("Recipes")}
            >
              {title(r)}
              <ChevronDown size={20} />
            </button>
            <strong aria-live="polite">{money(price(r))}</strong>
            <button
              className="scratch"
              disabled={busy}
              onClick={() => enqueue("clear")}
            >
              <RotateCcw size={16} /> Build from scratch
            </button>
          </div>
        </article>
        {scene}
        <div className="tools">
          <button
            disabled={busy || !state.history.length}
            onClick={() => enqueue("undo")}
          >
            <Undo2 size={19} />
            Undo
          </button>
          <button
            aria-label="Rotate burger"
            onClick={() => {
              d.shot.yaw += Math.PI / 4;
              d.draw();
            }}
          >
            <Rotate3D />
          </button>
          <button disabled={busy} onClick={() => setModal("Your layers")}>
            <Layers size={18} />
            Layers ({r.length})
          </button>
        </div>
        <aside>
          <h2>Ingredients</h2>
          <div className="menu">
            {menu.map((n) => (
              <button
                key={n}
                disabled={busy}
                aria-label={"Add " + n + " " + money(cents[n])}
                onClick={() => enqueue(n)}
              >
                <img src={"/food/" + n + ".webp"} alt="" />
                <Plus size={18} strokeWidth={3} />
                <span>{n}</span>
                <small>{money(cents[n])}</small>
              </button>
            ))}
          </div>
          <button
            disabled={busy}
            className="primary"
            onClick={() => enqueue("wrap")}
          >
            {state.line < 0 ? "Wrap it" : "Update bag"}
            <ArrowRight />
          </button>
        </aside>
      </div>
      {modal && (
        <Modal title={modal} close={() => setModal("")}>
          {modal === "Recipes" &&
            (["reset", "clear"] as const).map((a) => (
              <button
                className="choice"
                key={a}
                onClick={() => {
                  enqueue(a);
                  setModal("");
                }}
              >
                {a === "reset"
                  ? "House Stack · $8.80"
                  : "Build from scratch · $2.00"}
                <ArrowRight />
              </button>
            ))}
          {modal === "Your layers" && (
            <>
              <p>Top bun</p>
              {r
                .map((n, i) => (
                  <div
                    className="row layer"
                    key={i}
                    draggable
                    onDragStart={(e) =>
                      e.dataTransfer.setData("application/x-stack", String(i))
                    }
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      const source = e.dataTransfer.getData(
                        "application/x-stack",
                      );
                      if (source) enqueue({ from: Number(source), to: i });
                    }}
                  >
                    <span>{n}</span>
                    <button
                      aria-label={"Move " + n + " up"}
                      disabled={i === r.length - 1}
                      onClick={() => enqueue({ from: i, to: i + 1 })}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      aria-label={"Move " + n + " down"}
                      disabled={!i}
                      onClick={() => enqueue({ from: i, to: i - 1 })}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      aria-label={"Remove " + n}
                      onClick={() => enqueue({ from: i })}
                    >
                      <X />
                    </button>
                  </div>
                ))
                .reverse()}
              <p>Bottom bun</p>
              <button className="primary" onClick={() => setModal("")}>
                Done
              </button>
            </>
          )}
          {["Your bag", "Review"].includes(modal) && (
            <>
              {!cart.length && <p>Your bag is empty.</p>}
              {cart.map(({ r: a, qty }, i) => (
                <div className="item" key={i}>
                  <div className="row">
                    {qty} × {title(a)}
                    <b>{money(price(a) * qty)}</b>
                  </div>
                  <p>{a.join(", ") || "Buns only"}</p>
                  {modal === "Your bag" && (
                    <div className="row">
                      <button onClick={() => reopen(i)}>Edit</button>
                      <button
                        aria-label="Decrease quantity"
                        onClick={() => quantity(i, qty - 1)}
                      >
                        <Minus />
                      </button>
                      {qty}
                      <button
                        aria-label="Increase quantity"
                        onClick={() => quantity(i, qty + 1)}
                      >
                        <Plus />
                      </button>
                      <button
                        aria-label="Remove burger"
                        onClick={() => quantity(i, 0)}
                      >
                        <Trash2 />
                      </button>
                    </div>
                  )}
                </div>
              ))}
              {!!cart.length && (
                <>
                  <h3>Total {money(total)}</h3>
                  <p>Demo only. No payment or order will be sent.</p>
                  <button
                    className="primary"
                    onClick={() => {
                      if (modal === "Review") {
                        setCart([]);
                        state.line = -1;
                        setModal("Demo complete");
                      } else setModal("Review");
                    }}
                  >
                    {modal === "Review" ? "Finish demo" : "Review"}
                    <ArrowRight />
                  </button>
                </>
              )}
            </>
          )}
          {modal === "Demo complete" && (
            <>
              <Check />
              <p>No order sent. Nothing charged.</p>
            </>
          )}
        </Modal>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
