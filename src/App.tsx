
import { useMemo, useState } from "react";
import {
  Search, ShoppingBag, Menu, X, ShieldCheck, Zap, Headphones,
  ChevronRight, Gamepad2, Copy, Check, LayoutDashboard,
  ArrowLeft, PackageCheck, Info
} from "lucide-react";
import { games, type Game } from "./data";

type Order = {
  id: string;
  game: string;
  packageName: string;
  price: number;
  playerId: string;
  serverId: string;
  customer: string;
  utr: string;
  status: "Payment review" | "Approved" | "Delivered";
  createdAt: string;
};

type VerificationResponse = {
  success?: boolean;
  verified?: boolean;
  ign?: string;
  customer_name?: string;
  data?: { ign?: string };
  message?: string;
};

const ORDER_KEY = "nbahurting_demo_orders";

const readOrders = (): Order[] => {
  try {
    return JSON.parse(
      localStorage.getItem(ORDER_KEY) || "[]"
    ) as Order[];
  } catch {
    return [];
  }
};

const money = (n: number) =>
  `₹${n.toLocaleString("en-IN")}`;

const support = import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined;
const upi = import.meta.env.VITE_UPI_ID as string | undefined;
const qrUrl = import.meta.env.VITE_PAYMENT_QR_URL as string | undefined;

