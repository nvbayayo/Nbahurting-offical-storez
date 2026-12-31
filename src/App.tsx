
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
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
  LayoutDashboard,
  ArrowLeft,
  PackageCheck,
  Info,
  Instagram,
  Users,
  RefreshCw,
  LockKeyhole,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import { games, type Game } from "./data";

type OrderStatus =
  | "Payment review"
  | "Approved"
  | "Rejected"
  | "Delivered";

type Order = {
  id: string;
  game: string;
  packageName: string;
  price: number;
  playerId: string;
  serverId: string;
  customer: string;
  utr: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt?: string | null;
};

type ApiResponse = {
  success?: boolean;
  message?: string;
  order?: {
    id: string;
    status: OrderStatus;
  };
  orders?: Order[];
};

const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;

const support = import.meta.env.VITE_SUPPORT_WHATSAPP as string | undefined;
const upi = import.meta.env.VITE_UPI_ID as string | undefined;
const qrUrl = import.meta.env.VITE_PAYMENT_QR_URL as string | undefined;
const groupUrl = import.meta.env.VITE_WHATSAPP_GROUP_URL as string | undefined;
const instagramUrl = import.meta.env.VITE_INSTAGRAM_URL as string | undefined;

async function apiRequest(
  url: string,
  body: Record<string, unknown>,
  token?: string
): Promise<ApiResponse> {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { "X-Admin-Token": token } : {}),
    },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => ({}))) as ApiResponse;

  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed (${response.status}).`);
  }

  return data;
}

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

  const [notice, setNotice] = useState("");
  const [checkout, setCheckout] = useState(false);
  const [busy, setBusy] = useState(false);

  const [orderId, setOrderId] = useState("");
  const [trackingPlayerId, setTrackingPlayerId] = useState("");
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackingBusy, setTrackingBusy] = useState(false);

  const [adminToken, setAdminToken] = useState("");
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [adminBusy, setAdminBusy] = useState(false);

  const filtered = useMemo(
    () =>
      games.filter((g) =>
        `${g.name} ${g.category}`.toLowerCase().includes(search.toLowerCase())
      ),
    [search]
  );

  const chosenPackage = selected?.packages.find((p) => p.id === packageId);

  function showMessage(message: string) {
    setNotice(message);
    window.scrollTo({ top: 0, behavior: "smooth" });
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
    setTrackedOrder(null);
  }

  function openAdmin() {
    setPage("admin");
    setSelected(null);
    setCheckout(false);
    setMobileMenu(false);
    setNotice("");
  }

  function startOrder() {
    if (!selected || !chosenPackage) {
      showMessage("Please select a package first.");
      return;
    }

    if (!playerId.trim() || !customer.trim()) {
      showMessage("Enter your Player ID and contact name to continue.");
      return;
    }

    setNotice("");
    setCheckout(true);
  }

  async function submitOrder() {
    if (!selected || !chosenPackage || !utr.trim()) {
      showMessage("Enter your UTR / transaction reference.");
      return;
    }

    setBusy(true);
    setNotice("");

    try {
      const result = await apiRequest("/api/order", {
        action: "create",
        game: selected.name,
        packageName: chosenPackage.label,
        price: chosenPackage.price,
        playerId: playerId.trim(),
        serverId: serverId.trim(),
        customer: customer.trim(),
        utr: utr.trim(),
      });

      const newOrderId = result.order?.id || "";

      setOrderId(newOrderId);
      setSelected(null);
      setPackageId("");
      setPlayerId("");
      setServerId("");
      setCustomer("");
      setUtr("");
      setCheckout(false);
      setPage("orders");

      showMessage(
        newOrderId
          ? `Order ${newOrderId} submitted. Save your order ID to check its status.`
          : result.message || "Your order has been submitted."
      );
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Could not submit your order."
      );
    } finally {
      setBusy(false);
    }
  }

  async function checkOrder() {
    if (!orderId.trim() || !trackingPlayerId.trim()) {
      showMessage("Enter your order ID and Player ID.");
      return;
    }

    setTrackingBusy(true);
    setTrackedOrder(null);
    setNotice("");

    try {
      const result = await apiRequest("/api/order/status", {
        order_id: orderId.trim(),
        player_id: trackingPlayerId.trim(),
      });

      if (!result.order) {
        throw new Error("No matching order was found.");
      }

      setTrackedOrder(result.order as Order);
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Could not check your order."
      );
    } finally {
      setTrackingBusy(false);
    }
  }

  async function adminLogin() {
    if (!adminToken.trim()) {
      showMessage("Enter your admin token.");
      return;
    }

    setAdminBusy(true);
    setNotice("");

    try {
      const result = await apiRequest(
        "/api/order",
        { action: "list" },
        adminToken.trim()
      );

      setAdminOrders(result.orders || []);
      setAdminAuthenticated(true);
      showMessage("Admin access verified.");
    } catch (error) {
      setAdminAuthenticated(false);
      showMessage(
        error instanceof Error ? error.message : "Admin authentication failed."
      );
    } finally {
      setAdminBusy(false);
    }
  }

  async function refreshAdminOrders() {
    if (!adminToken.trim()) return;

    setAdminBusy(true);

    try {
      const result = await apiRequest(
        "/api/order",
        { action: "list" },
        adminToken.trim()
      );

      setAdminOrders(result.orders || []);
      setNotice("Orders refreshed.");
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Could not load orders."
      );
    } finally {
      setAdminBusy(false);
    }
  }

  async function updateStatus(id: string, status: OrderStatus) {
    setAdminBusy(true);
    setNotice("");

    try {
      await apiRequest(
        "/api/order",
        {
          action: "update",
          orderId: id,
          status,
        },
        adminToken.trim()
      );

      setAdminOrders((previous) =>
        previous.map((order) =>
          order.id === id
            ? { ...order, status, updatedAt: new Date().toISOString() }
            : order
        )
      );

      showMessage(`Order ${id} updated to ${status}.`);
    } catch (error) {
      showMessage(
        error instanceof Error ? error.message : "Could not update order."
      );
    } finally {
      setAdminBusy(false);
    }
  }

  function logoutAdmin() {
    setAdminToken("");
    setAdminAuthenticated(false);
    setAdminOrders([]);
    showMessage("Admin session ended.");
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showMessage("Copied to clipboard.");
    } catch {
      showMessage("Could not copy. Please copy it manually.");
    }
  }

  return (
    <div className="min-h-screen bg-ink text-white">
      <div className="border-b border-white/5 bg-violet-500/10 px-4 py-2 text-center text-xs text-violet-200">
        <span className="font-semibold">WELCOME TO NBAHURTING OFFICIAL</span>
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
              <span className="display block text-sm font-bold tracking-wide">
                NBAHURTING
              </span>
              <span className="block text-[10px] font-bold tracking-[.28em] text-violet-300">
                OFFICIAL STORE
              </span>
            </span>
          </button>

          <nav className="hidden items-center gap-8 text-sm text-slate-300 md:flex">
            <button onClick={openHome} className="hover:text-white">
              Home
            </button>
            <a href="#games" className="hover:text-white">
              Games
            </a>
            <button onClick={openOrders} className="hover:text-white">
              My Orders
            </button>
            <a href="#help" className="hover:text-white">
              Help
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={openOrders}
              className="hidden items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-sm text-slate-200 hover:bg-white/5 sm:flex"
            >
              <ShoppingBag size={16} />
              Orders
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
            <button className="block py-2" onClick={openHome}>
              Home
            </button>
            <button className="block py-2" onClick={openOrders}>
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
            <button onClick={() => setNotice("")} aria-label="Dismiss">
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
                  experience. Choose a game, select a package and submit your
                  payment reference.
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

            <section className="grid grid-cols-1 gap-3 py-7 sm:grid-cols-3">
              <Feature
                icon={<ShieldCheck />}
                title="Payment review"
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
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search games..."
                    className="w-full rounded-xl border border-white/10 bg-panel py-3 pl-10 pr-4 text-sm outline-none placeholder:text-slate-500 focus:border-violet-400/60"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {filtered.map((g) => (
                  <button
                    key={g.id}
                    onClick={() => {
                      setSelected(g);
                      setPackageId("");
                      setCheckout(false);
                      setNotice("");
                    }}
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

            <section className="mt-10 rounded-2xl border border-white/10 bg-panel p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                    Need a hand?
                  </p>
                  <h2 className="display mt-2 text-2xl font-bold">
                    24/7 Customer Support
                  </h2>
                  <p className="mt-2 text-sm text-slate-400">
                    Contact support with your order ID for assistance.
                  </p>
                </div>
                <SupportLink />
              </div>
            </section>

            <CommunityLinks />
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
                      {selected.packages.map((p) => (
                        <button
                          key={p.id}
                          onClick={() => setPackageId(p.id)}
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
                        onChange={setPlayerId}
                        placeholder="Enter your in-game ID"
                      />
                      <Field
                        label="Server ID (if applicable)"
                        value={serverId}
                        onChange={setServerId}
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

                    <button
                      disabled={!chosenPackage}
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
                      3. Payment details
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
                    </div>

                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl border border-white/10 bg-black/15 p-4">
                        <p className="text-sm font-semibold">Pay using UPI</p>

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

                        <p className="text-xs text-slate-400">UPI ID</p>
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
                          Check the recipient and amount before paying.
                        </p>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-black/15 p-4">
                        <p className="text-sm font-semibold">
                          Submit payment reference
                        </p>
                        <p className="mt-2 text-xs leading-5 text-slate-400">
                          After completing payment, enter the UTR / transaction
                          reference below. Your order will be reviewed by the
                          store team.
                        </p>

                        <label className="mt-5 block text-xs font-semibold text-slate-300">
                          UTR / Transaction reference
                        </label>
                        <input
                          value={utr}
                          onChange={(e) => setUtr(e.target.value)}
                          placeholder="Enter transaction reference"
                          className="mt-2 w-full rounded-xl border border-white/10 bg-ink px-3 py-3 text-sm outline-none focus:border-violet-400/60"
                        />

                        <button
                          disabled={busy}
                          onClick={() => void submitOrder()}
                          className="mt-4 w-full rounded-xl bg-violet-500 px-4 py-3 text-sm font-bold hover:bg-violet-400 disabled:opacity-50"
                        >
                          {busy ? "Submitting..." : "Submit order"}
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

              <aside className="h-fit rounded-2xl border border-white/10 bg-panel p-5">
                <h3 className="font-bold">Order summary</h3>

                <div className="mt-4 space-y-3 border-b border-white/10 pb-4 text-sm">
                  <div className="flex justify-between text-slate-400">
                    <span>Game</span>
                    <span className="text-white">{selected.name}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Package</span>
                    <span className="text-right text-white">
                      {chosenPackage?.label || "Not selected"}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Player ID</span>
                    <span className="text-white">{playerId || "—"}</span>
                  </div>
                </div>

                <div className="flex justify-between pt-4 font-bold">
                  <span>Total</span>
                  <span className="text-xl text-violet-200">
                    {money(chosenPackage?.price || 0)}
                  </span>
                </div>

                <p className="mt-4 text-xs leading-5 text-slate-500">
                  Confirm the final availability and price with the store
                  before payment.
                </p>
              </aside>
            </div>
          </>
        )}

        {page === "orders" && (
          <section className="mx-auto max-w-4xl">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
                Order centre
              </p>
              <h1 className="display mt-2 text-3xl font-bold">My Orders</h1>
              <p className="mt-2 text-sm text-slate-400">
                Enter your order ID and Player ID to check the latest status.
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-panel p-5 sm:p-7">
              <h2 className="font-bold">Track your order</h2>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <Field
                  label="Order ID"
                  value={orderId}
                  onChange={setOrderId}
                  placeholder="Example: NBA-XXXXXXXXXXXX"
                />
                <Field
                  label="Player ID"
                  value={trackingPlayerId}
                  onChange={setTrackingPlayerId}
                  placeholder="Enter your in-game ID"
                />
              </div>

              <button
                disabled={trackingBusy}
                onClick={() => void checkOrder()}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 font-bold hover:bg-violet-400 disabled:opacity-50 sm:w-auto"
              >
                <Search size={17} />
                {trackingBusy ? "Checking..." : "Check order status"}
              </button>

              {trackedOrder && (
                <div className="mt-6 rounded-xl border border-violet-300/20 bg-violet-500/10 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-400">Order ID</p>
                      <p className="mt-1 font-bold">{trackedOrder.id}</p>
                    </div>
                    <Status status={trackedOrder.status} />
                  </div>

                  <div className="mt-4 grid gap-3 border-t border-white/10 pt-4 text-sm sm:grid-cols-2">
                    <InfoRow label="Game" value={trackedOrder.game} />
                    <InfoRow label="Package" value={trackedOrder.packageName} />
                    <InfoRow label="Player ID" value={trackedOrder.playerId} />
                    <InfoRow
                      label="Amount"
                      value={money(trackedOrder.price)}
                    />
                    <InfoRow
                      label="Created"
                      value={new Date(trackedOrder.createdAt).toLocaleString("en-IN")}
                    />
                  </div>

                  <button
                    onClick={() => void copy(trackedOrder.id)}
                    className="mt-4 inline-flex items-center gap-2 text-xs text-violet-200 hover:text-white"
                  >
                    <Copy size={14} />
                    Copy order ID
                  </button>
                </div>
              )}
            </div>

            <div className="mt-5 rounded-xl border border-white/10 bg-panel p-5">
              <h3 className="font-bold">Order status guide</h3>
              <div className="mt-3 space-y-3 text-sm text-slate-400">
                <p><strong className="text-amber-200">Payment review:</strong> Your payment reference is waiting for review.</p>
                <p><strong className="text-sky-300">Approved:</strong> The store has approved the payment.</p>
                <p><strong className="text-rose-300">Rejected:</strong> Contact support for help with the payment.</p>
                <p><strong className="text-emerald-300">Delivered:</strong> The order has been marked delivered.</p>
              </div>
            </div>
          </section>
        )}

        {page === "admin" && (
          <section className="mx-auto max-w-5xl">
            <div className="mb-6 flex items-center gap-3">
              <LayoutDashboard className="text-violet-300" />
              <div>
                <h1 className="display text-3xl font-bold">Admin Panel</h1>
                <p className="text-sm text-slate-400">
                  Secure access to shared customer orders.
                </p>
              </div>
            </div>

            {!adminAuthenticated ? (
              <div className="mx-auto max-w-md rounded-2xl border border-white/10 bg-panel p-6 sm:p-8">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-violet-500/15 text-violet-300">
                  <LockKeyhole size={26} />
                </span>

                <h2 className="mt-5 text-xl font-bold">Admin authentication</h2>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Enter the admin token configured privately in your Netlify
                  environment variables.
                </p>

                <label className="mt-5 block">
                  <span className="text-xs font-semibold text-slate-300">
                    Admin token
                  </span>
                  <input
                    type="password"
                    autoComplete="current-password"
                    value={adminToken}
                    onChange={(e) => setAdminToken(e.target.value)}
                    placeholder="Enter admin token"
                    className="mt-2 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-3 text-sm outline-none focus:border-violet-400/60"
                  />
                </label>

                <button
                  disabled={adminBusy}
                  onClick={() => void adminLogin()}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 font-bold hover:bg-violet-400 disabled:opacity-50"
                >
                  <LockKeyhole size={16} />
                  {adminBusy ? "Checking..." : "Login"}
                </button>
              </div>
            ) : (
              <>
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/20 bg-emerald-400/10 p-4">
                  <div className="flex items-center gap-2 text-sm text-emerald-200">
                    <CheckCircle2 size={18} />
                    Admin access verified
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      disabled={adminBusy}
                      onClick={() => void refreshAdminOrders()}
                      className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5 disabled:opacity-50"
                    >
                      <RefreshCw size={14} />
                      Refresh
                    </button>
                    <button
                      onClick={logoutAdmin}
                      className="rounded-lg border border-white/10 px-3 py-2 text-xs hover:bg-white/5"
                    >
                      Logout
                    </button>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <Stat label="Total orders" value={String(adminOrders.length)} />
                  <Stat
                    label="Awaiting review"
                    value={String(
                      adminOrders.filter((o) => o.status === "Payment review").length
                    )}
                  />
                  <Stat
                    label="Delivered"
                    value={String(
                      adminOrders.filter((o) => o.status === "Delivered").length
                    )}
                  />
                </div>

                <div className="mt-6 space-y-3">
                  {adminOrders.length === 0 && (
                    <p className="rounded-xl border border-white/10 bg-panel p-6 text-center text-sm text-slate-400">
                      No customer orders found.
                    </p>
                  )}

                  {adminOrders.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-xl border border-white/10 bg-panel p-4 sm:p-5"
                    >
                      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-start">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold">{o.id}</p>
                            <Status status={o.status} />
                          </div>

                          <p className="mt-2 text-sm text-slate-300">
                            {o.game} · {o.packageName}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Customer: {o.customer}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            Player ID: {o.playerId}
                            {o.serverId && ` · Server ID: ${o.serverId}`}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-400">
                            UTR: {o.utr}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {new Date(o.createdAt).toLocaleString("en-IN")}
                          </p>
                        </div>

                        <div className="shrink-0 md:text-right">
                          <p className="text-xl font-bold text-violet-200">
                            {money(o.price)}
                          </p>
                          <button
                            onClick={() => void copy(o.id)}
                            className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white"
                          >
                            <Copy size={13} />
                            Copy ID
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                        <button
                          disabled={adminBusy || o.status === "Approved"}
                          onClick={() => void updateStatus(o.id, "Approved")}
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-400/30 px-3 py-2 text-xs text-sky-300 hover:bg-sky-400/10 disabled:opacity-40"
                        >
                          <CheckCircle2 size={14} />
                          Approve
                        </button>

                        <button
                          disabled={adminBusy || o.status === "Rejected"}
                          onClick={() => void updateStatus(o.id, "Rejected")}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-400/30 px-3 py-2 text-xs text-rose-300 hover:bg-rose-400/10 disabled:opacity-40"
                        >
                          <XCircle size={14} />
                          Reject
                        </button>

                        <button
                          disabled={adminBusy || o.status !== "Approved"}
                          onClick={() => void updateStatus(o.id, "Delivered")}
                          className="inline-flex items-center gap-1 rounded-lg bg-violet-500 px-3 py-2 text-xs font-semibold hover:bg-violet-400 disabled:opacity-40"
                        >
                          <PackageCheck size={14} />
                          Mark delivered
                        </button>

                        <button
                          disabled={adminBusy || o.status === "Payment review"}
                          onClick={() => void updateStatus(o.id, "Payment review")}
                          className="rounded-lg border border-white/10 px-3 py-2 text-xs text-slate-300 hover:bg-white/5 disabled:opacity-40"
                        >
                          Reset to review
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        )}
      </main>

      <footer id="help" className="mt-12 border-t border-white/5 bg-[#0c0c14]">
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
              Your gaming top-up destination. Browse packages, submit an order
              and track its status.
            </p>
          </div>

          <div>
            <h3 className="font-bold">Quick links</h3>
            <div className="mt-3 space-y-2 text-sm text-slate-400">
              <button className="block hover:text-white" onClick={openHome}>
                Home
              </button>
              <button className="block hover:text-white" onClick={openOrders}>
                My Orders
              </button>
              <button className="block hover:text-white" onClick={openAdmin}>
                Admin Panel
              </button>
            </div>
          </div>

          <div>
            <h3 className="font-bold">Support</h3>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              For help with an order, contact the store team and provide your
              order ID.
            </p>
            <div className="mt-3">
              <SupportLink />
            </div>
          </div>
        </div>

        <div className="border-t border-white/5 px-4 py-4 text-center text-xs text-slate-600">
          © {new Date().getFullYear()} NBAHURTING OFFICIAL. All rights reserved.
        </div>
      </footer>
    </div>
  );
}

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
        <p className="mt-1 text-xs leading-5 text-slate-400">{text}</p>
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
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <label className="block">
      <span className="text-xs font-semibold text-slate-300">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="mt-2 w-full rounded-xl border border-white/10 bg-black/15 px-3 py-3 text-sm outline-none placeholder:text-slate-600 focus:border-violet-400/60"
      />
    </label>
  );
}

function Status({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    "Payment review": "bg-amber-400/10 text-amber-200",
    Approved: "bg-sky-400/10 text-sky-300",
    Rejected: "bg-rose-400/10 text-rose-300",
    Delivered: "bg-emerald-400/10 text-emerald-300",
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${styles[status]}`}>
      {status}
    </span>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-panel p-5">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="display mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 break-words font-medium text-slate-200">{value}</p>
    </div>
  );
}

