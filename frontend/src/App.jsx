import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft, ArrowRight, BadgePercent, Check, ChevronDown, ChevronRight, Clock3,
  CookingPot, CreditCard, Heart, MapPin, Minus, PackageCheck, Plus, Search,
  ShoppingBag, SlidersHorizontal, Star, Truck, Utensils, X, LogOut, UserRound, LayoutDashboard,
  Store, ClipboardList, Users, Tag, LoaderCircle, Trash2, Leaf
} from "lucide-react";
import { api, money } from "./api";

const categories = [
  { name: "Pizza", emoji: "🍕" },
  { name: "Burgers", emoji: "🍔" }, { name: "Biryani", emoji: "🍛" }, { name: "Indian meals", emoji: "🍱" },
  { name: "Chinese food", emoji: "🥡" }, { name: "Desserts", emoji: "🍰" }, { name: "Beverages", emoji: "🥤" }, { name: "Fast food", emoji: "🍟" }
];
const foodImage = (id, width = 700) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`;
const steps = ["Order Placed", "Order Confirmed", "Food Preparing", "Ready for Pickup", "Out for Delivery", "Delivered"];
const initialCart = () => {
  try { return JSON.parse(localStorage.getItem("bite-cart") || "[]"); } catch { return []; }
};

function Toast({ toast, dismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(dismiss, 3600);
    return () => clearTimeout(timer);
  }, [toast, dismiss]);
  if (!toast) return null;
  return <div className={`fixed bottom-5 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-white shadow-xl ${toast.type === "error" ? "bg-[#302622]" : "bg-[#26845f]"}`}>
    {toast.type === "error" ? <X size={17} /> : <Check size={17} />}{toast.message}
  </div>;
}

function Modal({ title, onClose, children, wide = false }) {
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#211b17]/45 p-4 backdrop-blur-[2px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
    <section className={`fade-up max-h-[92vh] w-full overflow-y-auto rounded-[24px] bg-[#fffaf5] shadow-2xl ${wide ? "max-w-3xl" : "max-w-md"}`}>
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#eee5dc] bg-[#fffaf5]/95 px-6 py-4 backdrop-blur">
        <h2 className="serif text-xl font-extrabold">{title}</h2><button onClick={onClose} className="rounded-full p-2 hover:bg-[#f2e9df]" aria-label="Close"><X size={19} /></button>
      </header>
      <div className="p-6">{children}</div>
    </section>
  </div>;
}

