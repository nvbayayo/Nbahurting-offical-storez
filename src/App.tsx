
import { useMemo, useState } from "react";
import {
  Search,
  ShoppingBag,
  Menu,
  X,
  ShieldCheck,
  Zap,
  Headphones,
  ChevronRight,
  Gamepad2,
  Copy,
  Check,
  LayoutDashboard,
  ArrowLeft,
  PackageCheck,
  Info,
  RefreshCw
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
  data?: {
    ign?: string;
    customer_name?: string;
    verified?: boolean;
  };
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

const support = import.meta.env.VITE_SUPPORT_WHATSAPP as
  | string
  | undefined;

const upi = import.meta.env.VITE_UPI_ID as
  | string
  | undefined;

const payee = import.meta.env.VITE_UPI_PAYEE as
  | string
  | undefined;

const qrUrl = import.meta.env.VITE_PAYMENT_QR_URL as
  | string
  | undefined;

function Feature({
  icon,
  title,
  text
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-panel p-5">
      <div className="mb-3 text-violet-300">{icon}</div>
      <h3 className="font-bold">{title}</h3>
      <p className="mt-1 text-sm leading-6 text-slate-400">
        {text}
      </p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = "text"
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  type?: string;
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-sm font-semibold text-slate-300">
        {label}
      </span>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-sm outline-none placeholder:text-slate-500 focus:border-violet-400/60"
      />
    </label>
  );
}

function SupportLink() {
  if (!support) {
    return (
      <span className="text-sm text-slate-400">
        Support contact is not configured.
      </span>
    );
  }

  const number = support.replace(/\D/g, "");

  return (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-bold hover:bg-violet-400"
    >
      <Headphones size={17} />
      Contact Support
    </a>
  );
}

export default function App() {
  const [selected, setSelected] = useState<Game | null>(null);
  const [packageId, setPackageId] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState<
    "home" | "orders" | "admin"
  >("home");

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

  const [adminOpen, setAdminOpen] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");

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
    localStorage.setItem(
      ORDER_KEY,
      JSON.stringify(next)
    );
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
      setNotice(
        "Select a package and enter your Player ID."
      );
      return;
    }

    const productId = chosenPackage.supplierProductId;
    const gameSlug = selected.supplierGameSlug?.trim();

    if (!productId && !gameSlug) {
      setNotice(
        `Supplier game details are not configured for ${selected.name}.`
      );
      return;
    }

    if (
      selected.id === "mlbb" &&
      !serverId.trim()
    ) {
      setNotice("Enter your MLBB Server ID.");
      return;
    }

    const requestBody = {
      ...(productId
        ? { product_id: productId }
        : {}),
      ...(!productId && gameSlug
        ? { game_slug: gameSlug }
        : {}),
      customer_id: playerId.trim(),
      ...(serverId.trim()
        ? { zone_id: serverId.trim() }
        : {})
    };

    setVerifyingIgn(true);
    resetVerification();

    try {
      const response = await fetch(
        "/api/verify-ign",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify(requestBody)
        }
      );

      const result =
        await response.json() as VerificationResponse;

      if (!response.ok) {
        throw new Error(
          result.message ||
          `Verification failed (${response.status}).`
        );
      }

      const verified =
        result.verified === true ||
        result.data?.verified === true;

      if (!verified) {
        throw new Error(
          result.message ||
          "Supplier did not confirm this player. Check your details."
        );
      }

      const name =
        result.ign ||
        result.customer_name ||
        result.data?.ign ||
        result.data?.customer_name;

      if (!name) {
        throw new Error(
          "Supplier did not return a confirmed player name."
        );
      }

      setIgnName(name);
      setIgnVerified(true);
      setNotice(`Player successfully verified: ${name}`);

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
    if (!selected || !chosenPackage) {
      setNotice("Select a game package first.");
      return;
    }

    if (!playerId.trim() || !customer.trim()) {
      setNotice(
        "Enter your Player ID and contact name to continue."
      );
      return;
    }

    if (!ignVerified) {
      setNotice(
        "Please verify your player ID before continuing."
      );
      return;
    }

    setNotice("");
    setCheckout(true);
  }

  function submitOrder() {
    if (!selected || !chosenPackage || !utr.trim()) {
      setNotice(
        "Enter your UTR / transaction reference."
      );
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
        o.id === id
          ? { ...o, status }
          : o
      )
    );
  }

  function copy(text: string) {
    if (!text) {
      setNotice("Nothing to copy.");
      return;
    }

    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text)
        .then(() => setNotice("Copied to clipboard."))
        .catch(() => setNotice("Unable to copy. Please copy manually."));
    } else {
      setNotice("Clipboard is not supported on this browser.");
    }
  }

  function openHome() {
    setPage("home");
    setSelected(null);
    setCheckout(false);
    setMobileMenu(false);
    setNotice("");
  }

  function openOrders() {
    setPage("orders");
    setSelected(null);
    setCheckout(false);
    setMobileMenu(false);
    setNotice("");
  }

  function loginAdmin() {
    setNotice(
      "This demo admin has no secure server-side authentication. Configure a protected admin backend before using it for real orders."
    );
    setAdminOpen(false);
    setAdminPassword("");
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
            onClick={openHome}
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
            <button onClick={openHome}>Home</button>
            <button
              onClick={() => {
                openHome();
                setTimeout(() => {
                  document.getElementById("games")?.scrollIntoView({
                    behavior: "smooth"
                  });
                }, 0);
              }}
            >
              Games
            </button>
            <button onClick={openOrders}>My Orders</button>
            <a href="#help">Help</a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={openOrders}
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
              onClick={openHome}
            >
              Home
            </button>
            <button
              className="block py-2"
              onClick={openOrders}
            >
              My Orders
            </button>
            <a
              className="block py-2"
              href="#help"
              onClick={() => setMobileMenu(false)}
            >
              Help
            </a>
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
                  <Search
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                    size={17}
                  />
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

                    <h3 className="mt-7 text-lg font-bold">
                      {g.name}
                    </h3>

                    <p className="mt-1 text-xs text-slate-300">
                      {g.description}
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

            <section
              id="help"
              className="mt-10 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8"
            >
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
                            <span className="font-semibold">
                              {p.label}
                            </span>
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
                    </div>

                    <div className="mt-6 rounded-xl border border-white/10 bg-black/20 p-4">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          size={19}
                          className="text-violet-300"
                        />
                        <h3 className="font-bold">
                          3. Verify your player ID
                        </h3>
                      </div>

                      <p className="mt-2 text-sm leading-6 text-slate-400">
                        Verify your player details with the supplier before continuing.
                      </p>

                      {ignVerified ? (
                        <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-400/20 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                          <Check size={18} />
                          Verified player: {ignName}
                        </div>
                      ) : (
                        <button
                          onClick={verifyIgn}
                          disabled={verifyingIgn}
                          className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-violet-400/30 bg-violet-500/15 px-4 py-3 text-sm font-bold text-violet-200 transition hover:bg-violet-500/25 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                          {verifyingIgn ? (
                            <>
                              <RefreshCw
                                size={16}
                                className="animate-spin"
                              />
                              Verifying...
                            </>
                          ) : (
                            <>
                              <ShieldCheck size={16} />
                              Verify Player ID
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    <button
                      onClick={startOrder}
                      disabled={!chosenPackage || !ignVerified}
                      className="mt-7 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-4 font-bold shadow-glow transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      Continue to checkout
                      <ChevronRight size={18} />
                    </button>
                  </>
                ) : (
                  <>
                    <h2 className="mt-6 text-xl font-bold">
                      Complete your order
                    </h2>

                    <div className="mt-5 rounded-xl border border-white/10 bg-black/20 p-4">
                      <div className="flex justify-between gap-3 text-sm">
                        <span className="text-slate-400">Game</span>
                        <span className="font-semibold">
                          {selected.name}
                        </span>
                      </div>

                      <div className="mt-3 flex justify-between gap-3 text-sm">
                        <span className="text-slate-400">Package</span>
                        <span className="font-semibold">
                          {chosenPackage?.label}
                        </span>
                      </div>

                      <div className="mt-3 flex justify-between gap-3 text-sm">
                        <span className="text-slate-400">Player ID</span>
                        <span className="font-semibold">
                          {playerId}
                        </span>
                      </div>

                      {serverId && (
                        <div className="mt-3 flex justify-between gap-3 text-sm">
                          <span className="text-slate-400">Server ID</span>
                          <span className="font-semibold">
                            {serverId}
                          </span>
                        </div>
                      )}

                      <div className="mt-4 flex justify-between border-t border-white/10 pt-4">
                        <span className="font-bold">Total</span>
                        <span className="text-xl font-bold text-violet-200">
                          {money(chosenPackage?.price || 0)}
                        </span>
                      </div>
                    </div>

                    <h3 className="mt-7 font-bold">
                      Payment details
                    </h3>

                    {qrUrl ? (
                      <div className="mt-4 flex justify-center rounded-xl bg-white p-4">
                        <img
                          src={qrUrl}
                          alt="UPI payment QR code"
                          className="max-h-64 max-w-full object-contain"
                        />
                      </div>
                    ) : (
                      <div className="mt-4 rounded-xl border border-dashed border-white/20 p-5 text-center text-sm text-slate-400">
                        Payment QR is not configured.
                      </div>
                    )}

                    {upi ? (
                      <div className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
                        <p className="text-xs text-slate-400">
                          UPI ID
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="break-all font-semibold">
                            {upi}
                          </span>
                          <button
                            onClick={() => copy(upi)}
                            className="rounded-lg bg-white/10 p-2"
                            aria-label="Copy UPI ID"
                          >
                            <Copy size={16} />
                          </button>
                        </div>

                        {payee && (
                          <p className="mt-2 text-xs text-slate-400">
                            Payee: {payee}
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-amber-300">
                        UPI ID is not configured.
                      </p>
                    )}

                    <div className="mt-6">
                      <Field
                        label="UTR / transaction reference"
                        value={utr}
                        onChange={setUtr}
                        placeholder="Enter payment UTR"
                      />
                    </div>

                    <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs leading-5 text-amber-200">
                      <Info size={17} className="mt-0.5 shrink-0" />
                      Payment is not automatically verified. Submit your reference for manual review.
                    </div>

                    <button
                      onClick={submitOrder}
                      className="mt-6 w-full rounded-xl bg-violet-500 px-5 py-4 font-bold hover:bg-violet-400"
                    >
                      Submit order for review
                    </button>

                    <button
                      onClick={() => setCheckout(false)}
                      className="mt-3 w-full rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 hover:bg-white/5"
                    >
                      Back
                    </button>
                  </>
                )}
              </section>

              <aside className="h-fit rounded-2xl border border-white/10 bg-panel p-5">
                <h2 className="font-bold">Order summary</h2>

                <div className="mt-4 flex items-center gap-3">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/5 text-2xl">
                    {selected.icon}
                  </span>
                  <div>
                    <p className="font-semibold">{selected.name}</p>
                    <p className="text-xs text-slate-400">
                      {chosenPackage?.label || "No package selected"}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-white/10 pt-4">
                  <div className="flex justify-between text-sm text-slate-400">
                    <span>Package price</span>
                    <span>
                      {money(chosenPackage?.price || 0)}
                    </span>
                  </div>

                  <div className="mt-4 flex justify-between font-bold">
                    <span>Total</span>
                    <span className="text-violet-200">
                      {money(chosenPackage?.price || 0)}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-start gap-2 text-xs leading-5 text-slate-400">
                  <ShieldCheck
                    size={16}
                    className="mt-0.5 shrink-0 text-violet-300"
                  />
                  Check your player ID and package before submitting.
                </div>
              </aside>
            </div>
          </>
        )}

        {page === "orders" && (
          <section>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                  Your purchases
                </p>
                <h1 className="display mt-2 text-3xl font-bold">
                  My Orders
                </h1>
                <p className="mt-1 text-sm text-slate-400">
                  Orders saved on this browser.
                </p>
              </div>

              <button
                onClick={openHome}
                className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold"
              >
                <Gamepad2 size={16} />
                Shop now
              </button>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-panel px-5 py-14 text-center">
                <PackageCheck
                  size={42}
                  className="mx-auto text-slate-500"
                />
                <h2 className="mt-4 text-lg font-bold">
                  No orders yet
                </h2>
                <p className="mt-2 text-sm text-slate-400">
                  Your submitted orders will appear here.
                </p>
              </div>
            ) : (
              <div className="grid gap-4">
                {orders.map(order => (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-white/10 bg-panel p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-400">
                          Order ID
                        </p>
                        <button
                          onClick={() => copy(order.id)}
                          className="mt-1 inline-flex items-center gap-2 font-bold text-violet-200"
                        >
                          {order.id}
                          <Copy size={14} />
                        </button>
                      </div>

                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                        order.status === "Delivered"
                          ? "bg-emerald-500/10 text-emerald-300"
                          : order.status === "Approved"
                            ? "bg-blue-500/10 text-blue-300"
                            : "bg-amber-500/10 text-amber-300"
                      }`}>
                        {order.status}
                      </span>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
                      <div>
                        <p className="text-xs text-slate-400">Game</p>
                        <p className="mt-1 font-semibold">
                          {order.game}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Package</p>
                        <p className="mt-1 font-semibold">
                          {order.packageName}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Amount</p>
                        <p className="mt-1 font-semibold text-violet-200">
                          {money(order.price)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Player ID</p>
                        <p className="mt-1 font-semibold">
                          {order.playerId}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">UTR</p>
                        <p className="mt-1 break-all font-semibold">
                          {order.utr}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs text-slate-400">Date</p>
                        <p className="mt-1 font-semibold">
                          {order.createdAt}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        {page === "admin" && (
          <section>
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                Store management
              </p>
              <h1 className="display mt-2 text-3xl font-bold">
                Demo Admin
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                This browser-only admin is for demonstration, not secure order management.
              </p>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-panel p-8 text-center text-slate-400">
                No demo orders available.
              </div>
            ) : (
              <div className="grid gap-4">
                {orders.map(order => (
                  <article
                    key={order.id}
                    className="rounded-2xl border border-white/10 bg-panel p-5"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h3 className="font-bold">{order.id}</h3>
                        <p className="mt-1 text-sm text-slate-400">
                          {order.customer} · {order.game} · {order.packageName}
                        </p>
                      </div>
                      <strong className="text-violet-200">
                        {money(order.price)}
                      </strong>
                    </div>

                    <p className="mt-3 break-all text-xs text-slate-400">
                      Player: {order.playerId} · UTR: {order.utr}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-2">
                      <button
                        onClick={() => updateStatus(order.id, "Payment review")}
                        className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5"
                      >
                        Review
                      </button>

                      <button
                        onClick={() => updateStatus(order.id, "Approved")}
                        className="rounded-lg bg-blue-500/15 px-3 py-2 text-xs text-blue-300 hover:bg-blue-500/25"
                      >
                        Approve
                      </button>

                      <button
                        onClick={() => updateStatus(order.id, "Delivered")}
                        className="rounded-lg bg-emerald-500/15 px-3 py-2 text-xs text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Delivered
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

      </main>

      <footer className="mt-12 border-t border-white/10 bg-[#10101a]">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 text-sm text-slate-400 sm:flex-row sm:items-center sm:px-6">
          <div>
            <p className="font-bold tracking-wide text-white">
              NBAHURTING OFFICIAL
            </p>
            <p className="mt-1 text-xs">
              Gaming top-up store.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <button
              onClick={openHome}
              className="hover:text-white"
            >
              Home
            </button>
            <button
              onClick={openOrders}
              className="hover:text-white"
            >
              My Orders
            </button>
            <button
              onClick={() => {
                setPage("admin");
                setSelected(null);
                setCheckout(false);
              }}
              className="inline-flex items-center gap-1 hover:text-white"
            >
              <LayoutDashboard size={14} />
              Demo Admin
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