function SupportLink() {
  const number = support?.replace(/\D/g, "");

  return number ? (
    <a
      href={`https://wa.me/${number}`}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-2 rounded-xl border border-violet-300/30 px-4 py-2.5 text-sm font-semibold text-violet-200 hover:bg-violet-500/10"
    >
      <Headphones size={16} />
      WhatsApp support
    </a>
  ) : (
    <span className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-4 py-2.5 text-xs text-slate-400">
      <Info size={15} />
      Add support number in .env
    </span>
  );
}

function CommunityLinks() {
  return (
    <section className="mt-5 rounded-2xl border border-violet-300/15 bg-gradient-to-r from-violet-500/10 to-fuchsia-500/10 p-6 sm:p-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[.2em] text-violet-300">
          Join our community
        </p>
        <h2 className="display mt-2 text-2xl font-bold">
          Stay connected
        </h2>
        <p className="mt-2 text-sm text-slate-400">
          Follow NBAHURTING OFFICIAL for store updates and announcements.
        </p>

        <div className="mt-5 flex flex-wrap justify-center gap-3">
          {groupUrl && (
            <a
              href={groupUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-500"
            >
              <Users size={17} />
              WhatsApp Group
            </a>
          )}

          {instagramUrl && (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 px-5 py-3 text-sm font-bold text-white transition hover:opacity-90"
            >
              <Instagram size={17} />
              Instagram
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