function RestaurantCard({ restaurant, onOpen }) {
  return <button onClick={() => onOpen(restaurant)} className="restaurant-card card group overflow-hidden text-left">
    <div className="relative h-48 overflow-hidden bg-[#f3e7dd]">
      <img src={restaurant.image || foodImage("photo-1517248135467-4c7edcad34c4")} alt={restaurant.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      <span className="absolute bottom-3 left-3 rounded-lg bg-[#27231f]/85 px-3 py-1.5 text-xs font-bold text-white">{restaurant.deliveryTime || "25–35 min"}</span>
      <span className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-[#ed6842]"><Heart size={16} /></span>
    </div>
    <div className="p-4">
      <div className="flex items-start justify-between gap-2"><h3 className="serif text-[17px] font-extrabold">{restaurant.name}</h3><span className="flex shrink-0 items-center gap-1 rounded-md bg-[#278456] px-1.5 py-1 text-xs font-bold text-white"><Star size={12} fill="white" />{Number(restaurant.rating || 4.5).toFixed(1)}</span></div>
      <p className="mt-1 truncate text-sm text-[#888078]">{(restaurant.cuisine || []).join(" · ") || "Made with love"}</p>
      <div className="mt-3 flex items-center gap-2 text-xs text-[#8a827a]"><MapPin size={13} />{restaurant.address?.split(",").slice(-2).join(",") || "Nearby"}<span className="ml-auto">Delivery {money(restaurant.deliveryFee || 0)}</span></div>
    </div>
  </button>;
}

function FoodCard({ food, onAdd }) {
  const image = food.image || foodImage("photo-1546069901-ba9599a7e63c", 520);
  return <article className="food-card card overflow-hidden">
    <div className="relative h-40 bg-[#f5ebe1]"><img src={image} alt={food.name} className="h-full w-full object-cover" /><span className="absolute left-3 top-3 flex items-center gap-1 rounded-full bg-white/95 px-2 py-1 text-[10px] font-bold text-[#267c54]"><Leaf size={11} />{food.isVeg === false ? "NON-VEG" : "VEG"}</span></div>
    <div className="p-4"><div className="flex items-start justify-between gap-2"><h3 className="serif font-extrabold">{food.name}</h3><span className="font-bold">{money(food.price)}</span></div>
      <p className="mt-1 line-clamp-2 min-h-10 text-xs leading-5 text-[#8b8178]">{food.description || food.category || "Freshly prepared, just for you."}</p>
      {food.restaurant?.name && <p className="mt-2 truncate text-xs text-[#aaa098]">{food.restaurant.name}</p>}
      <button onClick={() => onAdd(food)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-[#f1cbb9] py-2 text-sm font-bold text-[#e45627] transition hover:bg-[#fff3eb]"><Plus size={16} /> Add to cart</button>
    </div>
  </article>;
}

function StatusTrack({ status }) {
  const current = steps.indexOf(status);
  return <div className="mt-5 grid grid-cols-6 gap-1">
    {steps.map((step, index) => <div key={step} className="text-center">
      <span className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full ${index <= current ? "bg-[#f15a24] text-white" : "bg-[#eee9e4] text-[#aaa198]"}`}>{index <= current ? <Check size={13} /> : <span className="text-[10px]">{index + 1}</span>}</span>
      <span className={`mt-2 block text-[9px] leading-3 sm:text-[10px] ${index <= current ? "font-bold text-[#3d332d]" : "text-[#a49b92]"}`}>{step}</span>
    </div>)}
  </div>;
}

function AuthForm({ onLogin, onClose }) {
  const [signup, setSignup] = useState(false);
  const [role, setRole] = useState("customer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError("");
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { await onLogin(signup ? "/auth/register" : "/auth/login", { ...form, role }); onClose(); }
    catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }
  return <form onSubmit={submit} className="space-y-4">
    <div className="mb-5 text-center"><div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#fff0e5] text-2xl">🍊</div><p className="text-sm text-[#8c827a]">{signup ? "Let’s get something delicious started." : "Welcome back. Your next favorite is waiting."}</p></div>
    {signup && <><label className="block text-sm font-semibold">Your name<input className="field mt-1.5" name="name" required maxLength="80" placeholder="What should we call you?" /></label><label className="block text-sm font-semibold">I’m joining as<select className="field mt-1.5" value={role} onChange={(e) => setRole(e.target.value)}><option value="customer">Hungry customer</option><option value="restaurant_owner">Restaurant owner</option></select></label></>}
    <label className="block text-sm font-semibold">Email address<input className="field mt-1.5" name="email" type="email" required autoComplete="email" placeholder="you@example.com" /></label>
    <label className="block text-sm font-semibold">Password<input className="field mt-1.5" name="password" type="password" required minLength="8" autoComplete={signup ? "new-password" : "current-password"} placeholder="At least 8 characters" /></label>
    {signup && <label className="block text-sm font-semibold">Phone number <span className="font-normal text-[#9a9188]">(optional)</span><input className="field mt-1.5" name="phone" type="tel" placeholder="+91 98765 43210" /></label>}
    {error && <p className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
    <button disabled={busy} className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3.5 font-bold">{busy && <LoaderCircle className="spin" size={17} />}{signup ? "Create your account" : "Sign in"}</button>
    <p className="text-center text-sm text-[#867c73]">{signup ? "Already have an account?" : "New to Bite Express?"}<button type="button" className="ml-1 font-bold text-[#e45627]" onClick={() => { setSignup(!signup); setError(""); }}>{signup ? "Sign in" : "Create an account"}</button></p>
  </form>;
}

function App() {
  const [user, setUser] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [foods, setFoods] = useState([]);
  const [dbCategories, setDbCategories] = useState([]);
  const [cart, setCart] = useState(initialCart);
  const [search, setSearch] = useState("");
  const [city, setCity] = useState(localStorage.getItem("bite-city") || "Bengaluru");
  const [activeCategory, setActiveCategory] = useState("");
  const [minRating, setMinRating] = useState("");
  const [maxFoodPrice, setMaxFoodPrice] = useState("");
  const [view, setView] = useState("home");
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [menuFoods, setMenuFoods] = useState([]);
  const [menuReviews, setMenuReviews] = useState([]);
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const notify = useCallback((message, type = "success") => setToast({ message, type }), []);
  const dismissToast = useCallback(() => setToast(null), []);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartRestaurantId = cart[0]?.restaurantId;
  const [drawer, setDrawer] = useState(false);
  const categoryOptions = useMemo(() => dbCategories.length
    ? dbCategories.map((item) => ({ ...item, emoji: categories.find((category) => category.name.toLowerCase() === item.name.toLowerCase())?.emoji || "🍴" }))
    : categories, [dbCategories]);

  const fetchHome = useCallback(async () => {
    setLoading(true); setLoadError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (city.trim()) params.set("city", city.trim());
      if (activeCategory) params.set("category", activeCategory);
      if (minRating) params.set("rating", minRating);
      const foodParams = new URLSearchParams();
      if (search.trim()) foodParams.set("search", search.trim());
      if (activeCategory) foodParams.set("category", activeCategory);
      if (maxFoodPrice) foodParams.set("maxPrice", maxFoodPrice);
      const [restaurantList, foodList, categoryList] = await Promise.all([
        api(`/restaurants?${params}`), api(`/foods?${foodParams}`), api("/categories")
      ]);
      setRestaurants(restaurantList); setFoods(foodList); setDbCategories(categoryList);
    } catch (error) { setLoadError(error.message); }
    finally { setLoading(false); }
  }, [search, city, activeCategory, minRating, maxFoodPrice]);

  useEffect(() => { const timer = setTimeout(fetchHome, 220); return () => clearTimeout(timer); }, [fetchHome]);
  useEffect(() => { localStorage.setItem("bite-cart", JSON.stringify(cart)); }, [cart]);
  useEffect(() => { if (city) localStorage.setItem("bite-city", city); }, [city]);
  useEffect(() => {
    const token = localStorage.getItem("bite-token");
    if (!token) return;
    api("/auth/me").then(({ user: current }) => {
      setUser(current);
      if (current.role === "customer") api("/cart").then(async (lines) => {
        const saved = lines.map((line) => ({
          foodId: line.food._id, name: line.food.name, image: line.food.image, price: line.food.price, category: line.food.category,
          restaurantId: line.food.restaurant?._id, restaurantName: line.food.restaurant?.name, deliveryFee: line.food.restaurant?.deliveryFee || 0, quantity: line.quantity
        }));
        const local = initialCart();
        if (!saved.length && local.length) {
          await api("/cart", { method: "PUT", body: JSON.stringify({ items: local.map((item) => ({ foodId: item.foodId, quantity: item.quantity })) }) });
          setCart(local);
        } else setCart(saved);
      }).catch((error) => notify(error.message, "error"));
    }).catch(() => localStorage.removeItem("bite-token"));
  }, [notify]);

  const authenticate = async (path, values) => {
    const data = await api(path, { method: "POST", body: JSON.stringify(values) });
    localStorage.setItem("bite-token", data.token); setUser(data.user);
    if (data.user.role === "customer") {
      const lines = await api("/cart");
      const saved = lines.map((line) => ({ foodId: line.food._id, name: line.food.name, image: line.food.image, price: line.food.price, category: line.food.category, restaurantId: line.food.restaurant?._id, restaurantName: line.food.restaurant?.name, deliveryFee: line.food.restaurant?.deliveryFee || 0, quantity: line.quantity }));
      const local = initialCart();
      if (!saved.length && local.length) {
        await api("/cart", { method: "PUT", body: JSON.stringify({ items: local.map((item) => ({ foodId: item.foodId, quantity: item.quantity })) }) });
        setCart(local);
      } else setCart(saved);
    }
    notify(path.endsWith("register") ? "Your account is ready. Welcome!" : `Welcome back, ${data.user.name.split(" ")[0]}!`);
    setView(data.user.role === "customer" ? "home" : "dashboard");
  };

  const persistCart = async (next) => {
    setCart(next);
    if (user?.role === "customer") {
      try { await api("/cart", { method: "PUT", body: JSON.stringify({ items: next.map((item) => ({ foodId: item.foodId, quantity: item.quantity })) }) }); }
      catch (error) { notify(error.message, "error"); }
    }
  };
  const addToCart = async (food, restaurant = food.restaurant) => {
    const rid = restaurant?._id || restaurant?.id || food.restaurantId;
    if (!rid) return notify("This menu item is missing its restaurant.", "error");
    if (cart.length && cartRestaurantId !== rid) {
      const replace = window.confirm("Your cart has items from another restaurant. Start a fresh cart?");
      if (!replace) return;
      await persistCart([]);
    }
    const item = { foodId: food._id || food.foodId, name: food.name, image: food.image || "", price: Number(food.price), category: food.category, restaurantId: rid, restaurantName: restaurant?.name || food.restaurantName || "Restaurant", deliveryFee: restaurant?.deliveryFee || food.deliveryFee || 0 };
    const next = cartRestaurantId === rid ? [...cart] : [];
    const existing = next.find((line) => line.foodId === item.foodId);
    if (existing) existing.quantity += 1; else next.push({ ...item, quantity: 1 });
    await persistCart(next);
    notify(`${food.name} added to your cart`);
  };
  const changeQuantity = (foodId, amount) => {
    const next = cart.map((item) => item.foodId === foodId ? { ...item, quantity: item.quantity + amount } : item).filter((item) => item.quantity > 0);
    persistCart(next);
  };
  const openRestaurant = async (restaurant) => {
    setSelectedRestaurant(restaurant); setMenuFoods([]); setMenuReviews([]); setModal("restaurant");
    try {
      const [data, reviews] = await Promise.all([api(`/restaurants/${restaurant._id}`), api(`/restaurants/${restaurant._id}/reviews`)]);
      setSelectedRestaurant(data.restaurant); setMenuFoods(data.foods); setMenuReviews(reviews);
    }
    catch (error) { notify(error.message, "error"); }
  };
  const openDashboard = () => { setView("dashboard"); setModal(""); setDrawer(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const signOut = () => { localStorage.removeItem("bite-token"); localStorage.removeItem("bite-cart"); setUser(null); setView("home"); setCart([]); notify("You’ve been signed out."); };

  return <div className="min-h-screen bg-[#fffaf5]">
    <header className="nav-shadow sticky top-0 z-30 border-b border-[#f1ebe4] bg-[#fffaf5]/95 backdrop-blur-md">
      <div className="shell flex h-[76px] items-center gap-5">
        <button className="flex shrink-0 items-center gap-2.5" onClick={() => { setView("home"); setActiveCategory(""); setSearch(""); }}>
          <span className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#f15a24] text-white shadow-md shadow-orange-200/50"><CookingPot size={22} strokeWidth={2.2} /></span>
          <span className="serif text-[21px] font-extrabold tracking-[-1px]">bite<span className="text-[#f15a24]">express</span><span className="ml-1 align-top text-[8px] font-bold tracking-widest text-[#aaa098]">®</span></span>
        </button>
        <div className="hidden items-center gap-2 border-l border-[#e9e1d8] pl-5 md:flex"><MapPin className="text-[#f15a24]" size={17} /><div className="leading-tight"><span className="block text-[10px] font-bold uppercase tracking-wider text-[#a19a91]">Delivering to</span><input aria-label="Delivery city" value={city} onChange={(e) => setCity(e.target.value)} className="w-28 border-0 bg-transparent text-sm font-bold outline-none" /></div><ChevronDown size={14} className="text-[#938a80]" /></div>
        <div className="mx-auto hidden h-11 max-w-[470px] flex-1 items-center gap-2 rounded-xl border border-[#eee6de] bg-white px-3.5 shadow-sm md:flex">
          <Search size={17} className="text-[#9c928a]" /><input value={search} onChange={(e) => { setSearch(e.target.value); setView("home"); }} placeholder="Search restaurants or dishes..." className="w-full bg-transparent text-sm outline-none placeholder:text-[#aba39a]" />
          {search && <button aria-label="Clear search" onClick={() => setSearch("")}><X size={15} /></button>}
        </div>
        <div className="ml-auto flex items-center gap-2 sm:gap-3">
          {user ? <button onClick={openDashboard} className="flex items-center gap-2 rounded-xl px-2 py-2 text-sm font-bold hover:bg-[#f4ece4]"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ffeadb] text-[#e8592c]"><UserRound size={17} /></span><span className="hidden md:inline">{user.name.split(" ")[0]}</span></button> : <button onClick={() => setModal("auth")} className="rounded-xl px-4 py-2.5 text-sm font-bold hover:bg-[#f4ece4]">Sign in</button>}
          <button onClick={() => setDrawer(true)} className="relative flex items-center gap-2 rounded-xl bg-[#f15a24] px-3.5 py-2.5 text-sm font-bold text-white shadow-md shadow-orange-200/50 hover:bg-[#df4c1b] sm:px-4"><ShoppingBag size={17} /><span className="hidden sm:inline">Cart</span>{cartCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1 text-[10px] font-extrabold text-[#f15a24]">{cartCount}</span>}</button>
        </div>
      </div>
      <div className="shell flex items-center gap-2 pb-3 md:hidden">
        <div className="flex h-10 flex-1 items-center gap-2 rounded-xl border border-[#eee6de] bg-white px-3"><Search size={16} className="text-[#9c928a]" /><input value={search} onChange={(e) => { setSearch(e.target.value); setView("home"); }} placeholder="Search restaurants or dishes..." className="w-full bg-transparent text-sm outline-none" /></div>
        <div className="flex h-10 w-32 items-center gap-1 rounded-xl border border-[#eee6de] bg-white px-2"><MapPin size={14} className="shrink-0 text-[#f15a24]" /><input aria-label="Delivery city" value={city} onChange={(e) => setCity(e.target.value)} className="min-w-0 w-full bg-transparent text-xs font-semibold outline-none" /></div>
      </div>
    </header>

    {view === "home" && <>
      <main>
        <section className="hero-grid overflow-hidden">
          <div className="shell grid min-h-[405px] items-center gap-5 py-10 md:grid-cols-[1.05fr_.95fr] md:py-12">
            <div className="fade-up relative z-10 py-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#f2d3bd] bg-white/70 px-3 py-1.5 text-xs font-bold text-[#cc5b30]"><span>✦</span> GOOD FOOD, GOOD MOOD</span>
              <h1 className="serif mt-5 max-w-xl text-[42px] font-extrabold leading-[1.08] tracking-[-2.8px] sm:text-[52px] md:text-[57px]">A little joy,<br />delivered <span className="relative inline-block text-[#ef5a2a]">to your door.<span className="absolute -bottom-1 left-0 h-2 w-full rounded-full bg-[#ffc39f]/70"></span></span></h1>
              <p className="mt-5 max-w-md text-[15px] leading-7 text-[#756b63]">Your neighborhood favorites, something new to try, and all the good stuff in between.</p>
              <div className="mt-7 flex flex-wrap gap-3"><button onClick={() => document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" })} className="btn-primary flex items-center gap-2 rounded-xl px-5 py-3 font-bold">Explore restaurants <ArrowRight size={17} /></button><div className="flex items-center gap-2 rounded-xl border border-white/80 bg-white/70 px-4 py-3 text-sm font-semibold text-[#776d65]"><Clock3 size={16} className="text-[#f15a24]" />Fast doorstep delivery</div></div>
              <div className="mt-7 flex items-center gap-3"><div className="flex -space-x-2">{["photo-1534528741775-53994a69daeb","photo-1500648767791-00dcc994a43e","photo-1531123897727-8f129e1688ce"].map((id) => <img key={id} src={foodImage(id, 64)} alt="" className="h-8 w-8 rounded-full border-2 border-white object-cover" />)}</div><p className="text-xs text-[#877b70]"><b className="text-[#3e3731]">2,400+</b> happy food people this week</p></div>
            </div>
            <div className="relative hidden h-[350px] items-center justify-center md:flex">
              <div className="absolute right-8 top-2 h-[320px] w-[320px] rounded-full border border-[#f7d8c4]"></div><div className="absolute right-14 top-8 h-[270px] w-[270px] rounded-full bg-[#f9ddc9]"></div>
              <img src={foodImage("photo-1565299624946-b28f40a0ae38", 850)} alt="A deliciously topped pizza ready to share" className="hero-photo relative z-10 h-[285px] w-[370px] rotate-[3deg] rounded-[36px] object-cover" />
              <div className="absolute bottom-7 left-2 z-20 flex items-center gap-3 rounded-2xl bg-white p-3.5 shadow-xl"><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fff0e6] text-2xl">🍕</span><span><b className="block text-sm">The good stuff</b><span className="text-xs text-[#8a8078]">Made fresh, always</span></span><span className="ml-3 flex items-center gap-1 rounded-md bg-[#e8f4ec] px-2 py-1 text-xs font-bold text-[#267c54]"><Star size={12} fill="currentColor" />4.9</span></div>
              <span className="absolute right-2 top-7 z-20 flex h-14 w-14 rotate-12 items-center justify-center rounded-full bg-[#f15a24] text-center text-[10px] font-extrabold leading-3 text-white shadow-lg">MADE<br />WITH ♥</span>
            </div>
          </div>
        </section>
        <section className="shell py-10 sm:py-12">
          <div className="flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#f15a24]">Something for every craving</p><h2 className="serif mt-1.5 text-2xl font-extrabold tracking-tight sm:text-[28px]">What are you in the mood for?</h2></div><button onClick={() => { setActiveCategory(""); document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" }); }} className="hidden items-center gap-1 text-sm font-bold text-[#e35a2b] sm:flex">View all <ChevronRight size={16} /></button></div>
          <div className="mt-6 grid grid-cols-4 gap-3 sm:grid-cols-8 sm:gap-4">
            {categoryOptions.map((category) => <button key={category._id || category.name} onClick={() => { setActiveCategory(activeCategory === category.name ? "" : category.name); document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" }); }} className={`category-chip rounded-2xl border p-2.5 text-center ${activeCategory === category.name ? "border-[#f15a24] bg-[#fff0e5]" : "border-[#efe7df] bg-white"}`}><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#fff2e8] text-[24px] sm:h-14 sm:w-14">{category.emoji}</span><span className="mt-2 block truncate text-[11px] font-bold sm:text-xs">{category.name}</span></button>)}
          </div>
        </section>
        <section className="border-y border-[#f0e8df] bg-white py-10 sm:py-12" id="restaurants">
          <div className="shell">
            <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#f15a24]">Good things nearby</p><h2 className="serif mt-1.5 text-2xl font-extrabold tracking-tight sm:text-[28px]">{search ? `Results for “${search}”` : activeCategory ? `${activeCategory} around you` : "Places you’ll love"}</h2><p className="mt-1 text-sm text-[#958b82]">{city} · picks made for your kind of hungry</p></div><label className="flex items-center gap-2 text-sm text-[#766e67]"><SlidersHorizontal size={16} /><select className="rounded-lg border border-[#eee6de] bg-white px-2.5 py-2 outline-none" value={minRating} onChange={(e) => setMinRating(e.target.value)}><option value="">All ratings</option><option value="4">4.0+ stars</option><option value="4.5">4.5+ stars</option></select></label></div>
            {loading ? <LoadingGrid /> : loadError ? <ErrorPanel message={loadError} retry={fetchHome} /> : restaurants.length ? <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{restaurants.map((restaurant) => <RestaurantCard key={restaurant._id} restaurant={restaurant} onOpen={openRestaurant} />)}</div> : <EmptyState title="No spots found just yet" text="Try another search or check a different food category." action="Clear filters" onClick={() => { setSearch(""); setActiveCategory(""); setMinRating(""); }} />}
          </div>
        </section>
        <section className="shell py-10 sm:py-12"><div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#f15a24]">The neighborhood favorites</p><h2 className="serif mt-1.5 text-2xl font-extrabold tracking-tight sm:text-[28px]">Made you look (and hungry)</h2></div><div className="flex items-center gap-3"><label className="text-xs text-[#766e67]">Under <select aria-label="Filter dishes by price" value={maxFoodPrice} onChange={(e) => setMaxFoodPrice(e.target.value)} className="rounded-lg border border-[#eee6de] bg-white px-2 py-2 text-sm font-semibold"><option value="">Any price</option><option value="250">₹250</option><option value="500">₹500</option><option value="750">₹750</option></select></label><button onClick={() => { setSearch(""); setActiveCategory(""); document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" }); }} className="flex items-center gap-1 text-sm font-bold text-[#e35a2b]">Explore more <ArrowRight size={15} /></button></div></div>
          {loading ? <LoadingGrid /> : foods.length ? <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">{foods.slice(0, 8).map((food) => <FoodCard key={food._id} food={food} onAdd={addToCart} />)}</div> : !loadError && <p className="mt-5 rounded-2xl bg-white p-5 text-sm text-[#877d73]">Fresh picks are on their way. Browse a restaurant to see today’s menu.</p>}
        </section>
        <section className="shell pb-12"><div className="relative overflow-hidden rounded-[26px] bg-[#30251f] px-6 py-8 text-white sm:px-10 sm:py-9"><div className="absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/[.04]"></div><div className="relative z-10 flex flex-wrap items-center justify-between gap-6"><div><span className="inline-flex items-center gap-1.5 rounded-full bg-[#513b2f] px-3 py-1.5 text-xs font-bold text-[#ffd2b8]"><BadgePercent size={14} /> A LITTLE SOMETHING EXTRA</span><h2 className="serif mt-3 text-2xl font-extrabold sm:text-3xl">Good things taste even better<br className="hidden sm:block" /> with <span className="text-[#ff9569]">a little off.</span></h2><p className="mt-2 text-sm text-[#d0c2b8]">A little treat is on us.</p></div><div className="flex items-center gap-3 rounded-2xl border border-dashed border-[#846552] bg-white/[.06] px-5 py-3"><span className="text-xs font-semibold uppercase tracking-widest text-[#b8a496]">Use code</span><b className="serif text-2xl tracking-wider text-[#ffb18e]">WELCOME</b><button onClick={() => { navigator.clipboard?.writeText("WELCOME"); notify("WELCOME copied — add it at checkout."); }} className="rounded-lg bg-[#f15a24] px-3 py-2 text-xs font-bold">Copy</button></div></div></div></section>
      </main>
      <Footer onOwner={() => user ? openDashboard() : setModal("auth")} />
    </>}

    {view === "dashboard" && <Dashboard user={user} notify={notify} signOut={signOut} onHome={() => { setView("home"); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}

    {modal === "auth" && <Modal title="Your table’s waiting" onClose={() => setModal("")}><AuthForm onLogin={authenticate} onClose={() => setModal("")} /></Modal>}
    {modal === "restaurant" && selectedRestaurant && <Modal title={selectedRestaurant.name} onClose={() => setModal("")} wide>
      <div className="mb-5 grid gap-4 sm:grid-cols-[180px_1fr]"><img src={selectedRestaurant.image || foodImage("photo-1517248135467-4c7edcad34c4")} alt={selectedRestaurant.name} className="h-32 w-full rounded-2xl object-cover" /><div className="flex flex-col justify-center"><div className="flex items-center gap-2"><span className="flex items-center gap-1 rounded-md bg-[#278456] px-2 py-1 text-xs font-bold text-white"><Star size={12} fill="white" />{Number(selectedRestaurant.rating || 4.5).toFixed(1)}</span><span className="text-xs text-[#948a80]">{selectedRestaurant.reviewCount || 0} reviews</span></div><p className="mt-2 text-sm text-[#756b63]">{selectedRestaurant.description || (selectedRestaurant.cuisine || []).join(" · ")}</p><p className="mt-2 text-xs text-[#978d83]">{selectedRestaurant.deliveryTime} · Delivery {money(selectedRestaurant.deliveryFee)}</p></div></div>
      <h3 className="serif mb-3 text-lg font-extrabold">Our menu <span className="text-sm font-normal text-[#9a9087]">({menuFoods.length} delicious things)</span></h3>
      {menuFoods.length ? <div className="divide-y divide-[#eee7df]">{menuFoods.map((food) => <div key={food._id} className="flex items-center gap-3 py-3"><img src={food.image || foodImage("photo-1546069901-ba9599a7e63c", 200)} alt="" className="h-[68px] w-[68px] shrink-0 rounded-xl object-cover" /><div className="min-w-0 flex-1"><div className="flex items-start gap-2"><span className={`mt-1 h-3 w-3 shrink-0 border ${food.isVeg === false ? "border-red-600" : "border-green-700"}`}><span className={`m-[2px] block h-1.5 w-1.5 rounded-full ${food.isVeg === false ? "bg-red-600" : "bg-green-700"}`}></span></span><div><h4 className="font-bold">{food.name}</h4><p className="mt-0.5 line-clamp-1 text-xs text-[#93897f]">{food.description || food.category}</p></div></div><p className="mt-1 text-sm font-bold">{money(food.price)}</p></div><button onClick={() => addToCart(food, selectedRestaurant)} className="rounded-lg border border-[#f1cbb9] px-3 py-2 text-sm font-bold text-[#e45627] hover:bg-[#fff3eb]"><Plus size={17} /></button></div>)}</div> : <p className="rounded-xl bg-white p-4 text-sm text-[#82786f]">Menu items will be listed here once this restaurant adds them.</p>}
      {menuReviews.length > 0 && <div className="mt-5 border-t border-[#eee7df] pt-4"><h3 className="serif mb-2 font-extrabold">Kind words from guests</h3><div className="grid gap-2 sm:grid-cols-2">{menuReviews.slice(0, 4).map((review) => <div key={review._id} className="rounded-xl bg-white p-3"><span className="text-sm text-[#e69b24]">{"★".repeat(review.rating)}<span className="text-[#e7e0d9]">{"★".repeat(5 - review.rating)}</span></span><p className="mt-1 text-xs leading-5 text-[#756b63]">{review.comment || "Loved this meal!"}</p><p className="mt-1 text-[10px] font-bold text-[#a1988f]">{review.customer?.name || "Guest"}</p></div>)}</div></div>}
      {cartCount > 0 && cartRestaurantId === selectedRestaurant._id && <button onClick={() => { setModal(""); setDrawer(true); }} className="btn-primary mt-5 flex w-full items-center justify-between rounded-xl px-4 py-3 font-bold"><span>{cartCount} item{cartCount === 1 ? "" : "s"} · {money(cartSubtotal)}</span><span className="flex items-center gap-1">View cart <ArrowRight size={17} /></span></button>}
    </Modal>}

    {drawer && <div className="fixed inset-0 z-40 bg-[#211b17]/40" onMouseDown={(e) => e.target === e.currentTarget && setDrawer(false)}>
      <aside className="fade-up ml-auto flex h-full w-full max-w-[470px] flex-col bg-[#fffaf5] shadow-2xl">
        <header className="flex items-center justify-between border-b border-[#eee5dc] px-5 py-4"><div><h2 className="serif text-xl font-extrabold">Your happy place</h2><p className="text-xs text-[#958b82]">{cartCount} item{cartCount === 1 ? "" : "s"} in your bag</p></div><button onClick={() => setDrawer(false)} className="rounded-full p-2 hover:bg-[#f2e9df]"><X size={20} /></button></header>
        {cart.length === 0 ? <div className="flex flex-1 flex-col items-center justify-center px-8 text-center"><div className="flex h-24 w-24 items-center justify-center rounded-full bg-[#fff0e5] text-5xl">🛍️</div><h3 className="serif mt-5 text-xl font-extrabold">A little room for delicious</h3><p className="mt-2 text-sm text-[#897f76]">Your cart is waiting for something wonderful. Find a new favorite!</p><button onClick={() => setDrawer(false)} className="btn-primary mt-5 rounded-xl px-5 py-3 font-bold">Explore the menu</button></div> : <>
          <div className="flex-1 overflow-y-auto px-5 py-4"><div className="mb-4 flex items-center gap-2 rounded-xl bg-[#fff0e5] px-3 py-2.5 text-sm font-bold"><Store size={16} className="text-[#e85b2a]" />{cart[0]?.restaurantName}<span className="ml-auto text-xs font-medium text-[#877970]">One restaurant per order</span></div>
            {cart.map((item) => <div key={item.foodId} className="flex items-center gap-3 border-b border-[#eee7df] py-4"><img src={item.image || foodImage("photo-1546069901-ba9599a7e63c", 200)} alt="" className="h-[68px] w-[68px] rounded-xl object-cover" /><div className="min-w-0 flex-1"><p className="truncate font-bold">{item.name}</p><p className="mt-1 text-sm text-[#837970]">{money(item.price)} each</p></div><div className="flex items-center rounded-lg border border-[#f0d7c8] bg-white"><button aria-label={`Decrease ${item.name}`} onClick={() => changeQuantity(item.foodId, -1)} className="p-2 text-[#df5a2c]"><Minus size={14} /></button><span className="min-w-5 text-center text-sm font-bold">{item.quantity}</span><button aria-label={`Increase ${item.name}`} onClick={() => changeQuantity(item.foodId, 1)} className="p-2 text-[#df5a2c]"><Plus size={14} /></button></div></div>)}
            <button onClick={() => { persistCart([]); notify("Cart cleared."); }} className="mt-4 flex items-center gap-2 text-xs font-semibold text-[#a49a90] hover:text-red-600"><Trash2 size={14} /> Clear cart</button>
            <div className="mt-5 rounded-2xl border border-[#eee6de] bg-white p-4"><div className="mb-3 flex items-center justify-between"><span className="text-sm text-[#7d736a]">Subtotal</span><b>{money(cartSubtotal)}</b></div><div className="flex items-center justify-between"><span className="text-sm text-[#7d736a]">Delivery fee</span><b>{money(cart[0]?.deliveryFee || 0)}</b></div><p className="mt-3 border-t border-dashed border-[#e9e0d8] pt-3 text-xs text-[#948a80]">Taxes, discounts and delivery details are finalized at checkout.</p></div>
          </div>
          <div className="border-t border-[#eee5dc] bg-white p-5"><div className="mb-3 flex justify-between"><span className="text-sm text-[#766c63]">Estimated total</span><span className="font-extrabold">{money(cartSubtotal + (cart[0]?.deliveryFee || 0))}</span></div><button onClick={() => { setDrawer(false); user ? setModal("checkout") : setModal("auth"); }} className="btn-primary flex w-full items-center justify-between rounded-xl px-5 py-3.5 font-bold"><span>Continue to checkout</span><ArrowRight size={18} /></button><p className="mt-2 text-center text-[11px] text-[#a39a91]">Secure checkout · Freshly prepared</p></div>
        </>}
      </aside>
    </div>}
    {modal === "checkout" && <Checkout cart={cart} subtotal={cartSubtotal} user={user} notify={notify} setCart={setCart} close={() => setModal("")} onOrder={(order) => { setModal(""); openDashboard(); notify(`Order placed! Order #${order._id.slice(-6).toUpperCase()}`); }} />}
    <Toast toast={toast} dismiss={dismissToast} />
  </div>;
}

function LoadingGrid() {
  return <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{[1, 2, 3, 4].map((n) => <div key={n} className="animate-pulse overflow-hidden rounded-2xl bg-white"><div className="h-40 bg-[#f0e9e2]"></div><div className="space-y-2 p-4"><div className="h-4 w-3/4 rounded bg-[#eee8e2]"></div><div className="h-3 w-1/2 rounded bg-[#f2ede8]"></div></div></div>)}</div>;
}
function ErrorPanel({ message, retry }) {
  return <div className="mt-6 rounded-2xl border border-[#f0e0d5] bg-white p-8 text-center"><p className="font-bold">We couldn’t load the menu</p><p className="mt-1 text-sm text-[#897f76]">{message}</p><button onClick={retry} className="mt-4 rounded-lg bg-[#fff0e5] px-4 py-2 text-sm font-bold text-[#e45627]">Try again</button></div>;
}
function EmptyState({ title, text, action, onClick }) {
  return <div className="mt-7 rounded-2xl border border-dashed border-[#e6d9ce] bg-[#fffdfb] py-12 text-center"><div className="text-4xl">🍽️</div><h3 className="serif mt-3 font-extrabold">{title}</h3><p className="mt-1 text-sm text-[#90867e]">{text}</p>{action && <button onClick={onClick} className="mt-4 rounded-lg px-4 py-2 text-sm font-bold text-[#e45627] hover:bg-[#fff0e5]">{action}</button>}</div>;
}
function Footer({ onOwner }) {
  return <footer className="bg-[#2d2521] text-white"><div className="shell grid gap-8 py-10 sm:grid-cols-[1.4fr_1fr_1fr]"><div><div className="flex items-center gap-2"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f15a24]"><CookingPot size={20} /></span><b className="serif text-lg">bite<span className="text-[#ff9569]">express</span></b></div><p className="mt-3 max-w-xs text-sm leading-6 text-[#c5b8af]">Good food brings us together. We just help it get to your door.</p><div className="mt-4 flex gap-2"><a aria-label="Instagram" href="https://instagram.com" target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20">Instagram</a><a aria-label="Facebook" href="https://facebook.com" target="_blank" rel="noreferrer" className="rounded-full bg-white/10 px-3 py-2 text-xs font-bold hover:bg-white/20">Facebook</a></div></div><div><h3 className="font-bold">Hungry for more?</h3><p className="mt-3 text-sm leading-6 text-[#c5b8af]">A fresh menu is just a scroll away. Find the places, flavors, and little treats you love.</p></div><div><h3 className="font-bold">Let’s make it together</h3><p className="mt-3 text-sm text-[#c5b8af]">Have a restaurant? Join your neighborhood’s favorite table.</p><button onClick={onOwner} className="mt-3 text-sm font-bold text-[#ff9569] hover:text-white">Partner with us <ArrowRight className="ml-1 inline" size={15} /></button><a href="mailto:hello@biteexpress.example" className="mt-2 block text-sm text-[#c5b8af] hover:text-white">hello@biteexpress.example</a></div></div><div className="border-t border-white/10 py-4 text-center text-xs text-[#aa9c92]">© {new Date().getFullYear()} Bite Express. Made with a little extra love.</div></footer>;
}

function Checkout({ cart, subtotal, user, notify, setCart, close, onOrder }) {
  const [addresses, setAddresses] = useState([]);
  const [selected, setSelected] = useState("");
  const [newAddress, setNewAddress] = useState(false);
  const [coupon, setCoupon] = useState("");
  const [discount, setDiscount] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { api("/addresses").then((list) => { setAddresses(list); if (list[0]) setSelected(list[0]._id); }).catch((e) => setError(e.message)); }, []);
  const deliveryFee = Number(cart[0]?.deliveryFee || 0);
  const total = Math.max(0, subtotal + deliveryFee - discount);
  const addAddress = async (event) => {
    event.preventDefault(); setBusy(true); setError("");
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { const address = await api("/addresses", { method: "POST", body: JSON.stringify(values) }); setAddresses((old) => [address, ...old]); setSelected(address._id); setNewAddress(false); notify("Delivery address saved."); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const applyCoupon = async () => {
    setCouponMessage("");
    try { const result = await api("/coupons/validate", { method: "POST", body: JSON.stringify({ code: coupon, subtotal }) }); setDiscount(result.discount); setCoupon(result.code); setCouponMessage(`${result.code} applied — ${money(result.discount)} off!`); }
    catch (e) { setDiscount(0); setCouponMessage(e.message); }
  };
  const orderPayload = { restaurantId: cart[0]?.restaurantId, items: cart.map((item) => ({ foodId: item.foodId, quantity: item.quantity })), addressId: selected, couponCode: coupon || undefined };
  const placeOrder = async () => {
    if (!selected) return setError("Add or choose a delivery address first.");
    setBusy(true); setError("");
    try {
      if (paymentMethod === "cod") {
        const order = await api("/orders", { method: "POST", body: JSON.stringify({ ...orderPayload, paymentMethod: "cod" }) });
        setCart([]); localStorage.setItem("bite-cart", "[]"); onOrder(order); return;
      }
      const payment = await api("/payments/create", { method: "POST", body: JSON.stringify(orderPayload) });
      if (!window.Razorpay) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js"; script.onload = resolve; script.onerror = () => reject(new Error("Could not load secure payment checkout."));
          document.body.appendChild(script);
        });
      }
      const gateway = new window.Razorpay({
        key: payment.key, amount: payment.amount, currency: payment.currency, name: "Bite Express", description: `Order from ${cart[0]?.restaurantName}`,
        order_id: payment.razorpayOrderId, prefill: { name: user.name, email: user.email, contact: user.phone },
        theme: { color: "#f15a24" },
        handler: async (response) => {
          try { const order = await api("/payments/verify", { method: "POST", body: JSON.stringify({ ...response, orderId: payment.orderId }) }); setCart([]); localStorage.setItem("bite-cart", "[]"); onOrder(order); }
          catch (e) { setError(e.message); setBusy(false); }
        },
        modal: { ondismiss: () => setBusy(false) }
      });
      gateway.on("payment.failed", (response) => {
        const reason = response.error?.description || "Payment did not go through.";
        api("/payments/fail", { method: "POST", body: JSON.stringify({ orderId: payment.orderId, razorpayOrderId: payment.razorpayOrderId, reason }) })
          .catch((failure) => notify(failure.message, "error"));
        setBusy(false); setError(`${reason} Please try again.`);
      });
      gateway.open();
    } catch (e) { setError(e.message); setBusy(false); }
  };
  return <Modal title="One last thing..." onClose={close} wide><div className="grid gap-7 md:grid-cols-[1.2fr_.8fr]">
    <div className="space-y-6"><section><div className="mb-3 flex items-center justify-between"><h3 className="serif font-extrabold">Where should we bring it?</h3><MapPin size={17} className="text-[#f15a24]" /></div>
      {addresses.map((address) => <label key={address._id} className={`mb-2 flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${selected === address._id ? "border-[#f15a24] bg-[#fff5ee]" : "border-[#eee5dc] bg-white"}`}><input type="radio" name="address" checked={selected === address._id} onChange={() => setSelected(address._id)} className="mt-1 accent-[#f15a24]" /><span><b className="text-sm">{address.label}</b><span className="mt-0.5 block text-xs leading-5 text-[#82776e]">{address.addressLine}, {address.city}, {address.postalCode} · {address.phone}</span></span></label>)}
      {!newAddress ? <button onClick={() => setNewAddress(true)} className="mt-1 flex items-center gap-1 text-sm font-bold text-[#e45627]"><Plus size={15} /> Add a delivery address</button> : <form onSubmit={addAddress} className="mt-3 grid grid-cols-2 gap-2"><input name="label" placeholder="Label (Home)" className="field col-span-2" /><input name="addressLine" required placeholder="Street address" className="field col-span-2" /><input name="city" required placeholder="City" className="field" /><input name="postalCode" required placeholder="PIN code" className="field" /><input name="phone" required type="tel" placeholder="Phone number" className="field col-span-2" /><div className="col-span-2 flex gap-2"><button disabled={busy} className="btn-primary rounded-lg px-4 py-2 text-sm font-bold">Save address</button><button type="button" onClick={() => setNewAddress(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-[#82776e]">Cancel</button></div></form>}
    </section><section><h3 className="serif mb-3 font-extrabold">How would you like to pay?</h3><div className="grid grid-cols-2 gap-3"><button onClick={() => setPaymentMethod("cod")} className={`rounded-xl border p-3 text-left ${paymentMethod === "cod" ? "border-[#f15a24] bg-[#fff5ee]" : "border-[#eee5dc] bg-white"}`}><span className="flex items-center gap-2 text-sm font-bold"><Truck size={17} className="text-[#e45627]" /> Cash on delivery</span><span className="mt-1 block text-xs text-[#938980]">Pay when it arrives</span></button><button onClick={() => setPaymentMethod("razorpay")} className={`rounded-xl border p-3 text-left ${paymentMethod === "razorpay" ? "border-[#f15a24] bg-[#fff5ee]" : "border-[#eee5dc] bg-white"}`}><span className="flex items-center gap-2 text-sm font-bold"><CreditCard size={17} className="text-[#e45627]" /> Online payment</span><span className="mt-1 block text-xs text-[#938980]">UPI, card or net banking</span></button></div></section>
    </div>
    <aside className="rounded-2xl bg-white p-4"><h3 className="serif font-extrabold">Your order</h3><p className="mt-1 text-xs text-[#8e847b]">{cart[0]?.restaurantName}</p><div className="my-3 max-h-36 space-y-2 overflow-y-auto border-y border-dashed border-[#ece4dc] py-3">{cart.map((item) => <div key={item.foodId} className="flex justify-between gap-2 text-sm"><span className="truncate text-[#746b63]">{item.quantity} × {item.name}</span><span className="shrink-0 font-semibold">{money(item.quantity * item.price)}</span></div>)}</div>
      <div className="mb-3 flex gap-2"><input value={coupon} onChange={(e) => { setCoupon(e.target.value.toUpperCase()); setDiscount(0); setCouponMessage(""); }} placeholder="Promo code" className="field min-w-0 py-2.5 text-sm" /><button onClick={applyCoupon} className="rounded-lg bg-[#fff0e5] px-3 text-sm font-bold text-[#e45627]">Apply</button></div>{couponMessage && <p className={`mb-3 text-xs ${discount ? "text-green-700" : "text-red-600"}`}>{couponMessage}</p>}
      <div className="space-y-2 text-sm"><div className="flex justify-between text-[#81776e]"><span>Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between text-[#81776e]"><span>Delivery</span><span>{money(deliveryFee)}</span></div>{discount > 0 && <div className="flex justify-between text-green-700"><span>Coupon savings</span><span>−{money(discount)}</span></div>}<div className="flex justify-between border-t border-[#eee5dc] pt-2 font-extrabold"><span>Total</span><span>{money(total)}</span></div></div>
      {error && <p className="mt-3 rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</p>}
      <button disabled={busy || cart.length === 0} onClick={placeOrder} className="btn-primary mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-bold">{busy && <LoaderCircle className="spin" size={17} />}{busy ? "Getting things ready..." : `Place order · ${money(total)}`}</button>
      <p className="mt-2 text-center text-[10px] text-[#a1988f]">By placing your order, you agree to our terms.</p>
    </aside>
  </div></Modal>;
}

function Dashboard({ user, notify, signOut, onHome }) {
  const [tab, setTab] = useState(user?.role === "customer" ? "orders" : "overview");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);
  const refreshData = () => setRefresh((value) => value + 1);
  const endpoint = user?.role === "admin"
    ? ({ overview: "/admin/stats", restaurants: "/admin/restaurants", orders: "/admin/orders", users: "/admin/users", categories: "/admin/categories", coupons: "/admin/coupons" }[tab] || "/admin/stats")
    : user?.role === "restaurant_owner"
      ? ({ overview: "/owner/dashboard", restaurant: "/owner/restaurant", menu: "/owner/foods", orders: "/owner/orders" }[tab] || "/owner/dashboard")
      : ({ orders: "/orders/mine", addresses: "/addresses" }[tab] || "/orders/mine");
  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    api(endpoint).then((result) => { if (active) setData(result); }).catch((err) => { if (active) setError(err.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [endpoint, refresh]);
  const mutate = async (path, method, body, success) => {
    try { await api(path, { method, ...(body ? { body: JSON.stringify(body) } : {}) }); notify(success); refreshData(); }
    catch (err) { notify(err.message, "error"); }
  };
  const nav = user?.role === "admin"
    ? [["overview", "Overview", LayoutDashboard], ["restaurants", "Restaurants", Store], ["orders", "All orders", ClipboardList], ["users", "Customers", Users], ["categories", "Categories", Utensils], ["coupons", "Offers", Tag]]
    : user?.role === "restaurant_owner"
      ? [["overview", "Overview", LayoutDashboard], ["restaurant", "My restaurant", Store], ["menu", "Menu", Utensils], ["orders", "Orders", ClipboardList]]
      : [["orders", "My orders", ClipboardList], ["addresses", "Addresses", MapPin]];
  return <main className="shell min-h-[72vh] py-8 sm:py-10">
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div><button onClick={onHome} className="mb-3 flex items-center gap-1 text-xs font-bold text-[#8b8178] hover:text-[#e45627]"><ArrowLeft size={14} /> Back to home</button><p className="text-xs font-bold uppercase tracking-[.17em] text-[#f15a24]">{user?.role === "admin" ? "ADMIN CONTROL CENTER" : user?.role === "restaurant_owner" ? "YOUR RESTAURANT, YOUR WAY" : "YOUR BITE EXPRESS"}</p><h1 className="serif mt-1 text-3xl font-extrabold tracking-tight">{user?.role === "admin" ? "A look at the big picture." : user?.role === "restaurant_owner" ? `Good to see you, ${user.name.split(" ")[0]}.` : `Hey, ${user.name.split(" ")[0]}!`}</h1></div><button onClick={signOut} className="flex items-center gap-2 rounded-xl border border-[#eee5dc] bg-white px-4 py-2.5 text-sm font-bold text-[#766c63] hover:text-[#e45627]"><LogOut size={16} /> Sign out</button></div>
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <nav className="flex gap-2 overflow-x-auto lg:block lg:space-y-1">{nav.map(([key, label, Icon]) => <button key={key} onClick={() => setTab(key)} className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold lg:w-full ${tab === key ? "bg-[#f15a24] text-white shadow-md shadow-orange-200/50" : "text-[#756b63] hover:bg-white"}`}><Icon size={17} />{label}{key === "orders" && user?.role === "customer" && data?.length > 0 && <span className="ml-auto rounded-full bg-white/20 px-2 py-0.5 text-[10px]">{data.length}</span>}</button>)}</nav>
      <section className="min-w-0">
        {loading ? <div className="card flex min-h-56 items-center justify-center gap-3 text-sm text-[#837970]"><LoaderCircle className="spin text-[#f15a24]" size={20} />Loading your dashboard...</div> : error ? <ErrorPanel message={error} retry={refreshData} /> :
          user?.role === "customer" ? <CustomerPanel tab={tab} data={data || []} mutate={mutate} notify={notify} refresh={refreshData} />
            : user?.role === "restaurant_owner" ? <OwnerPanel tab={tab} data={data} mutate={mutate} notify={notify} refresh={refreshData} />
              : <AdminPanel tab={tab} data={data} mutate={mutate} refresh={refreshData} />}
      </section>
    </div>
  </main>;
}

function CustomerPanel({ tab, data, mutate, notify, refresh }) {
  const [review, setReview] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [addingAddress, setAddingAddress] = useState(false);
  useEffect(() => { if (tab === "addresses") setAddresses(data); }, [tab, data]);
  const saveReview = async (event) => {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget).entries());
    try { await api(`/orders/${review}/reviews`, { method: "POST", body: JSON.stringify({ ...form, rating: Number(form.rating) }) }); notify("Thanks for sharing the love!"); setReview(null); refresh(); }
    catch (error) { notify(error.message, "error"); }
  };
  const addAddress = async (event) => {
    event.preventDefault();
    try { const address = await api("/addresses", { method: "POST", body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget).entries())) }); setAddresses((old) => [address, ...old]); setAddingAddress(false); notify("Address added."); }
    catch (error) { notify(error.message, "error"); }
  };
  if (tab === "addresses") return <div className="card p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="serif text-xl font-extrabold">Your delivery spots</h2><p className="mt-1 text-sm text-[#8b8178]">A good meal, wherever you call home.</p></div><button onClick={() => setAddingAddress(!addingAddress)} className="btn-primary flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-bold"><Plus size={15} />Add</button></div>
    {addingAddress && <form onSubmit={addAddress} className="my-5 grid grid-cols-2 gap-3 rounded-xl bg-[#fff7f1] p-4"><input className="field col-span-2" name="label" placeholder="Label (Home, Work...)" /><input className="field col-span-2" name="addressLine" required placeholder="Street address" /><input className="field" name="city" required placeholder="City" /><input className="field" name="postalCode" required placeholder="PIN code" /><input className="field col-span-2" name="phone" type="tel" required placeholder="Contact number" /><button className="btn-primary col-span-2 rounded-lg py-2.5 text-sm font-bold">Save address</button></form>}
    {addresses.length ? <div className="mt-5 grid gap-3 sm:grid-cols-2">{addresses.map((address) => <div key={address._id} className="rounded-xl border border-[#eee5dc] bg-white p-4"><div className="flex justify-between"><span className="flex items-center gap-2 font-bold"><MapPin size={16} className="text-[#f15a24]" />{address.label}</span><button aria-label="Delete address" onClick={async () => { try { await api(`/addresses/${address._id}`, { method: "DELETE" }); setAddresses((items) => items.filter((item) => item._id !== address._id)); notify("Address removed."); } catch (e) { notify(e.message, "error"); } }} className="text-[#a49a90] hover:text-red-600"><Trash2 size={15} /></button></div><p className="mt-2 text-sm leading-6 text-[#82786f]">{address.addressLine}, {address.city}, {address.postalCode}</p><p className="mt-1 text-xs text-[#9b9188]">{address.phone}</p></div>)}</div> : <EmptyState title="No saved addresses yet" text="Add a delivery spot and your next meal is one tap closer." />}</div>;
  return <div className="space-y-4"><div className="card p-5 sm:p-6"><div className="flex items-center justify-between"><div><h2 className="serif text-xl font-extrabold">Your recent orders</h2><p className="mt-1 text-sm text-[#8b8178]">Every delicious chapter, all in one place.</p></div><PackageCheck className="text-[#f15a24]" /></div></div>
    {data.length ? data.map((order) => <article key={order._id} className="card p-4 sm:p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex items-center gap-3"><img src={order.restaurant?.image || foodImage("photo-1517248135467-4c7edcad34c4", 200)} alt="" className="h-14 w-14 rounded-xl object-cover" /><div><h3 className="font-extrabold">{order.restaurant?.name || "Your restaurant"}</h3><p className="mt-0.5 text-xs text-[#91877e]">{new Date(order.createdAt).toLocaleString()} · #{order._id.slice(-6).toUpperCase()}</p></div></div><div className="text-right"><b>{money(order.total)}</b><span className={`mt-1 block text-xs font-bold ${order.status === "Delivered" ? "text-green-700" : order.status === "Cancelled" ? "text-red-600" : "text-[#e45627]"}`}>{order.status}</span></div></div>
      <div className="mt-4 border-t border-[#eee7df] pt-3 text-sm text-[#746b63]">{order.items.map((item) => `${item.quantity} × ${item.name}`).join(" · ")}</div>{order.status !== "Cancelled" && <StatusTrack status={order.status} />}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#eee7df] pt-3 text-xs text-[#8d837a]"><span>{order.paymentMethod === "cod" ? "Cash on delivery" : "Paid online"} · {order.paymentStatus}</span>{order.status === "Delivered" && <button onClick={() => setReview(order._id)} className="rounded-lg bg-[#fff0e5] px-3 py-2 font-bold text-[#e45627]">Rate your meal <Star className="ml-1 inline" size={13} /></button>}</div>
    </article>) : <EmptyState title="Your next favorite is out there" text="When you place an order, you can follow every tasty step right here." />}
    {review && <Modal title="Tell us how it was" onClose={() => setReview(null)}><form onSubmit={saveReview} className="space-y-4"><label className="block text-sm font-semibold">Your rating<select className="field mt-1.5" name="rating" defaultValue="5"><option value="5">★★★★★ — Loved it!</option><option value="4">★★★★☆ — Really good</option><option value="3">★★★☆☆ — It was okay</option><option value="2">★★☆☆☆ — Could be better</option><option value="1">★☆☆☆☆ — Not for me</option></select></label><label className="block text-sm font-semibold">A few words <span className="font-normal text-[#9a9188]">(optional)</span><textarea name="comment" maxLength="600" className="field mt-1.5" rows="3" placeholder="What did you enjoy?" /></label><button className="btn-primary w-full rounded-xl py-3 font-bold">Share your review</button></form></Modal>}
  </div>;
}

function OwnerPanel({ tab, data, mutate, notify, refresh }) {
  const [foods, setFoods] = useState([]);
  const [orders, setOrders] = useState([]);
  const [restaurant, setRestaurant] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [foodForm, setFoodForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [fileError, setFileError] = useState("");
  useEffect(() => { if (tab === "menu") setFoods(data || []); if (tab === "orders") setOrders(data || []); if (tab === "restaurant") setRestaurant(data); }, [tab, data]);
  const upload = async (file) => {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 4 * 1024 * 1024) return setFileError("Choose a PNG, JPEG or WebP image smaller than 4 MB.");
    setUploading(true); setFileError("");
    try {
      const base64 = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error("Could not read the selected image.")); reader.readAsDataURL(file); });
      const result = await api("/uploads/image", { method: "POST", body: JSON.stringify({ image: base64 }) }); return result.url;
    } catch (error) { setFileError(error.message); return null; } finally { setUploading(false); }
  };
  const submitRestaurant = async (event) => {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form).entries());
    try {
      const image = values.imageFile?.size ? await upload(values.imageFile) : null;
      if (values.imageFile?.size && !image) return;
      const payload = { ...values, image: image || values.image || undefined, cuisine: values.cuisine.split(",").map((item) => item.trim()).filter(Boolean), deliveryFee: Number(values.deliveryFee) || 0 };
      if (restaurant?.isApproved) payload.isOpen = values.isOpen === "on";
      delete payload.imageFile;
      const result = restaurant?._id ? await api("/owner/restaurant", { method: "PATCH", body: JSON.stringify(payload) }) : await api("/owner/restaurant", { method: "POST", body: JSON.stringify(payload) });
      setRestaurant(result); notify(restaurant ? "Restaurant profile updated." : "Restaurant submitted for approval."); refresh();
    } catch (error) { notify(error.message, "error"); }
  };
  const submitFood = async (event) => {
    event.preventDefault(); const form = event.currentTarget; const formData = new FormData(form); const values = Object.fromEntries(formData.entries());
    const file = formData.get("imageFile"); let image = values.image;
    if (file?.size) { image = await upload(file); if (!image) return; }
    const payload = { name: values.name, description: values.description, category: values.category, price: Number(values.price), image, isVeg: values.isVeg === "true", isAvailable: true };
    try { if (editing) await api(`/owner/foods/${editing._id}`, { method: "PATCH", body: JSON.stringify(payload) }); else await api("/owner/foods", { method: "POST", body: JSON.stringify(payload) }); setFoodForm(false); setEditing(null); notify(editing ? "Menu item updated." : "Menu item added."); refresh(); }
    catch (error) { notify(error.message, "error"); }
  };
  if (tab === "overview") return <div><div className="mb-5"><h2 className="serif text-xl font-extrabold">A little dashboard magic</h2><p className="mt-1 text-sm text-[#8b8178]">Here’s how your kitchen is doing.</p></div>{data?.restaurant === null ? null : null}
    <div className="grid gap-3 sm:grid-cols-3">{[["Total sales", money(data?.revenue), CreditCard], ["Orders received", data?.orders ?? 0, ClipboardList], ["In the kitchen", data?.pending ?? 0, CookingPot]].map(([label, value, Icon]) => <div key={label} className="card p-5"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0e5] text-[#e45627]"><Icon size={19} /></span><p className="mt-4 text-sm text-[#8b8178]">{label}</p><p className="serif mt-1 text-2xl font-extrabold">{value}</p></div>)}</div>
    {data?.topItems?.length > 0 && <div className="card mt-5 p-5"><h3 className="serif font-extrabold">Guest favorites</h3><div className="mt-3 space-y-3">{data.topItems.map(([name, count], i) => <div key={name} className="flex items-center gap-3 text-sm"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#fff0e5] text-xs font-bold text-[#e45627]">{i + 1}</span><b className="flex-1">{name}</b><span className="text-[#91877e]">{count} ordered</span></div>)}</div></div>}
    <div className="mt-5 rounded-2xl border border-[#f1d6c6] bg-[#fff3eb] p-4 text-sm text-[#745a4b]"><b>Want to update your kitchen?</b><p className="mt-1">Update your restaurant details, menu and availability any time from the tabs above.</p></div>
  </div>;
  if (tab === "restaurant") return <div className="card p-5 sm:p-6"><div className="mb-5"><h2 className="serif text-xl font-extrabold">{restaurant ? "Your restaurant profile" : "Tell us about your restaurant"}</h2><p className="mt-1 text-sm text-[#8b8178]">{restaurant?.isApproved ? "Your restaurant is live and ready to welcome orders." : "Submit your details for admin approval before customers can find you."}</p>{restaurant && <span className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-bold ${restaurant.isApproved ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{restaurant.isApproved ? "Approved" : "Pending approval"}</span>}</div>
    <form onSubmit={submitRestaurant} className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-semibold">Restaurant name<input name="name" required defaultValue={restaurant?.name} className="field mt-1.5" placeholder="The Cozy Kitchen" /></label><label className="text-sm font-semibold">Cuisine <span className="font-normal text-[#968c82]">(comma-separated)</span><input name="cuisine" defaultValue={restaurant?.cuisine?.join(", ")} className="field mt-1.5" placeholder="Indian, Biryani" /></label><label className="text-sm font-semibold sm:col-span-2">Restaurant address<input name="address" required defaultValue={restaurant?.address} className="field mt-1.5" placeholder="Street, neighborhood, city" /></label><label className="text-sm font-semibold">Delivery fee (₹)<input name="deliveryFee" type="number" min="0" defaultValue={restaurant?.deliveryFee ?? 0} className="field mt-1.5" /></label><label className="text-sm font-semibold">Delivery time<input name="deliveryTime" defaultValue={restaurant?.deliveryTime || "25–35 min"} className="field mt-1.5" /></label><label className="text-sm font-semibold sm:col-span-2">A little about you<textarea name="description" rows="3" defaultValue={restaurant?.description} className="field mt-1.5" placeholder="What makes your food special?" /></label><label className="text-sm font-semibold sm:col-span-2">Restaurant cover image<input name="imageFile" type="file" accept="image/png,image/jpeg,image/webp" className="field mt-1.5 text-sm" /><span className="mt-1 block text-xs font-normal text-[#978d83]">PNG, JPEG or WebP up to 4 MB. Cloudinary settings required for uploads.</span></label>{fileError && <p className="text-sm text-red-600 sm:col-span-2">{fileError}</p>}
      {restaurant?.isApproved && <label className="flex items-center gap-2 text-sm font-semibold sm:col-span-2"><input name="isOpen" type="checkbox" defaultChecked={restaurant.isOpen} className="accent-[#f15a24]" /> Accepting new orders</label>}
      <button disabled={uploading} className="btn-primary flex items-center justify-center gap-2 rounded-xl py-3 font-bold sm:col-span-2">{uploading && <LoaderCircle className="spin" size={17} />}{restaurant ? "Save restaurant details" : "Submit for approval"}</button></form>
  </div>;
  if (tab === "menu") return <div><div className="card mb-4 flex flex-wrap items-center justify-between gap-3 p-5"><div><h2 className="serif text-xl font-extrabold">Your delicious menu</h2><p className="mt-1 text-sm text-[#8b8178]">Keep the menu fresh and let guests know what’s available.</p></div><button onClick={() => { setEditing(null); setFoodForm(true); }} className="btn-primary flex items-center gap-1 rounded-lg px-3.5 py-2.5 text-sm font-bold"><Plus size={16} />New dish</button></div>
    {!foods.length ? <EmptyState title="A blank menu is a fresh start" text="Add your first dish and let hungry neighbors find you." action="Add a dish" onClick={() => setFoodForm(true)} /> : <div className="space-y-3">{foods.map((food) => <article key={food._id} className="card flex items-center gap-3 p-3 sm:gap-4 sm:p-4"><img src={food.image || foodImage("photo-1546069901-ba9599a7e63c", 200)} alt="" className="h-16 w-16 rounded-xl object-cover" /><div className="min-w-0 flex-1"><h3 className="truncate font-bold">{food.name}</h3><p className="mt-1 truncate text-xs text-[#91877e]">{food.category} · {money(food.price)}</p><span className={`mt-1 inline-block text-[10px] font-bold ${food.isAvailable ? "text-green-700" : "text-[#988e84]"}`}>{food.isAvailable ? "Available" : "Sold out"}</span></div><button onClick={() => mutate(`/owner/foods/${food._id}`, "PATCH", { isAvailable: !food.isAvailable }, food.isAvailable ? "Marked unavailable." : "Back on the menu!")} className="rounded-lg bg-[#fff3eb] px-2.5 py-2 text-xs font-bold text-[#e45627]">{food.isAvailable ? "Pause" : "Restore"}</button><button onClick={() => { setEditing(food); setFoodForm(true); }} className="rounded-lg border border-[#eee5dc] p-2 text-xs font-bold hover:bg-[#fff3eb]">Edit</button><button aria-label={`Delete ${food.name}`} onClick={() => window.confirm(`Remove ${food.name} from the menu?`) && mutate(`/owner/foods/${food._id}`, "DELETE", null, "Menu item removed.")} className="rounded-lg p-2 text-[#a49a90] hover:text-red-600"><Trash2 size={16} /></button></article>)}</div>}
    {foodForm && <Modal title={editing ? "Give this dish a refresh" : "Add a new favorite"} onClose={() => { setFoodForm(false); setEditing(null); }}><form onSubmit={submitFood} className="space-y-3"><label className="block text-sm font-semibold">Dish name<input name="name" required defaultValue={editing?.name} className="field mt-1.5" placeholder="Paneer tikka masala" /></label><label className="block text-sm font-semibold">Category<input name="category" required defaultValue={editing?.category} className="field mt-1.5" placeholder="Indian meals, Pizza..." /></label><label className="block text-sm font-semibold">Price (₹)<input name="price" type="number" min="1" step="1" required defaultValue={editing?.price} className="field mt-1.5" /></label><label className="block text-sm font-semibold">Description<textarea name="description" rows="2" defaultValue={editing?.description} className="field mt-1.5" placeholder="The delicious details..." /></label><label className="block text-sm font-semibold">Image URL <span className="font-normal text-[#948a80]">(optional)</span><input name="image" type="url" defaultValue={editing?.image} className="field mt-1.5" placeholder="https://..." /></label><label className="block text-sm font-semibold">Or upload an image<input name="imageFile" type="file" accept="image/png,image/jpeg,image/webp" className="field mt-1.5 text-sm" /></label><label className="flex items-center gap-2 text-sm font-semibold"><input name="isVeg" type="checkbox" value="true" defaultChecked={editing ? editing.isVeg : true} className="accent-[#f15a24]" /> Vegetarian</label>{fileError && <p className="text-sm text-red-600">{fileError}</p>}<button disabled={uploading} className="btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 font-bold">{uploading && <LoaderCircle className="spin" size={16} />}{editing ? "Save changes" : "Add to menu"}</button></form></Modal>}
  </div>;
  return <div><div className="card mb-4 p-5"><h2 className="serif text-xl font-extrabold">Your incoming orders</h2><p className="mt-1 text-sm text-[#8b8178]">Keep the good things moving.</p></div>
    {orders.length ? <div className="space-y-3">{orders.map((order) => <article key={order._id} className="card p-4 sm:p-5"><div className="flex flex-wrap justify-between gap-3"><div><h3 className="font-extrabold">{order.customer?.name || "Customer"} <span className="font-normal text-[#90867e]">· #{order._id.slice(-6).toUpperCase()}</span></h3><p className="mt-1 text-xs text-[#8c8279]">{new Date(order.createdAt).toLocaleString()} · {order.customer?.phone || "No phone provided"}</p></div><div className="text-right"><b>{money(order.total)}</b><span className="mt-1 block text-xs text-[#8b8178]">{order.paymentMethod.toUpperCase()} · {order.paymentStatus}</span></div></div><p className="mt-3 text-sm text-[#746b63]">{order.items.map((item) => `${item.quantity} × ${item.name}`).join(" · ")}</p><p className="mt-2 rounded-lg bg-[#fff7f1] p-2.5 text-xs text-[#786d64]"><MapPin className="mr-1 inline" size={13} />{order.deliveryAddress}</p><div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee7df] pt-3"><span className="text-sm font-bold text-[#e45627]">{order.status}</span><select aria-label="Update order status" value={order.status} onChange={(e) => mutate(`/owner/orders/${order._id}`, "PATCH", { status: e.target.value }, "Order status updated.")} className="rounded-lg border border-[#eee5dc] bg-white px-3 py-2 text-sm font-semibold outline-none"><option value={order.status}>{order.status}</option>{steps.filter((step) => steps.indexOf(step) > steps.indexOf(order.status)).map((step) => <option key={step} value={step}>{step}</option>)}</select></div></article>)}</div> : <EmptyState title="No orders yet" text="When customers find your food, their orders will show up here." />}
  </div>;
}

function AdminPanel({ tab, data, mutate, refresh }) {
  if (tab === "overview") return <div><div className="mb-5"><h2 className="serif text-xl font-extrabold">The big picture</h2><p className="mt-1 text-sm text-[#8b8178]">A little pulse check across Bite Express.</p></div><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Platform revenue", money(data?.revenue), CreditCard], ["Total orders", data?.orders ?? 0, ClipboardList], ["Customers", data?.customers ?? 0, Users], ["Restaurants", data?.restaurants ?? 0, Store]].map(([label, value, Icon]) => <div key={label} className="card p-5"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fff0e5] text-[#e45627]"><Icon size={19} /></span><p className="mt-4 text-sm text-[#8b8178]">{label}</p><p className="serif mt-1 text-2xl font-extrabold">{value}</p></div>)}</div><div className="mt-5 rounded-2xl border border-[#f1d6c6] bg-[#fff3eb] p-4 text-sm text-[#745a4b]"><b>{data?.pendingRestaurants || 0} restaurant{data?.pendingRestaurants === 1 ? "" : "s"} waiting for a look</b><p className="mt-1">Open the restaurants tab to review and approve new partners.</p></div></div>;
  if (tab === "restaurants") return <div><div className="card mb-4 p-5"><h2 className="serif text-xl font-extrabold">Restaurant partners</h2><p className="mt-1 text-sm text-[#8b8178]">Review new applicants and keep your marketplace up to date.</p></div>{data?.length ? <div className="space-y-3">{data.map((r) => <div key={r._id} className="card flex flex-wrap items-center gap-3 p-4"><img src={r.image || foodImage("photo-1517248135467-4c7edcad34c4", 200)} alt="" className="h-14 w-14 rounded-xl object-cover" /><div className="min-w-0 flex-1"><h3 className="truncate font-bold">{r.name}</h3><p className="truncate text-xs text-[#8c8279]">{r.owner?.name} · {r.owner?.email}</p><p className="mt-1 text-xs text-[#a0978d]">{r.address}</p></div><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${r.isApproved ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}`}>{r.isApproved ? "Approved" : "Pending"}</span><button onClick={() => mutate(`/admin/restaurants/${r._id}`, "PATCH", { isApproved: !r.isApproved }, r.isApproved ? "Restaurant approval removed." : "Restaurant approved and listed.")} className="rounded-lg bg-[#fff0e5] px-3 py-2 text-xs font-bold text-[#e45627]">{r.isApproved ? "Unapprove" : "Approve"}</button></div>)}</div> : <EmptyState title="No restaurants yet" text="New restaurant partners will appear here." />}</div>;
  if (tab === "orders") return <div><div className="card mb-4 p-5"><h2 className="serif text-xl font-extrabold">Marketplace orders</h2><p className="mt-1 text-sm text-[#8b8178]">Recent customer orders across all restaurants.</p></div>{data?.length ? <div className="space-y-3">{data.map((order) => <div key={order._id} className="card flex flex-wrap justify-between gap-3 p-4"><div><b>{order.restaurant?.name || "Restaurant"} · {order.customer?.name || "Customer"}</b><p className="mt-1 text-xs text-[#8c8279]">#{order._id.slice(-6).toUpperCase()} · {new Date(order.createdAt).toLocaleString()}</p><p className="mt-2 text-sm text-[#746b63]">{order.items.map((item) => `${item.quantity} × ${item.name}`).join(" · ")}</p></div><div className="flex items-center gap-3"><div className="text-right"><b>{money(order.total)}</b><span className="mt-1 block text-xs font-bold text-[#e45627]">{order.status}</span></div><select aria-label="Update order status" value={order.status} onChange={(e) => mutate(`/admin/orders/${order._id}`, "PATCH", { status: e.target.value }, "Order status updated.")} className="max-w-40 rounded-lg border border-[#eee5dc] bg-white px-2 py-2 text-xs font-semibold outline-none"><option value={order.status}>{order.status}</option>{[...steps, "Cancelled"].filter((status) => status !== order.status).map((status) => <option key={status} value={status}>{status}</option>)}</select></div></div>)}</div> : <EmptyState title="No orders in the system" text="Once hungry customers check out, you’ll find orders here." />}</div>;
  if (tab === "users") return <div><div className="card mb-4 p-5"><h2 className="serif text-xl font-extrabold">People at the table</h2><p className="mt-1 text-sm text-[#8b8178]">Customer and restaurant partner accounts.</p></div>{data?.length ? <div className="overflow-x-auto rounded-2xl border border-[#eee5dc] bg-white"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b border-[#eee5dc] bg-[#fff8f2] text-xs uppercase text-[#958b82]"><tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Status</th><th className="p-4">Manage</th></tr></thead><tbody>{data.map((account) => <tr key={account._id} className="border-b border-[#f1ebe4] last:border-0"><td className="p-4 font-bold">{account.name}</td><td className="p-4 text-[#756b63]">{account.email}</td><td className="p-4">{account.role.replace("_", " ")}</td><td className="p-4">{account.isDisabled ? "Disabled" : "Active"}</td><td className="p-4">{account.role !== "admin" && <button onClick={() => mutate(`/admin/users/${account._id}`, "PATCH", { isDisabled: !account.isDisabled }, account.isDisabled ? "Account restored." : "Account disabled.")} className="font-bold text-[#e45627]">{account.isDisabled ? "Restore" : "Disable"}</button>}</td></tr>)}</tbody></table></div> : <EmptyState title="No accounts yet" text="Customer and restaurant accounts will appear here." />}</div>;
  if (tab === "categories") return <div className="card p-5 sm:p-6"><h2 className="serif text-xl font-extrabold">Food categories</h2><p className="mt-1 text-sm text-[#8b8178]">Shape the categories customers explore.</p><form onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const values = Object.fromEntries(new FormData(form).entries()); try { await api("/admin/categories", { method: "POST", body: JSON.stringify(values) }); form.reset(); refresh(); } catch (error) { window.alert(error.message); } }} className="mt-4 flex gap-2"><input name="name" required className="field" placeholder="Add a category, e.g. Street food" /><button className="btn-primary shrink-0 rounded-xl px-4 font-bold">Add</button></form><div className="mt-5 flex flex-wrap gap-2">{data?.map((category) => <span key={category._id} className="flex items-center gap-2 rounded-full border border-[#eee5dc] bg-white px-3 py-2 text-sm font-semibold">{category.name}<button aria-label={`Remove ${category.name}`} onClick={() => window.confirm(`Remove ${category.name}?`) && mutate(`/admin/categories/${category._id}`, "DELETE", null, "Category removed.")} className="text-[#a49a90] hover:text-red-600"><X size={14} /></button></span>)}</div></div>;
  return <AdminCoupons data={data || []} mutate={mutate} refresh={refresh} />;
}

function AdminCoupons({ data, mutate, refresh }) {
  const [error, setError] = useState("");
  const submit = async (event) => {
    event.preventDefault(); const form = event.currentTarget; const values = Object.fromEntries(new FormData(form).entries());
    try { await api("/admin/coupons", { method: "POST", body: JSON.stringify(values) }); form.reset(); setError(""); refresh(); }
    catch (err) { setError(err.message); }
  };
  return <div className="space-y-4"><div className="card p-5 sm:p-6"><h2 className="serif text-xl font-extrabold">Little treats & offers</h2><p className="mt-1 text-sm text-[#8b8178]">Create discount codes and manage active promotions.</p><form onSubmit={submit} className="mt-5 grid gap-3 sm:grid-cols-2"><input name="code" required className="field" placeholder="Coupon code (e.g. WELCOME)" /><input name="description" className="field" placeholder="Description (optional)" /><select name="discountType" className="field"><option value="percentage">Percentage discount</option><option value="fixed">Fixed amount off</option></select><input name="discountValue" type="number" min="1" required className="field" placeholder="Discount amount / percent" /><input name="minOrder" type="number" min="0" className="field" placeholder="Minimum order (₹)" /><input name="maxDiscount" type="number" min="1" className="field" placeholder="Maximum discount (₹)" /><input name="expiresAt" type="date" className="field" /><button className="btn-primary rounded-xl py-3 font-bold sm:col-span-2">Create coupon</button>{error && <p className="text-sm text-red-600 sm:col-span-2">{error}</p>}</form></div>
    {data.map((coupon) => <div key={coupon._id} className="card flex flex-wrap items-center justify-between gap-3 p-4"><div><b className="font-extrabold tracking-wider">{coupon.code}</b><p className="mt-1 text-xs text-[#8c8279]">{coupon.description || `${coupon.discountValue}${coupon.discountType === "percentage" ? "%" : "₹"} off`} · Min. order {money(coupon.minOrder)}</p></div><div className="flex items-center gap-3"><span className={`rounded-full px-2.5 py-1 text-xs font-bold ${coupon.isActive ? "bg-green-50 text-green-700" : "bg-[#f2efec] text-[#888078]"}`}>{coupon.isActive ? "Active" : "Inactive"}</span><button onClick={() => mutate(`/admin/coupons/${coupon._id}`, "PATCH", { isActive: !coupon.isActive }, coupon.isActive ? "Coupon deactivated." : "Coupon activated.")} className="rounded-lg bg-[#fff0e5] px-3 py-2 text-xs font-bold text-[#e45627]">{coupon.isActive ? "Deactivate" : "Activate"}</button></div></div>)}
  </div>;
}

export default App;
