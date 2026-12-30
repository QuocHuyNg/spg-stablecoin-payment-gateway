"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  CreditCard,
  ExternalLink,
  Filter,
  Heart,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  Minus,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Truck,
  User,
  Wallet,
  X,
} from "lucide-react";
import { AsyncButton, StatusBadge } from "../components/ui/fintech-kit";
import { useCustomerWallet, WalletConnectPill } from "../components/wallet-connect-pill";
import { EmbeddedCheckoutView } from "../components/embedded-checkout";
import { getStoreBrand, StoreProduct } from "../lib/store-catalog";

interface CartItem {
  product: StoreProduct;
  variant: string;
  qty: number;
}

interface CustomerSession {
  accessToken: string;
  email: string;
  merchantCode: string;
}

interface ShopOrder {
  merchantOrderCode: string;
  productName: string;
  items?: Array<{ sku: string; name: string; variant: string; qty: number; price: number }>;
  shippingInfo?: { fullName: string; phone: string; address: string; note?: string };
  amountExpected: string;
  customerEmail: string;
  status: string;
  invoiceCode?: string;
  checkoutUrl?: string;
  orderId?: string;
  createdAt?: string;
}

export default function StorefrontPage() {
  const [shopCode, setShopCode] = useState("SHOP-A");
  const [orders, setOrders] = useState<ShopOrder[]>([]);
  const [activeView, setActiveView] = useState<"catalog" | "orders" | "checkout">("catalog");
  const [activeInvoiceCode, setActiveInvoiceCode] = useState("");

  // Customer Auth Session (UC-01 Precondition 1 & BR-16)
  const [session, setSession] = useState<CustomerSession | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("Customer@123");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [pendingAction, setPendingAction] = useState<"orders" | "checkout" | null>(null);

  // Customer Web3 Wallet Preview (Read-Only on Shop, signing happens at Embedded UI-01)
  const wallet = useCustomerWallet();

  // Catalog & Sidebar Filters
  const [category, setCategory] = useState("All");
  const [quickFilter, setQuickFilter] = useState<"all" | "sale" | "wishlist">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"popular" | "price-asc" | "price-desc">("popular");
  const [wishlist, setWishlist] = useState<Set<string>>(new Set());

  // Product Detail Modal
  const [selectedProduct, setSelectedProduct] = useState<StoreProduct | null>(null);
  const [selectedVariant, setSelectedVariant] = useState("");
  const [selectedQty, setSelectedQty] = useState(1);

  // Cart & Checkout Drawer
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [shipping, setShipping] = useState({
    fullName: "Alex Nguyen",
    phone: "+84 909 123 456",
    address: "",
    note: "",
  });

  // Orders filter
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState("ALL");
  const [copiedOrderCode, setCopiedOrderCode] = useState("");

  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const brand = useMemo(() => getStoreBrand(shopCode), [shopCode]);

  async function loadOrders(accessToken?: string) {
    const tok = accessToken ?? session?.accessToken;
    const res = await fetch("/api/orders", {
      headers: tok ? { Authorization: `Bearer ${tok}` } : {},
    });
    const data = await res.json();
    if (data.shopCode) setShopCode(data.shopCode);
    setOrders(data.orders || []);
  }

  useEffect(() => {
    loadOrders(session?.accessToken);
    const timer = setInterval(() => loadOrders(session?.accessToken), 4000);
    return () => clearInterval(timer);
  }, [session?.accessToken]);

  useEffect(() => {
    setShipping((prev) => (prev.address ? prev : { ...prev, address: brand.defaultAddress }));
    setLoginEmail((prev) => prev || brand.defaultCustomer);
    try {
      const saved = localStorage.getItem(`spg_customer_${brand.code}`);
      if (saved) setSession(JSON.parse(saved));
    } catch {}
  }, [brand.code, brand.defaultAddress, brand.defaultCustomer]);

  function showToast(type: "ok" | "err", text: string) {
    setToast({ type, text });
    setTimeout(() => setToast(null), 5000);
  }

  async function handleCustomerLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Sign in failed");
        return;
      }
      const nextSession: CustomerSession = {
        accessToken: data.accessToken,
        email: data.user.email,
        merchantCode: data.user.merchantCode || brand.code,
      };
      setSession(nextSession);
      localStorage.setItem(`spg_customer_${brand.code}`, JSON.stringify(nextSession));
      setLoginModalOpen(false);
      showToast("ok", `Welcome back, ${nextSession.email}! Customer account verified.`);

      if (pendingAction === "orders") {
        setActiveView("orders");
      } else if (pendingAction === "checkout") {
        setCartOpen(true);
      }
      setPendingAction(null);
    } finally {
      setLoggingIn(false);
    }
  }

  function handleCustomerLogout() {
    setSession(null);
    localStorage.removeItem(`spg_customer_${brand.code}`);
    setActiveView("catalog");
    showToast("ok", "Signed out of customer account.");
  }

  function addToCart(product: StoreProduct, variant?: string, qty = 1) {
    const v = variant || product.variants[0];
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id && i.variant === v);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + qty };
        return next;
      }
      return [...prev, { product, variant: v, qty }];
    });
    showToast("ok", `Added "${product.name}" (${v}) to cart.`);
  }

  function updateCartQty(productId: string, variant: string, delta: number) {
    setCart((prev) =>
      prev
        .map((i) => (i.product.id === productId && i.variant === variant ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }

  const cartCount = cart.reduce((s, i) => s + i.qty, 0);
  const cartTotal = Number(cart.reduce((s, i) => s + i.product.price * i.qty, 0).toFixed(6));

  async function submitCartCheckout() {
    if (cart.length === 0) return;
    if (!session) {
      setPendingAction("checkout");
      setLoginModalOpen(true);
      return;
    }
    setLoading(true);
    try {
      const summaryName =
        cart.length === 1
          ? `${cart[0].product.name} (${cart[0].variant}) x${cart[0].qty}`
          : `${cart[0].product.name} and ${cart.length - 1} more item(s)`;

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          productName: summaryName,
          items: cart.map((c) => ({
            sku: c.product.sku,
            name: c.product.name,
            variant: c.variant,
            qty: c.qty,
            price: c.product.price,
          })),
          shippingInfo: shipping,
          amountExpected: String(cartTotal),
          customerEmail: session.email,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast("err", data.error || "Unable to create payment invoice.");
        return;
      }
      setCart([]);
      setCartOpen(false);
      await loadOrders();
      showToast("ok", `Order ${data.merchantOrderCode} created (Invoice ${data.invoiceCode}).`);
      setActiveInvoiceCode(data.invoiceCode);
      setActiveView("checkout");
    } finally {
      setLoading(false);
    }
  }

  async function reopenCheckout(order: ShopOrder) {
    if (!session) {
      setPendingAction("orders");
      setLoginModalOpen(true);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.accessToken}`,
        },
        body: JSON.stringify({
          merchantOrderCode: order.merchantOrderCode,
          productName: order.productName,
          amountExpected: order.amountExpected,
          customerEmail: session.email,
        }),
      });
      const data = await res.json();
      if (res.ok && data.invoiceCode) {
        showToast("ok", `Opened active invoice ${data.invoiceCode} inline on Shop.`);
        setActiveInvoiceCode(data.invoiceCode);
        setActiveView("checkout");
      } else {
        showToast("err", data.error || "Unable to reopen invoice.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function retryExpiredOrder(order: ShopOrder) {
    if (!session || !order.orderId) return;
    setLoading(true);
    try {
      const tokRes = await fetch("/api/return-token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.orderId,
          merchantOrderCode: order.merchantOrderCode,
          accessToken: session.accessToken,
        }),
      });
      const tokData = await tokRes.json();
      if (!tokRes.ok || !tokData.returnToken) {
        showToast("err", tokData.error || "Unable to verify session.");
        return;
      }
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const res = await fetch(`${apiUrl}/api/v1/orders/${order.orderId}/retry-invoice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ returnToken: tokData.returnToken }),
      });
      const data = await res.json();
      if (res.ok && data.invoice?.invoiceCode) {
        showToast("ok", `Created new invoice ${data.invoice.invoiceCode}.`);
        await loadOrders();
        setActiveInvoiceCode(data.invoice.invoiceCode);
        setActiveView("checkout");
      } else {
        showToast("err", data.message || "Unable to create new payment attempt.");
      }
    } finally {
      setLoading(false);
    }
  }

  async function openVerifiedPortal(order: ShopOrder) {
    if (!session) {
      setPendingAction("orders");
      setLoginModalOpen(true);
      return;
    }
    if (!order.invoiceCode) return;
    setActiveInvoiceCode(order.invoiceCode);
    setActiveView("checkout");
  }

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: brand.products.length };
    for (const p of brand.products) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [brand.products]);

  const filteredProducts = useMemo(() => {
    const list = brand.products.filter((p) => {
      const matchCat = category === "All" || p.category === category;
      const matchQuick =
        quickFilter === "all" ||
        (quickFilter === "sale" && Boolean(p.originalPrice)) ||
        (quickFilter === "wishlist" && wishlist.has(p.id));
      const matchQ =
        !searchQuery ||
        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCat && matchQuick && matchQ;
    });
    if (sortBy === "price-asc") return [...list].sort((a, b) => a.price - b.price);
    if (sortBy === "price-desc") return [...list].sort((a, b) => b.price - a.price);
    return [...list].sort((a, b) => b.reviews - a.reviews);
  }, [brand.products, category, quickFilter, wishlist, searchQuery, sortBy]);

  const myOrders = useMemo(() => {
    if (!session) return [];
    return orders.filter((o) => o.customerEmail.toLowerCase() === session.email.toLowerCase());
  }, [orders, session]);

  const filteredOrders = myOrders.filter((o) => {
    const matchSt = orderStatusFilter === "ALL" || o.status === orderStatusFilter;
    const matchQ =
      !orderSearch ||
      o.merchantOrderCode.toLowerCase().includes(orderSearch.toLowerCase()) ||
      o.productName.toLowerCase().includes(orderSearch.toLowerCase());
    return matchSt && matchQ;
  });

  const isFashion = brand.code === "SHOP-B";
  const walletHasEnoughToken =
    wallet.tokenBalance !== null && !wallet.isWrongNetwork && Number(wallet.tokenBalance) >= cartTotal;

  return (
    <div className={`min-h-screen ${brand.pageBg} text-slate-900 flex flex-col`}>
      {/* Storefront Sticky Navbar */}
      <header className={`sticky top-0 z-30 border-b-2 ${brand.headerBorder} ${brand.headerBg} text-white shadow-sm`}>
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6">
          <button
            onClick={() => setActiveView("catalog")}
            className="flex items-center gap-2.5 text-left focus:outline-none"
          >
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${brand.primaryBg}`}>
              {isFashion ? <Sparkles className="h-5 w-5 text-white" /> : <Cpu className="h-5 w-5 text-white" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight">{brand.name}</span>
                <span className={`hidden rounded-full ${brand.primaryBg} px-2 py-0.5 font-mono text-[10px] font-bold sm:inline`}>
                  {brand.code}
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-400 lg:block">{brand.tagline}</p>
            </div>
          </button>

          {/* Search input desktop */}
          {activeView === "catalog" && (
            <div className="relative hidden max-w-sm flex-1 xl:block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search products, brands, or SKUs at ${brand.name}...`}
                className="w-full rounded-lg border border-slate-700 bg-slate-800/80 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-400 focus:border-white focus:outline-none"
              />
            </div>
          )}

          {/* Right nav actions */}
          <div className="flex items-center gap-2">
            <WalletConnectPill wallet={wallet} primaryBg={brand.primaryBg} />

            {session ? (
              <div className="hidden items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/70 px-2.5 py-1.5 text-xs md:inline-flex">
                <User className="h-3.5 w-3.5 text-emerald-400" />
                <span className="max-w-[130px] truncate text-slate-200">{session.email}</span>
                <button
                  onClick={handleCustomerLogout}
                  title="Sign out"
                  className="ml-1 rounded p-0.5 text-slate-400 hover:text-red-400"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setPendingAction(null);
                  setLoginModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-800/70 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <LogIn className="h-3.5 w-3.5 text-teal-400" />
                <span>Sign In</span>
              </button>
            )}

            <button
              onClick={() => {
                if (!session) {
                  setPendingAction("orders");
                  setLoginModalOpen(true);
                } else {
                  setActiveView(activeView === "catalog" ? "orders" : "catalog");
                }
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                activeView === "orders"
                  ? "border-white bg-white text-slate-900"
                  : "border-slate-700 bg-slate-800/70 text-slate-200 hover:bg-slate-800"
              }`}
            >
              <Package className="h-4 w-4" />
              <span className="hidden sm:inline">My Orders</span>
              {myOrders.length > 0 && (
                <span className={`rounded-full ${brand.primaryBg} px-1.5 py-0.5 text-[10px] font-bold text-white`}>
                  {myOrders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className={`relative inline-flex items-center gap-1.5 rounded-lg ${brand.primaryBg} ${brand.primaryHover} px-3 py-2 text-xs font-bold text-white shadow-xs transition`}
            >
              <ShoppingCart className="h-4 w-4" />
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[11px]">{cartCount}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold shadow-xl">
          <CheckCircle2 className={`h-4 w-4 ${toast.type === "ok" ? "text-[#15803D]" : "text-red-600"}`} />
          <span className={toast.type === "ok" ? "text-slate-800" : "text-red-700"}>{toast.text}</span>
        </div>
      )}

      {/* Main Layout with Left Sidebar */}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 gap-6 px-4 py-6 sm:px-6">
        {/* LEFT SIDEBAR (Desktop) */}
        <aside className="hidden w-64 shrink-0 flex-col gap-5 lg:sticky lg:top-20 lg:flex lg:self-start">
          {/* Navigation Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-1">
            <div className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Store Navigation
            </div>
            <button
              onClick={() => setActiveView("catalog")}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                activeView === "catalog" ? `${brand.primaryBg} text-white shadow-xs` : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <LayoutGrid className="h-4 w-4" /> Store Catalog
              </span>
              <span className="font-mono text-[11px] opacity-80">{brand.products.length}</span>
            </button>

            <button
              onClick={() => {
                if (!session) {
                  setPendingAction("orders");
                  setLoginModalOpen(true);
                } else {
                  setActiveView("orders");
                }
              }}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                activeView === "orders" ? `${brand.primaryBg} text-white shadow-xs` : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Package className="h-4 w-4" /> My Orders
              </span>
              {myOrders.length > 0 && <span className="font-mono text-[11px]">{myOrders.length}</span>}
            </button>

            <button
              onClick={() => setCartOpen(true)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              <span className="flex items-center gap-2.5">
                <ShoppingCart className="h-4 w-4" /> Cart & Checkout
              </span>
              {cartCount > 0 && (
                <span className={`rounded-full ${brand.primaryBg} px-2 py-0.5 font-mono text-[10px] text-white`}>
                  {cartCount}
                </span>
              )}
            </button>
          </div>

          {/* Categories Filter Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-1">
            <div className="flex items-center justify-between px-2 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              <span>Categories</span>
              <Filter className="h-3 w-3" />
            </div>
            {brand.categories.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  onClick={() => {
                    setCategory(cat);
                    setActiveView("catalog");
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                    active ? `${brand.accentLight} ${brand.primaryText} font-bold` : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span className="truncate">{cat}</span>
                  <span className="font-mono text-[11px] text-slate-400">{categoryCounts[cat] || 0}</span>
                </button>
              );
            })}
          </div>

          {/* Quick Filters Card */}
          <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs space-y-1.5">
            <div className="px-2 pb-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
              Quick Filters
            </div>
            {[
              { id: "all", label: "All Products", icon: LayoutGrid },
              { id: "sale", label: "Special Offers", icon: Tag },
              { id: "wishlist", label: `Saved (${wishlist.size})`, icon: Heart },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <button
                  key={f.id}
                  onClick={() => {
                    setQuickFilter(f.id as any);
                    setActiveView("catalog");
                  }}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition ${
                    quickFilter === f.id ? "bg-slate-900 text-white font-semibold" : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Wallet & Account Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs text-xs space-y-2.5">
            <div className="flex items-center justify-between font-bold text-slate-800">
              <span className="flex items-center gap-1.5">
                <Wallet className="h-4 w-4 text-[#0F766E]" /> Web3 Wallet
              </span>
              <span className="font-mono text-[10px] text-slate-400">{wallet.tokenSymbol}</span>
            </div>
            {wallet.address ? (
              <div className="space-y-1 text-[11px] text-slate-600">
                <div className="font-mono font-semibold text-slate-800">
                  {wallet.address.slice(0, 8)}…{wallet.address.slice(-6)}
                </div>
                <div>
                  Balance: <strong className="font-mono text-slate-900">{wallet.tokenBalance ?? "—"} {wallet.tokenSymbol}</strong>
                </div>
                <div>
                  Gas: <span className="font-mono">{wallet.ethBalance ?? "—"} ETH</span>
                </div>
              </div>
            ) : (
              <button
                onClick={wallet.connect}
                className={`w-full rounded-lg border ${brand.accentBorder} ${brand.accentLight} py-2 text-xs font-bold ${brand.primaryText}`}
              >
                Connect MetaMask
              </button>
            )}
          </div>
        </aside>

        {/* MAIN CONTENT AREA */}
        <div className="min-w-0 flex-1">
          {/* VIEW 1: CATALOG */}
          {activeView === "catalog" && (
            <main className="space-y-6">
              {/* Hero Banner */}
              <section className={`overflow-hidden rounded-2xl ${brand.headerBg} text-white shadow-lg`}>
                <div className="grid grid-cols-1 lg:grid-cols-12">
                  <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
                    <span className={`w-fit rounded-full ${brand.primaryBg} px-3 py-1 text-[11px] font-bold tracking-wider uppercase`}>
                      {brand.heroBadge}
                    </span>
                    <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl leading-snug">
                      {brand.heroTitle}
                    </h1>
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-300">{brand.heroSubtitle}</p>
                    <div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-200">
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                        <ShieldCheck className="h-4 w-4 text-emerald-400" /> Dedicated HD Wallet per Invoice
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                        <Truck className="h-4 w-4 text-emerald-400" /> Auto-Confirmed at 40 Blocks
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5">
                        <CreditCard className="h-4 w-4 text-emerald-400" /> Dual-Source Refund Protection
                      </span>
                    </div>
                  </div>
                  <div className="relative h-56 lg:col-span-5 lg:h-auto">
                    <img src={brand.heroImage} alt={brand.name} className="h-full w-full object-cover" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent lg:bg-gradient-to-r lg:from-[#0F172A]/70 lg:via-transparent" />
                  </div>
                </div>
              </section>

              {/* Mobile Category Chips + Sort Toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1.5 lg:hidden">
                  {brand.categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        category === cat
                          ? `${brand.primaryBg} text-white shadow-xs`
                          : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="hidden items-center gap-2 text-xs text-slate-600 lg:flex">
                  <span>
                    Showing <strong className="text-slate-900">{filteredProducts.length}</strong> products
                    {category !== "All" && (
                      <>
                        {" "}in <strong>{category}</strong>
                      </>
                    )}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs">
                  <span className="text-slate-500">Sort by:</span>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 focus:outline-none"
                  >
                    <option value="popular">Most Popular</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                  </select>
                </div>
              </div>

              {/* Product Grid */}
              {filteredProducts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
                  <p className="text-sm font-semibold text-slate-700">No products match your current filters.</p>
                  <p className="mt-1 text-xs text-slate-500">Try clearing your search or selecting a different category.</p>
                  <button
                    onClick={() => {
                      setCategory("All");
                      setQuickFilter("all");
                      setSearchQuery("");
                    }}
                    className={`mt-4 rounded-lg ${brand.primaryBg} ${brand.primaryHover} px-4 py-2 text-xs font-bold text-white`}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredProducts.map((p) => {
                  const liked = wishlist.has(p.id);
                  return (
                    <article
                      key={p.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
                    >
                      <div
                        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden bg-slate-100"
                        onClick={() => {
                          setSelectedProduct(p);
                          setSelectedVariant(p.variants[0]);
                          setSelectedQty(1);
                        }}
                      >
                        <img
                          src={p.image}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        {p.badge && (
                          <span className={`absolute left-3 top-3 rounded-md ${brand.primaryBg} px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm`}>
                            {p.badge}
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setWishlist((prev) => {
                              const next = new Set(prev);
                              if (next.has(p.id)) next.delete(p.id);
                              else next.add(p.id);
                              return next;
                            });
                          }}
                          aria-label="Toggle wishlist"
                          className="absolute right-3 top-3 rounded-full bg-white/90 p-1.5 text-slate-600 shadow-xs transition hover:scale-105 hover:text-rose-600"
                        >
                          <Heart className={`h-4 w-4 ${liked ? "fill-rose-600 text-rose-600" : ""}`} />
                        </button>
                      </div>

                      <div className="flex flex-1 flex-col p-4">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span className="font-semibold text-slate-500">{p.brand} • {p.category}</span>
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-500">
                            <Star className="h-3 w-3 fill-amber-400" /> {p.rating} ({p.reviews})
                          </span>
                        </div>

                        <h3
                          onClick={() => {
                            setSelectedProduct(p);
                            setSelectedVariant(p.variants[0]);
                            setSelectedQty(1);
                          }}
                          className="mt-1.5 cursor-pointer text-sm font-bold text-slate-900 line-clamp-2 hover:underline"
                        >
                          {p.name}
                        </h3>

                        <p className="mt-1.5 text-xs text-slate-500 line-clamp-2">{p.description}</p>

                        <div className="mt-2.5 flex flex-wrap gap-1.5 text-[10px] text-slate-500">
                          <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">{p.deliveryEta}</span>
                          <span className="rounded bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">{p.stock} in stock</span>
                        </div>

                        <div className="mt-auto pt-4">
                          <div className="flex items-baseline gap-2">
                            <span className={`font-mono text-lg font-extrabold tabular-nums ${brand.primaryText}`}>
                              {p.price} <span className="text-xs font-semibold">{wallet.tokenSymbol}</span>
                            </span>
                            {p.originalPrice && (
                              <span className="font-mono text-xs text-slate-400 line-through">
                                {p.originalPrice} {wallet.tokenSymbol}
                              </span>
                            )}
                          </div>

                          <div className="mt-3 flex gap-2">
                            <button
                              onClick={() => {
                                setSelectedProduct(p);
                                setSelectedVariant(p.variants[0]);
                                setSelectedQty(1);
                              }}
                              className="flex-1 rounded-lg border border-slate-200 px-2.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              Details
                            </button>
                            <button
                              onClick={() => addToCart(p)}
                              className={`flex-1 rounded-lg ${brand.primaryBg} ${brand.primaryHover} px-2.5 py-2 text-xs font-bold text-white transition`}
                            >
                              + Add to Cart
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              )}
            </main>
          )}

          {/* VIEW 2: MY ORDERS */}
          {activeView === "orders" && session && (
            <main>
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h1 className="text-lg font-bold text-slate-900">My Orders ({session.email})</h1>
                    <p className="text-xs text-slate-500">
                      Status automatically advances to <strong>Awaiting Fulfillment</strong> once the Shop receives the confirmed payment webhook.
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setActiveView("catalog")}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      ← Continue Shopping
                    </button>
                    <button
                      onClick={() => loadOrders()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Refresh
                    </button>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder="Search by order code or product..."
                      className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm"
                    />
                  </div>
                  <select
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="PENDING_PAYMENT">Pending Payment</option>
                    <option value="AWAITING_FULFILLMENT">Awaiting Fulfillment</option>
                    <option value="PREPARING">Preparing</option>
                    <option value="DELIVERED">Delivered</option>
                    <option value="CANCEL_REQUESTED">Cancel Requested</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="EXPIRED">Expired</option>
                  </select>
                </div>

                <div className="mt-5 space-y-4">
                  {filteredOrders.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">
                      No orders found for {session.email}.
                    </div>
                  ) : (
                    filteredOrders.map((o) => {
                      const canCancel = ["PENDING_PAYMENT", "AWAITING_FULFILLMENT", "CANCEL_REQUESTED"].includes(o.status);
                      const lockedFulfillment = ["PREPARING", "DELIVERED"].includes(o.status);
                      return (
                        <div key={o.merchantOrderCode} className="rounded-xl border border-slate-200 p-4 hover:bg-slate-50/50">
                          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <span className="font-mono text-sm font-bold text-slate-900">{o.merchantOrderCode}</span>
                              <button
                                type="button"
                                title="Copy order code"
                                onClick={() => {
                                  navigator.clipboard.writeText(o.merchantOrderCode);
                                  setCopiedOrderCode(o.merchantOrderCode);
                                  setTimeout(() => setCopiedOrderCode(""), 1200);
                                }}
                                className="rounded border border-slate-200 p-1 text-slate-400 hover:text-slate-800"
                              >
                                {copiedOrderCode === o.merchantOrderCode ? (
                                  <Check className="h-3 w-3 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                              </button>
                              {o.invoiceCode && (
                                <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">{o.invoiceCode}</span>
                              )}
                              <StatusBadge status={o.status} />
                            </div>
                            <div className="font-mono text-base font-extrabold tabular-nums text-slate-900">
                              {o.amountExpected} <span className="text-xs font-medium text-slate-500">{wallet.tokenSymbol}</span>
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-start justify-between gap-4 text-xs text-slate-600">
                            <div className="space-y-1">
                              <div className="font-semibold text-slate-800">{o.productName}</div>
                              {o.items && o.items.length > 0 && (
                                <ul className="space-y-0.5 text-[11px] text-slate-500">
                                  {o.items.map((it, idx) => (
                                    <li key={idx}>
                                      • {it.name} ({it.variant}) × {it.qty} — {it.price * it.qty} {wallet.tokenSymbol}
                                    </li>
                                  ))}
                                </ul>
                              )}
                              {o.shippingInfo && (
                                <div className="text-[11px] text-slate-500">
                                  Ship to: <strong>{o.shippingInfo.fullName}</strong> ({o.shippingInfo.phone}) — {o.shippingInfo.address}
                                </div>
                              )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {o.status === "PENDING_PAYMENT" && (
                                <button
                                  onClick={() => reopenCheckout(o)}
                                  className={`inline-flex items-center gap-1.5 rounded-lg ${brand.primaryBg} ${brand.primaryHover} px-3 py-1.5 text-xs font-bold text-white`}
                                >
                                  <ExternalLink className="h-3.5 w-3.5" /> Resume Checkout
                                </button>
                              )}
                              {o.status === "EXPIRED" && o.orderId && (
                                <button
                                  onClick={() => retryExpiredOrder(o)}
                                  className={`inline-flex items-center gap-1.5 rounded-lg ${brand.primaryBg} ${brand.primaryHover} px-3 py-1.5 text-xs font-bold text-white`}
                                >
                                  <RefreshCw className="h-3.5 w-3.5" /> Retry Payment
                                </button>
                              )}
                              {o.invoiceCode && o.status !== "PENDING_PAYMENT" && (
                                <button
                                  onClick={() => openVerifiedPortal(o)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" /> View Invoice / TxHash
                                </button>
                              )}
                              {canCancel && (
                                <button
                                  onClick={() => openVerifiedPortal(o)}
                                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                >
                                  Cancel / Refund Wallet
                                </button>
                              )}
                              {lockedFulfillment && (
                                <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] text-slate-500">
                                  Fulfillment started — Contact shop for support
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </main>
          )}

          {/* VIEW 3: EMBEDDED GATEWAY CHECKOUT (UI-01 + UI-02) */}
          {activeView === "checkout" && session && activeInvoiceCode && (
            <EmbeddedCheckoutView
              invoiceCode={activeInvoiceCode}
              accessToken={session.accessToken}
              wallet={wallet}
              primaryBg={brand.primaryBg}
              primaryHover={brand.primaryHover}
              onBackToOrders={() => {
                loadOrders();
                setActiveView("orders");
              }}
              onInvoiceChanged={(newCode) => {
                setActiveInvoiceCode(newCode);
                loadOrders();
              }}
            />
          )}
        </div>
      </div>

      {/* CUSTOMER LOGIN MODAL */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Lock className="h-3.5 w-3.5 text-[#0F766E]" /> Customer Authentication
                </div>
                <h2 className="mt-1 text-lg font-extrabold text-slate-900">Sign in to {brand.name}</h2>
              </div>
              <button onClick={() => setLoginModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-2 text-xs text-slate-600">
              Sign in to your Shop account to place orders, track confirmations, and manage refunds.
            </p>

            <form onSubmit={handleCustomerLogin} className="mt-4 space-y-3 text-sm">
              <div>
                <label className="text-xs font-semibold text-slate-700">Customer Email</label>
                <input
                  required
                  type="email"
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-700">Password</label>
                <input
                  required
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </div>
              {loginError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                  {loginError}
                </div>
              )}
              <AsyncButton
                type="submit"
                loading={loggingIn}
                className={`w-full py-2.5 ${brand.primaryBg} ${brand.primaryHover}`}
              >
                Sign In & Continue
              </AsyncButton>
            </form>

            <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
              <div className="font-bold text-slate-800">Demo Customer Account for {brand.name}:</div>
              <div className="mt-1 flex items-center justify-between">
                <code className="font-mono">{brand.defaultCustomer} / Customer@123</code>
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail(brand.defaultCustomer);
                    setLoginPassword("Customer@123");
                  }}
                  className={`font-bold ${brand.primaryText} hover:underline`}
                >
                  Quick Fill
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-slate-100">
              <img src={selectedProduct.image} alt={selectedProduct.name} className="h-full w-full object-cover" />
              <button
                onClick={() => setSelectedProduct(null)}
                className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-slate-700 shadow-sm hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-xs text-slate-400">
                    {selectedProduct.brand} • SKU: {selectedProduct.sku} • {selectedProduct.category}
                  </div>
                  <h2 className="mt-1 text-xl font-extrabold text-slate-900">{selectedProduct.name}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-slate-600">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-medium">{selectedProduct.warranty}</span>
                    <span className="rounded bg-teal-50 px-2 py-0.5 font-medium text-[#0F766E]">{selectedProduct.deliveryEta}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-2xl font-extrabold tabular-nums ${brand.primaryText}`}>
                    {selectedProduct.price} {wallet.tokenSymbol}
                  </div>
                  <div className="text-xs font-semibold text-emerald-700">{selectedProduct.stock} units in stock</div>
                </div>
              </div>

              <p className="text-sm leading-relaxed text-slate-600">{selectedProduct.description}</p>

              <ul className="space-y-1.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs text-slate-700">
                {selectedProduct.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>

              <div>
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Select {selectedProduct.variantLabel}
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {selectedProduct.variants.map((v) => (
                    <button
                      key={v}
                      onClick={() => setSelectedVariant(v)}
                      className={`rounded-lg border px-3 py-2 text-xs font-semibold transition ${
                        selectedVariant === v
                          ? `${brand.primaryBg} border-transparent text-white`
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">Technical Specifications</div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-xs">
                  {selectedProduct.specs.map((sp) => (
                    <div key={sp.label} className="flex justify-between gap-2 border-b border-slate-200/70 pb-1.5">
                      <span className="text-slate-500">{sp.label}:</span>
                      <span className="text-right font-semibold text-slate-900">{sp.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <div className="inline-flex items-center rounded-lg border border-slate-300">
                  <button onClick={() => setSelectedQty(Math.max(1, selectedQty - 1))} className="p-2.5 hover:bg-slate-100">
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-10 text-center font-mono text-sm font-bold">{selectedQty}</span>
                  <button onClick={() => setSelectedQty(selectedQty + 1)} className="p-2.5 hover:bg-slate-100">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
                <button
                  onClick={() => {
                    addToCart(selectedProduct, selectedVariant, selectedQty);
                    setSelectedProduct(null);
                    setCartOpen(true);
                  }}
                  className={`flex-1 rounded-xl ${brand.primaryBg} ${brand.primaryHover} py-3 text-sm font-bold text-white shadow-sm`}
                >
                  Add to Cart & Checkout ({Number((selectedProduct.price * selectedQty).toFixed(4))} {wallet.tokenSymbol})
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SLIDE-OVER CART & CHECKOUT DRAWER (UI-00) */}
      {cartOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-xs">
          <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div className="flex items-center gap-2">
                <ShoppingCart className={`h-5 w-5 ${brand.primaryText}`} />
                <h2 className="text-base font-bold text-slate-900">Cart & Checkout</h2>
              </div>
              <button onClick={() => setCartOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {cart.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-500">
                  Your cart is empty. Select a product to try Stablecoin checkout.
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={`${item.product.id}-${item.variant}`}
                        className="flex items-center gap-3 rounded-xl border border-slate-200 p-2.5"
                      >
                        <img
                          src={item.product.image}
                          alt={item.product.name}
                          className="h-14 w-16 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-xs font-bold text-slate-900">{item.product.name}</div>
                          <div className="text-[11px] text-slate-500">{item.variant}</div>
                          <div className={`mt-0.5 font-mono text-xs font-bold ${brand.primaryText}`}>
                            {Number((item.product.price * item.qty).toFixed(4))} {wallet.tokenSymbol}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => updateCartQty(item.product.id, item.variant, -1)} className="rounded border border-slate-200 p-1 hover:bg-slate-100">
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center font-mono text-xs font-bold">{item.qty}</span>
                          <button onClick={() => updateCartQty(item.product.id, item.variant, 1)} className="rounded border border-slate-200 p-1 hover:bg-slate-100">
                            <Plus className="h-3 w-3" />
                          </button>
                          <button onClick={() => updateCartQty(item.product.id, item.variant, -item.qty)} className="ml-0.5 rounded p-1 text-slate-400 hover:text-red-600">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Customer Wallet Readiness Preview */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 font-bold text-slate-800">
                        <Wallet className="h-4 w-4 text-[#0F766E]" /> Your Payment Wallet
                      </span>
                      {!wallet.address && (
                        <button onClick={wallet.connect} className={`font-bold ${brand.primaryText} hover:underline`}>
                          Connect MetaMask
                        </button>
                      )}
                    </div>
                    {wallet.address ? (
                      <div className="space-y-1 text-[11px] text-slate-600">
                        <div className="font-mono">Wallet: {wallet.address.slice(0, 10)}…{wallet.address.slice(-6)}</div>
                        {wallet.isWrongNetwork ? (
                          <div className="flex items-center justify-between text-red-700 font-semibold">
                            <span className="inline-flex items-center gap-1"><AlertTriangle className="h-3.5 w-3.5" /> Wrong network</span>
                            <button onClick={wallet.switchToSepolia} className="underline">Switch to Sepolia</button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between">
                            <span>Balance: <strong className="font-mono">{wallet.tokenBalance ?? "—"} {wallet.tokenSymbol}</strong> ({wallet.ethBalance ?? "—"} ETH)</span>
                            {walletHasEnoughToken ? (
                              <span className="font-bold text-[#15803D]">Sufficient</span>
                            ) : (
                              <span className="font-bold text-amber-700">QR Available</span>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        Connect MetaMask to preview your Sepolia balance, or scan the EIP-681 QR code at Checkout.
                      </p>
                    )}
                  </div>

                  {/* Shipping Info */}
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs">
                    <div className="font-bold text-slate-800">Shipping Information</div>
                    <input
                      value={shipping.fullName}
                      onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                      placeholder="Recipient full name"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    />
                    <input
                      value={shipping.phone}
                      onChange={(e) => setShipping({ ...shipping, phone: e.target.value })}
                      placeholder="Phone number"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    />
                    <input
                      value={shipping.address}
                      onChange={(e) => setShipping({ ...shipping, address: e.target.value })}
                      placeholder="Delivery address"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                    />
                  </div>

                  <div className={`rounded-xl border ${brand.accentBorder} ${brand.accentLight} p-3 text-[11px] text-slate-600`}>
                    <div className={`font-bold ${brand.primaryText}`}>Secure On-Chain Settlement</div>
                    A dedicated invoice wallet with a 15-minute rate lock is generated for your order at checkout.
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <div className="border-t border-slate-200 bg-slate-50 p-6 space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-semibold text-slate-600">Total ({cartCount} item(s))</span>
                  <span className={`font-mono text-xl font-extrabold tabular-nums ${brand.primaryText}`}>
                    {cartTotal} {wallet.tokenSymbol}
                  </span>
                </div>
                <AsyncButton
                  loading={loading}
                  onClick={submitCartCheckout}
                  className={`w-full py-3 ${brand.primaryBg} ${brand.primaryHover}`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  {session ? "Place Order & Open Checkout" : "Sign In & Pay with Stablecoin"}
                </AsyncButton>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