export default function App() {
  const [selected, setSelected] = useState<Game | null>(null);
  const [packageId, setPackageId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<"home" | "orders" | "admin">("home");
  const [mobileMenu, setMobileMenu] = useState(false);

  const [playerId, setPlayerId] = useState("");
  const [serverId, setServerId] = useState("");
  const [customer, setCustomer] = useState("");
  const [utr, setUtr] = useState("");

  const [orders, setOrders] = useState<Order[]>(readOrders);
  const [notice, setNotice] = useState("");
  const [checkout, setCheckout] = useState(false);

  const [ignVerified, setIgnVerified] = useState(false);
  const [ignName, setIgnName] = useState("");
  const [verifyingIgn, setVerifyingIgn] = useState(false);

  const filtered = useMemo(
    () =>
      games.filter(g =>
        `${g.name} ${g.category}`
          .toLowerCase()
          .includes(search.toLowerCase())
      ),
    [search]
  );

  const chosenPackage = selected?.packages.find(
    p => p.id === packageId
  );

  const saveOrders = (next: Order[]) => {
    setOrders(next);
    localStorage.setItem(ORDER_KEY, JSON.stringify(next));
  };

  function resetVerification() {
    setIgnVerified(false);
    setIgnName("");
    setNotice("");
  }

  function chooseGame(game: Game) {
    setSelected(game);
    setPackageId("");
    setPlayerId("");
    setServerId("");
    setCustomer("");
    setUtr("");
    setCheckout(false);
    resetVerification();
  }

  function choosePackage(id: string) {
    setPackageId(id);
    resetVerification();
  }

  async function verifyIgn() {
    if (!selected || !chosenPackage || !playerId.trim()) {
      setNotice("Select a package and enter your Player ID.");
      return;
    }

    const productId = chosenPackage.supplierProductId;
    const gameSlug = selected.supplierGameSlug;

    if (!productId && !gameSlug) {
      setNotice(
        "Supplier game details are not configured. Please contact support."
      );
      return;
    }

    setVerifyingIgn(true);
    resetVerification();

    try {
      const response = await fetch("/api/verify-ign", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          ...(productId
            ? { product_id: productId }
            : { game_slug: gameSlug }),
          customer_id: playerId.trim(),
          ...(serverId.trim()
            ? { zone_id: serverId.trim() }
            : {})
        })
      });

      const result =
        await response.json() as VerificationResponse;

      if (!response.ok) {
        throw new Error(
          result.message || "Player verification failed."
        );
      }

      if (result.verified !== true) {
        throw new Error(
          result.message ||
          "Supplier did not confirm this player. Please check your details."
        );
      }

      const name =
        result.ign ||
        result.customer_name ||
        result.data?.ign;

      if (!name) {
        throw new Error(
          "Supplier did not return a confirmed player name."
        );
      }

      setIgnName(name);
      setIgnVerified(true);
      setNotice("Player successfully verified.");

    } catch (error) {
      setIgnVerified(false);
      setIgnName("");

      setNotice(
        error instanceof Error
          ? error.message
          : "Unable to verify player. Please try again."
      );
    } finally {
      setVerifyingIgn(false);
    }
  }

  function startOrder() {
    if (!selected || !chosenPackage) return;

    if (!playerId.trim() || !customer.trim()) {
      setNotice(
        "Enter your Player ID and contact name to continue."
      );
      return;
    }

    if (!ignVerified) {
      setNotice("Please verify your player ID before continuing.");
      return;
    }

    setNotice("");
    setCheckout(true);
  }

  function submitOrder() {
    if (!selected || !chosenPackage || !utr.trim()) {
      setNotice("Enter your UTR / transaction reference.");
      return;
    }

    const order: Order = {
      id: `NBA${Date.now().toString().slice(-8)}`,
      game: selected.name,
      packageName: chosenPackage.label,
      price: chosenPackage.price,
      playerId: playerId.trim(),
      serverId: serverId.trim(),
      customer: customer.trim(),
      utr: utr.trim(),
      status: "Payment review",
      createdAt: new Date().toLocaleString("en-IN")
    };

    saveOrders([order, ...orders]);

    setNotice(
      `Order ${order.id} submitted for manual review. Save your order ID.`
    );

    setCheckout(false);
    setSelected(null);
    setPackageId("");
    setPlayerId("");
    setServerId("");
    setCustomer("");
    setUtr("");
    resetVerification();
    setPage("orders");
  }

  function updateStatus(
    id: string,
    status: Order["status"]
  ) {
    saveOrders(
      orders.map(o =>
        o.id === id ? { ...o, status } : o
      )
    );
  }

  function copy(text: string) {
    void navigator.clipboard?.writeText(text);
    setNotice("Copied to clipboard.");
  }

  return (
    <div className="min-h-screen bg-ink text-white">

      <div className="border-b border-white/5 bg-violet-500/10 px-4 py-2 text-center text-xs text-violet-200">
        <span className="font-semibold">
          WELCOME TO NBAHURTING OFFICIAL
        </span>
        <span className="hidden sm:inline">
          {" "}— Your gaming top-up destination.
        </span>
      </div>

      <header className="sticky top-0 z-40 border-b border-white/5 bg-[#10101a]/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">

          <button
            onClick={() => {
              setPage("home");
              setSelected(null);
              setCheckout(false);
            }}
            className="flex items-center gap-3 text-left"
          >
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 shadow-glow">
              <Gamepad2 size={22} />
            </span>
            <span>
              <span className="block display text-sm font-bold tracking-wide">
                NBAHURTING
              </span>
              <span className="block text-[10px] font-bold tracking-[.28em] text-violet-300">
                OFFICIAL STORE
              </span>
            </span>
          </button>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <button onClick={() => setPage("home")}>Home</button>
            <a href="#games">Games</a>
            <button onClick={() => setPage("orders")}>My Orders</button>
            <a href="#help">Help</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage("orders")}
              className="hidden items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 sm:flex"
            >
              <ShoppingBag size={16} /> Orders
            </button>

            <button
              onClick={() => setMobileMenu(!mobileMenu)}
              className="rounded-lg p-2 hover:bg-white/10 md:hidden"
              aria-label="Toggle menu"
            >
              {mobileMenu ? <X /> : <Menu />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="border-t border-white/10 px-5 py-4 md:hidden">
            <button
              className="block py-2"
              onClick={() => {
                setPage("home");
                setMobileMenu(false);
              }}
            >
              Home
            </button>
            <button
              className="block py-2"
              onClick={() => {
                setPage("orders");
                setMobileMenu(false);
              }}
            >
              My Orders
            </button>
            <a className="block py-2" href="#help">Help</a>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-10">

        {notice && (
          <div className="mb-5 flex items-start justify-between gap-3 rounded-xl border border-violet-400/20 bg-violet-500/10 px-4 py-3 text-sm text-violet-100">
            <span>{notice}</span>
            <button
              onClick={() => setNotice("")}
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {page === "home" && !selected && (
          <>
            <section className="hero-grid relative overflow-hidden rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#282044] via-[#19172b] to-[#12121e] px-6 py-10 sm:px-12 sm:py-14">
              <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
              <div className="relative max-w-2xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-300/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
                  <Zap size={14} /> FAST • SIMPLE • SECURE
                </div>
                <h1 className="display text-4xl font-bold leading-[1.08] sm:text-6xl">
                  LEVEL UP YOUR<br />
                  <span className="bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
                    GAME.
                  </span>
                </h1>
                <p className="mt-5 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
                  Top up your favourite games with a simple checkout experience.
                  Choose a game, select a package and submit your payment reference.
                </p>
                <a
                  href="#games"
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold shadow-glow transition hover:bg-violet-400"
                >
                  Explore games <ChevronRight size={17} />
                </a>
              </div>
              <div className="absolute bottom-5 right-7 hidden select-none text-[150px] opacity-[.12] lg:block">
                🎮
              </div>
            </section>

            <section className="grid grid-cols-1 gap-3 py-7 sm:grid-cols-3">
              <Feature
                icon={<ShieldCheck />}
                title="Manual payment review"
                text="Payment references are checked before order approval."
              />
              <Feature
                icon={<Zap />}
                title="Simple checkout"
                text="Choose your game and package in a few steps."
              />
              <Feature
                icon={<Headphones />}
                title="Customer support"
                text="Reach the store team for order assistance."
              />
            </section>

            <section id="games" className="scroll-mt-24 pt-3">
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.25em] text-violet-300">
                    Choose your title
                  </p>
                  <h2 className="display mt-2 text-3xl font-bold">
                    Popular Games
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Select a game to view available packages.
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={17} />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search games..."
                    className="w-full rounded-xl border border-white/10 bg-panel py-3 pl-10 pr-4 text-sm outline-none placeholder:text-slate-500 focus:border-violet-400/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filtered.map(g => (
                  <button
                    key={g.id}
                    onClick={() => chooseGame(g)}
                    className={`game-card overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${g.color} p-5 text-left`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-black/20 text-3xl">
                        {g.icon}
                      </span>
                      <span className="rounded-full bg-black/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        {g.category}
                      </span>
                    </div>
                    <h3 className="mt-7 text-lg font-bold">{g.name}</h3>
                    <p className="mt-1 text-xs text-slate-300">{g.description}</p>
                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-semibold">
                      <span>View packages</span>
                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10">
                        <ChevronRight size={16} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {filtered.length === 0 && (
                <p className="py-12 text-center text-sm text-slate-400">
                  No games match your search.
                </p>
              )}
            </section>

            <section className="mt-10 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                    Need a hand?
                  </p>
                  <h2 className="display mt-2 text-2xl font-bold">
                    We're here to help.
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Contact support with your order ID for assistance.
                  </p>
                </div>
                <SupportLink />
              </div>
            </section>
          </>
        )}

        {page === "home" && selected && (
          <>
            <button
              onClick={() => {
                setSelected(null);
                setCheckout(false);
              }}
              className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft size={16} /> Back to games
            </button>

            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
              <section className="rounded-2xl border border-white/10 bg-panel p-5 sm:p-7">

                <div className="flex items-center gap-4 border-b border-white/10 pb-5">
                  <span className={`grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br ${selected.color} text-4xl`}>
                    {selected.icon}
                  </span>
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-violet-300">
                      {selected.category}
                    </p>
                    <h1 className="display text-2xl font-bold">
                      {selected.name}
                    </h1>
                    <p className="text-sm text-slate-400">
                      {selected.description}
                    </p>
                  </div>
                </div>

                {!checkout ? (
                  <>
                    <h2 className="mt-6 text-lg font-bold">
                      1. Select a package
                    </h2>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {selected.packages.map(p => (
                        <button
                          key={p.id}
                          onClick={() => choosePackage(p.id)}
                          className={`rounded-xl border p-4 text-left transition ${
                            packageId === p.id
                              ? "border-violet-400 bg-violet-500/15"
                              : "border-white/10 bg-black/10 hover:border-white/25"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{p.label}</span>
                            <span className="font-bold text-violet-200">
                              {money(p.price)}
                            </span>
                          </div>
                          {p.note && (
                            <p className="mt-1 text-xs text-slate-400">
                              {p.note}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>

                    <h2 className="mt-8 text-lg font-bold">
                      2. Enter player details
                    </h2>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Player ID"
                        value={playerId}
                        onChange={v => {
                          setPlayerId(v);
                          resetVerification();
                        }}
                        placeholder="Enter your in-game ID"
                      />

                      <Field
                        label="Server ID (if applicable)"
                        value={serverId}
                        onChange={v => {
                          setServerId(v);
                          resetVerification();
                        }}
                        placeholder="Enter server ID"
                      />

                      <div className="sm:col-span-2">
                        <Field
                          label="Your name / contact name"
                          value={customer}
                          onChange={setCustomer}
                          placeholder="Name for order support"
                        />
                      </div>
                    <   onClick={() => setNotice("")}
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Home page */}
        {page === "home" && !selected && (
          <>
            <section className="hero-grid relative overflow-hidden rounded-3xl border border-violet-300/15 bg-gradient-to-br from-[#282044] via-[#19172b] to-[#12121e] px-6 py-10 sm:px-12 sm:py-14">
              <div className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />

              <div className="relative max-w-2xl">
                <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-violet-300/25 bg-violet-300/10 px-3 py-1.5 text-xs font-semibold text-violet-200">
                  <Zap size={14} />
                  FAST • SIMPLE • SECURE
                </div>

                <h1 className="display text-4xl font-bold leading-[1.08] sm:text-6xl">
                  LEVEL UP YOUR
                  <br />
                  <span className="bg-gradient-to-r from-violet-300 to-fuchsia-300 bg-clip-text text-transparent">
                    GAME.
                  </span>
                </h1>

                <p className="mt-5 max-w-lg text-sm leading-6 text-slate-300 sm:text-base">
                  Top up your favourite games with a simple checkout
                  experience. Choose a game, select a package and submit
                  your payment reference.
                </p>

                <a
                  href="#games"
                  className="mt-7 inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold shadow-glow transition hover:bg-violet-400"
                >
                  Explore games
                  <ChevronRight size={17} />
                </a>
              </div>

              <div className="absolute bottom-5 right-7 hidden select-none text-[150px] opacity-[.12] lg:block">
                🎮
              </div>

              <div className="absolute right-12 top-12 hidden h-24 w-24 rotate-12 rounded-3xl border border-violet-200/20 bg-white/5 lg:block" />
            </section>

            {/* Feature cards - manual payment review card removed */}
            <section className="grid grid-cols-1 gap-3 py-7 sm:grid-cols-3">
              <Feature
                icon={<ShieldCheck />}
                title="Player ID verification"
                text="Verify your in-game account before checkout."
              />

              <Feature
                icon={<Zap />}
                title="Simple checkout"
                text="Choose your game and package in a few steps."
              />

              <Feature
                icon={<Headphones />}
                title="Customer support"
                text="Reach the store team for order assistance."
              />
            </section>

            {/* Games */}
            <section id="games" className="scroll-mt-24 pt-3">
              <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.25em] text-violet-300">
                    Choose your title
                  </p>

                  <h2 className="display mt-2 text-3xl font-bold">
                    Popular Games
                  </h2>

                  <p className="mt-1 text-sm text-slate-400">
                    Select a game to view available packages.
                  </p>
                </div>

                <div className="relative w-full sm:max-w-xs">
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    size={17}
                  />

                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search games..."
                    className="w-full rounded-xl border border-white/10 bg-panel py-3 pl-10 pr-4 text-sm outline-none placeholder:text-slate-500 focus:border-violet-400/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filtered.map((game) => (
                  <button
                    key={game.id}
                    onClick={() => {
                      setSelected(game);
                      setPackageId("");
                      setCheckout(false);
                      clearVerification();
                      setNotice("");
                    }}
                    className={`game-card overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${game.color} p-5 text-left`}
                  >
                    <div className="flex items-start justify-between">
                      <span className="grid h-14 w-14 place-items-center rounded-2xl border border-white/10 bg-black/20 text-3xl">
                        {game.icon}
                      </span>

                      <span className="rounded-full bg-black/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                        {game.category}
                      </span>
                    </div>

                    <h3 className="mt-7 text-lg font-bold">
                      {game.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-300">
                      {game.description}
                    </p>

                    <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-sm font-semibold">
                      <span>View packages</span>

                      <span className="grid h-8 w-8 place-items-center rounded-full bg-white/10">
                        <ChevronRight size={16} />
                      </span>
                    </div>
                  </button>
                ))}
              </div>

              {filtered.length === 0 && (
                <p className="py-12 text-center text-sm text-slate-400">
                  No games match your search.
                </p>
              )}
            </section>

            {/* Support banner */}
            <section className="mt-10 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                    Need a hand?
                  </p>

                  <h2 className="display mt-2 text-2xl font-bold">
                    We're here to help.
                  </h2>

                  <p className="mt-2 text-sm text-slate-400">
                    Contact support with your order ID for assistance.
                  </p>
                </div>

                <SupportLink />
              </div>
            </section>
          </>
        )}

        {/* Selected game and checkout */}
        {page === "home" && selected && (
          <>
            <button
              onClick={() => {
                setSelected(null);
                setCheckout(false);
                clearVerification();
              }}
              className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
            >
              <ArrowLeft size={16} />
              Back to games
            </button>

            <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
              <section className="rounded-2xl border border-white/10 bg-panel p-5 sm:p-7">
                <div className="flex items-center gap-4 border-b border-white/10 pb-5">
                  <span
                    className={`grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br ${selected.color} text-4xl`}
                  >
                    {selected.icon}
                  </span>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-violet-300">
                      {selected.category}
                    </p>

                    <h1 className="display text-2xl font-bold">
                      {selected.name}
                    </h1>

                    <p className="text-sm text-slate-400">
                      {selected.description}
                    </p>
                  </div>
                </div>

                {!checkout ? (
                  <>
                    <h2 className="mt-6 text-lg font-bold">
                      1. Select a package
                    </h2>

                    <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {selected.packages.map((item) => (
                        <button
                          key={item.id}
                          onClick={() => setPackageId(item.id)}
                          className={`rounded-xl border p-4 text-left transition ${
                            packageId === item.id
                              ? "border-violet-400 bg-violet-500/15"
                              : "border-white/10 bg-black/10 hover:border-white/25"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold">
                              {item.label}
                            </span>

                            <span className="font-bold text-violet-200">
                              {money(item.price)}
                            </span>
                          </div>

                          {item.note && (
                            <p className="mt-1 text-xs text-slate-400">
                              {item.note}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>

                    <h2 className="mt-8 text-lg font-bold">
                      2. Enter player details
                    </h2>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <Field
                        label="Player ID"
                        value={playerId}
                        onChange={(value) => {
                          setPlayerId(value);
                          clearVerification();
                        }}
                        placeholder="Enter your in-game ID"
                      />

                      <Field
                        label="Server ID (if applicable)"
                        value={serverId}
                        onChange={(value) => {
                          setServerId(value);
                          clearVerification();
                        }}
                        placeholder="Enter server ID"
                      />

                      <div className="sm:col-span-2">
                        <Field
                          label="Your name / contact name"
                          value={customer}
                          onChange={setCustomer}
                          placeholder="Name for order support"
                        />
                      </div>
                    </div>

                    {/* Player verification */}
                    <div className="mt-5 rounded-xl border border-white/10 bg-black/15 p-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="font-semibold">
                            3. Verify your game account
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Check your Player ID before continuing.
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => void verifyPlayer()}
                          disabled={
                            verifying ||
                            !playerId.trim() ||
                            !serverId.trim() && selected.id === "mlbb"
                          }
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {verifying ? (
                            <>
                              <LoaderCircle className="animate-spin" size={17} />
                              Verifying...
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={17} />
                              Verify Player ID
                            </>
                          )}
                        </button>
                      </div>

                      {isVerified && (
                        <div className="mt-4 flex items-center gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-3">
                          <CheckCircle2
                            className="shrink-0 text-emerald-300"
                            size={22}
                          />
                          <div>
                            <p className="text-xs font-semibold text-emerald-300">
                              Player verified successfully
                            </p>
                            <p className="mt-1 text-base font-bold text-white">
                              IGN: {verifiedIgn}
                            </p>
                          </div>
                        </div>
                      )}

                      {!isVerified && (
                        <p className="mt-3 text-xs text-slate-500">
                          {verifiedIgn
                            ? "Your player details changed. Verify again."
                            : "Your verified in-game name will appear here."}
                        </p>
                      )}
                    </div>

                    <button
                      disabled={!chosenPackage || !isVerified || !customer.trim()}
                      onClick={startOrder}
                      className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3.5 font-bold transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Continue to payment
                      <ChevronRight size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <h2 className="mt-6 text-lg font-bold">
                      4. Payment details
                    </h2>

                    <div className="mt-4 rounded-xl border border-violet-300/20 bg-violet-500/10 p-4">
                      <div className="flex justify-between text-sm">
                        <span className="text-slate-300">
                          {chosenPackage?.label}
                        </span>

                        <strong className="text-lg">
                          {money(chosenPackage?.price || 0)}
                        </strong>
                      </div>

                      <p className="mt-2 text-xs text-slate-400">
                        Player ID: {playerId}
                        {serverId && ` • Server: ${serverId}`}
                      </p>

                      <p className="mt-2 text-xs font-semibold text-emerald-300">
                        Verified IGN: {verifiedIgn}
                      </p>
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      {/* UPI payment */}
                      <div className="rounded-xl border border-white/10 bg-black/15 p-4">
                        <p className="text-sm font-semibold">
                          Pay using UPI
                        </p>

                        {qrUrl ? (
                          <img
                            src={qrUrl}
                            alt="Store UPI QR code"
                            className="mx-auto my-4 max-h-48 rounded-lg bg-white p-2"
                          />
                        ) : (
                          <div className="my-4 grid h-36 place-items-center rounded-lg border border-dashed border-white/15 text-center text-xs text-slate-500">
                            UPI QR not configured yet
                            <br />
                            Add VITE_PAYMENT_QR_URL
                          </div>
                        )}

                        <p className="text-xs text-slate-400">
                          UPI ID
                        </p>

                        <div className="mt-1 flex items-center justify-between gap-2">
                          <span className="break-all text-sm font-semibold">
                            {upi || "Not configured"}
                          </span>

                          {upi && (
                            <button
                              onClick={() => void copy(upi)}
                              className="rounded-lg bg-white/10 p-2"
                              aria-label="Copy UPI ID"
                            >
                              <Copy size={15} />
                            </button>
                          )}
                        </div>

                        <p className="mt-2 text-xs text-slate-500">
                          Pay only to the verified store UPI ID shown here.
                        </p>
                      </div>

                      {/* Payment reference */}
                      <div className="rounded-xl border border-white/10 bg-black/15 p-4">
                        <p className="text-sm font-semibold">
                          Submit payment reference
                        </p>

                        <p className="mt-2 text-xs leading-5 text-slate-400">
                          After completing payment, enter the UTR /
                          transaction reference below. Your order will
                          remain pending until the payment is verified.
                        </p>

                        <label className="mt-5 block text-xs font-semibold text-slate-300">
                          UTR / Transaction reference
                        </label>

                        <input
                          value={utr}
                          onChange={(event) => setUtr(event.target.value)}
                          placeholder="Enter transaction reference"
                          className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-3 py-3 text-sm outline-none focus:border-violet-400/60"
                        />

                        <button
                          onClick={submitOrder}
                          disabled={!isVerified || !utr.trim()}
                          className="mt-4 w-full rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Submit order
                        </button>
                      </div>
                    </div>

                    <button
                      onClick={() => setCheckout(false)}
                      className="mt-4 text-sm text-slate-400 hover:text-white"
                    >
                      ← Back to player details
                    </button>
                  </>
                )}
              </section>

              {/* Order summary */}
              <aside className="h-fit rounded-2xl border border-white/10 bg-panel p-5">
                <h3 className="font-bold">Order summary</h3>

                <div className="mt-4 space-y-3 border-b border-white/10 pb-4 text-sm">
                  <SummaryRow label="Game" value={selected.name} />

                  <SummaryRow
                    label="Package"
                    value={chosenPackage?.label || "Not selected"}
                  />

                  <SummaryRow
                    label="Player ID"
                    value={playerId || "—"}
                  />

                  <SummaryRow
                    label="IGN"
                    value={isVerified ? verifiedIgn : "Not verified"}
                  />
                </div>

                <div className="flex justify-between pt-4 font-bold">
                  <span>Total</span>

                  <span className="text-xl text-violet-200">
                    {money(chosenPackage?.price || 0)}
                  </span>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Prices shown are catalogue values. Check your selected
                  package and player details before payment.
                </p>
              </aside>
            </div>
          </>
        )}

        {/* Customer orders */}
        {page === "orders" && (
          <section className="mx-auto max-w-4xl">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                Order centre
              </p>

              <h1 className="display mt-2 text-3xl font-bold">
                My Orders
              </h1>

              <p className="mt-2 text-sm text-slate-400">
                Orders placed in this browser's demo session appear below.
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/15 bg-panel p-12 text-center">
                <PackageCheck
                  className="mx-auto text-slate-500"
                  size={36}
                />

                <h2 className="mt-4 font-bold">
                  No orders yet
                </h2>

                <p className="mt-2 text-sm text-slate-400">
                  Choose a game to place your first order.
                </p>

                <button
                  onClick={goHome}
                  className="mt-5 rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold"
                >
                  Browse games
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-white/10 bg-panel p-5"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold">
                            {order.id}
                          </span>

                          <Status status={order.status} />
                        </div>

                        <p className="mt-2 text-sm text-slate-300">
                          {order.game} · {order.packageName}
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          Player ID: {order.playerId}
                          {order.serverId && ` · Server: ${order.serverId}`}
                          {" · "}{order.createdAt}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <p className="text-xl font-bold text-violet-200">
                          {money(order.price)}
                        </p>

                        <button
                          onClick={() => void copy(order.id)}
                          className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                        >
                          <Copy size={13} />
                          Copy order ID
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Demo admin */}
        {page === "admin" && (
          <section className="mx-auto max-w-5xl">
            <div className="mb-6 flex items-center gap-3">
              <LayoutDashboard className="text-violet-300" />

              <div>
                <h1 className="display text-3xl font-bold">
                  Demo Admin Panel
                </h1>

                <p className="text-sm text-slate-400">
                  Local preview only — not protected by real authentication.
                </p>
              </div>
            </div>

            <div className="mb-5 rounded-xl border border-amber-400/20 bg-amber-400/10 p-4 text-sm text-amber-100">
              Do not use this demo panel to manage real customer payments.
              Connect a server-side database and secure admin authentication
              before launch.
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <Stat
                label="Total demo orders"
                value={String(orders.length)}
              />

              <Stat
                label="Awaiting review"
                value={String(
                  orders.filter(
                    (order) => order.status === "Payment review"
                  ).length
                )}
              />

              <Stat
                label="Approved / delivered"
                value={String(
                  orders.filter(
                    (order) => order.status !== "Payment review"
                  ).length
                )}
              />
            </div>

            <div className="mt-6 space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-xl border border-white/10 bg-panel p-4"
                >
                  <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div>
                      <p className="font-bold">
                        {order.id} · {order.game} / {order.packageName}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {order.customer} · Player {order.playerId} ·
                        {" "}UTR {order.utr} · {money(order.price)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() =>
                          updateStatus(order.id, "Approved")
                        }
                        className="rounded-lg border border-emerald-400/30 px-3 py-2 text-xs text-emerald-300 hover:bg-emerald-400/10"
                      >
                        Approve payment
                      </button>

                      <button
                        onClick={() =>
                          updateStatus(order.id, "Delivered")
                        }
                        className="rounded-lg bg-violet-500 px-3 py-2 text-xs font-semibold hover:bg-violet-400"
                      >
                        Mark delivered
                      </button>

                      <button
                        onClick={() =>
                          updateStatus(order.id, "Payment review")
                        }
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer
        id="help"
        className="mt-12 border-t border-white/5 bg-[#0c0c14]"
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-500">
                <Gamepad2 />
              </span>

              <span className="display font-bold">
                NBAHURTING OFFICIAL
              </span>
            </div>

            <p className="mt-4 max-w-sm text-sm leading-6 text-slate-400">
              Your gaming top-up destination. Browse packages, submit
              an order and track its status.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick links</h3>

            <div className="mt-3 space-y-2 text-sm text-slate-400">
              <button
                className="block hover:text-white"
                onClick={goHome}
              >
                Home
              </button>

              <button
                className="block hover:text-white"
                onClick={() => setPage("orders")}
              >
                My Orders
              </button>

              <button
                className="block hover:text-white"
                onClick={() => setPage("admin")}
              >
                Demo Admin
              </button>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Support</h3>

            <p className="mt-3 text-sm leading-6 text-slate-400">
              For help with an order, contact the store team and provide
              your order ID.
            </p>

            <div className="mt-3">
              <SupportLink />
            </div>
          </div>
        </div>

        <div className="border-t border-white/5 px-4 py-4 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} NBAHURTING OFFICIAL. All rights
          reserved. · Demo storefront
        </div>
      </footer>
    </div>
  );
}

/* Reusable components */

function Feature({
  icon,
  title,
  text,
}: {
  icon: ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="flex gap-3 rounded-2xl border border-white/8 bg-panel/70 p-4">
      <span className="text-violet-300">{icon}</span>

      <div>
        <h3 className="text-sm font-bold">{title}</h3>

        <p className="mt-1 text-xs leading-5 text-slate-400">
          {text}
        </p>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-300">
        {label}
      </span>

      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border border-white/10 bg-black/15 px-3 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-violet-400/60"
      />
    </label>
  );
}

function Status({ status }: { status: OrderStatus }) {
  const className =
    status === "Delivered"
      ? "bg-emerald-400/10 text-emerald-300"
      : status === "Approved"
        ? "bg-sky-400/10 text-sky-300"
        : "bg-amber-400/10 text-amber-200";

  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${className}`}>
      {status}
    </span>
  );
}

function Stat({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-panel p-5">
      <p className="text-xs text-slate-400">{label}</p>

      <p className="display mt-2 text-3xl font-bold">
        {value}
      </p>
    </div>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex justify-between gap-3 text-slate-400">
      <span>{label}</span>
      <span className="text-right text-white">{value}</span>
    </div>
  );
}

function SupportLink() {
  if (!support) {
    return (
      <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-slate-400">
        <Info size={15} />
        Add support number in .env
      </span>
    );
  }

  return (
    <a
      href={`https://wa.me/${support.replace(/\D/g, "")}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-xl border border-violet-300/30 px-4 py-2.5 text-sm font-semibold text-violet-200 hover:bg-violet-500/10"
    >
      <Headphones size={16} />
      WhatsApp support
    </a>
  );
}
