"use client";
import Link from "next/link";
import Brand from "./Brand";
import Torus from "./torus/Torus";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef,
  useCallback,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  ArrowUpRight,
  Search,
  UserRound,
  ShoppingBag,
  Menu,
  X,
  ChevronDown,
  MapPin,
  Heart,
  Users,
  Package,
  Leaf,
  Zap,
  House,
  Compass,
  Check,
  Plus,
  Clock,
  CalendarDays,
  SlidersHorizontal,
  ArrowLeft,
  CheckCircle2,
  Printer,
  LogOut,
  ShieldCheck,
  Flag,
  Music,
  LoaderCircle,
  Sparkles,
} from "lucide-react";
import type { Activity, AppState, Cart, Crew, Booking } from "@/lib/types";
import {
  categories,
  money,
  dateLabel,
  pricing,
  blankCart,
} from "@/lib/catalog";
import { brusselsInput } from "@/lib/time";
import {
  nextBrusselsMidnight,
  resolveSeason,
  seasonalActivities,
  seasons,
  type SeasonId,
  type SeasonMode,
} from "@/lib/seasons";
type Context = {
  state: AppState;
  cart: Cart;
  setCart: (cart: Cart) => void;
  act: (action: string, input?: unknown) => Promise<unknown>;
  notify: (message: string) => void;
  busy: boolean;
  openCart: () => void;
  seasonMode: SeasonMode;
  setSeasonMode: (mode: SeasonMode) => void;
  seasonId: SeasonId;
};
const AppContext = createContext<Context>(null!);
export const useApp = () => useContext(AppContext);
const asset = (name: string) =>
  "/assets/" + name + (name === "hero" ? ".avif" : ".webp");
const activityImageAlt = (activity: Activity) =>
  ({
    pottery: "Hands shaping clay on a pottery wheel",
    dance: "Dancers practising contemporary movement in a studio",
    pasta: "Hands rolling fresh pasta dough beside a pasta machine",
    painting: "Colourful paintbrushes coated with paint",
    crochet: "Hands crocheting with yarn and a hook",
    guitar: "Hands playing an acoustic guitar",
    yoga: "Person practising yoga outdoors",
    walk: "Woodland path for a nature walk",
    photography: "Camera beside printed photographs",
    bouldering: "People bouldering on low indoor climbing walls",
    coding: "People working together at a laptop",
    boardgames: "Board game pieces on a table",
  })[activity.id] || `${activity.hobby} activity photo`;
function Arrow({
  diagonal = false,
  size = 18,
}: {
  diagonal?: boolean;
  size?: number;
}) {
  return diagonal ? <ArrowUpRight size={size} /> : <ArrowRight size={size} />;
}
function ButtonLink({
  href,
  children,
  variant = "orange",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: string;
  className?: string;
}) {
  return (
    <Link className={`button ${variant} ${className}`} href={href}>
      {children}
    </Link>
  );
}
function Modal({
  title,
  children,
  onClose,
  className = "",
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(
    typeof document !== "undefined"
      ? (document.activeElement as HTMLElement)
      : null,
  );
  useEffect(() => {
    const dialog = ref.current!;
    const trigger = returnFocus.current;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = "";
      requestAnimationFrame(() => {
        if (trigger?.isConnected) trigger.focus();
      });
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-head">
        <h2>{title}</h2>
        <button
          className="icon-button"
          aria-label="Close dialog"
          onClick={onClose}
        >
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export default function Hobly({
  initial,
  initialSeason,
}: {
  initial: AppState;
  initialSeason: { mode: SeasonMode; id: SeasonId; preview?: SeasonId };
}) {
  const [state, setState] = useState(initial);
  const revision = useRef(0);
  const [cart, setCartValue] = useState<Cart>(blankCart);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [seasonMode, updateSeasonMode] = useState(initialSeason.mode);
  const [seasonNow, setSeasonNow] = useState(() => new Date());
  const [seasonId, setSeasonId] = useState(initialSeason.id);
  const pathname = usePathname();
  const router = useRouter();
  const setSeasonMode = useCallback(
    (mode: SeasonMode) => {
      updateSeasonMode(mode);
      document.cookie = `hobly-season-mode=${mode}; Path=/; Max-Age=31536000; SameSite=Lax`;
      setSeasonNow(new Date());
      router.refresh();
    },
    [router],
  );
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const notify = useCallback((message: string) => {
    setToast(message);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(""), 5000);
  }, []);
  const setCart = useCallback((c: Cart) => {
    setCartValue(c);
    localStorage.setItem("hobly-cart", JSON.stringify(c));
  }, []);
  useEffect(() => {
    try {
      const c = localStorage.getItem("hobly-cart");
      if (c) setCartValue(JSON.parse(c));
    } catch {
      localStorage.removeItem("hobly-cart");
    }
    if ("serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  useEffect(() => {
    setDrawer(false);
  }, [pathname]);
  useEffect(() => {
    updateSeasonMode(initialSeason.mode);
  }, [initialSeason.mode]);
  useEffect(() => {
    setSeasonId(resolveSeason(seasonNow, seasonMode, initialSeason.preview));
  }, [seasonNow, seasonMode, initialSeason.preview]);
  useEffect(() => {
    if (pathname !== "/") return;
    let timerId: ReturnType<typeof setTimeout>;
    const update = () => {
      const now = new Date();
      setSeasonNow(now);
      clearTimeout(timerId);
      timerId = setTimeout(
        update,
        Math.max(1000, nextBrusselsMidnight(now) - now.getTime() + 100),
      );
    };
    const visible = () => {
      if (!document.hidden) update();
    };
    update();
    document.addEventListener("visibilitychange", visible);
    return () => {
      clearTimeout(timerId);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [pathname]);
  useEffect(() => {
    if (!initial.demo) return;
    const controller = new AbortController();
    const version = revision.current;
    void fetch("/api/state", { cache: "no-store", signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && !controller.signal.aborted && version === revision.current)
          setState(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [pathname, initial.demo]);
  async function act(action: string, input: unknown = {}) {
    const version = ++revision.current;
    setBusy(true);
    try {
      const res = await fetch("/api/action", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, input }),
      });
      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.error || "Something went wrong. Please try again.",
        );
      if (version === revision.current) setState(data.state);
      return data.value;
    } catch (e) {
      const message = navigator.onLine
        ? (e as Error).message
        : "You’re offline. Reconnect to save your changes.";
      notify(message);
      throw new Error(message);
    } finally {
      setBusy(false);
    }
  }
  const page = pathname.split("/").filter(Boolean);
  const root = page[0] || "";
  let content: ReactNode;
  if (!root) content = <Home />;
  else if (root === "discover" || root === "search")
    content = <Discover category={page[1]} />;
  else if (root === "activities") content = <ActivityPage slug={page[1]} />;
  else if (root === "bundles")
    content = page[1] === "build" ? <BundleBuilder /> : <Bundles />;
  else if (root === "crews")
    content =
      page[1] === "create" ? (
        <CrewCreate />
      ) : page[1] ? (
        <CrewDetail id={page[1]} />
      ) : (
        <Crews />
      );
  else if (root === "checkout") content = <Checkout />;
  else if (root === "bookings") content = <Bookings />;
  else if (root === "favorites") content = <Discover favorites />;
  else if (root === "login" || root === "register")
    content = <Auth register={root === "register"} />;
  else if (root === "profile") content = <Profile />;
  else if (root === "provider") content = <ProviderDashboard />;
  else if (root === "admin") content = <Admin />;
  else content = <InfoPage name={root} />;
  return (
    <AppContext.Provider
      value={{
        state,
        cart,
        setCart,
        act,
        notify,
        busy,
        openCart: () => setDrawer(true),
        seasonMode,
        setSeasonMode,
        seasonId,
      }}
    >
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <div
        className={root ? "site inner-site" : "site"}
        onClickCapture={(e) => {
          (e.target as Element)
            .closest<HTMLButtonElement>("button")
            ?.focus({ preventScroll: true });
        }}
      >
        {root && <Header />}
        <main id="main">{content}</main>
        <Footer />
        <MobileNav />
      </div>
      {toast && (
        <div className="toast" role="status">
          <Sparkles size={19} />
          <span>{toast}</span>
          <button aria-label="Dismiss message" onClick={() => setToast("")}>
            <X size={17} />
          </button>
        </div>
      )}
      {drawer && (
        <Modal
          title="Your bag"
          className="cart-modal"
          onClose={() => setDrawer(false)}
        >
          {cart.items.length ? (
            <>
              <CartSummary />
              <div className="drawer-actions">
                <ButtonLink href="/checkout" className="full">
                  Continue to checkout <Arrow />
                </ButtonLink>
                <button
                  className="text-button"
                  onClick={() => {
                    setDrawer(false);
                    router.push("/discover");
                  }}
                >
                  Keep exploring
                </button>
              </div>
            </>
          ) : (
            <Empty
              icon={<ShoppingBag />}
              title="Your bag is empty."
              text="Find a first try you’re excited about, or pick three with a Discovery Bundle."
              href="/discover"
              cta="Find your first hobby"
            />
          )}
        </Modal>
      )}
    </AppContext.Provider>
  );
}
function Header({ hero = false }: { hero?: boolean }) {
  const { state, cart, seasonMode, setSeasonMode } = useApp();
  const [panel, setPanel] = useState<"search" | "menu" | null>(null);
  const router = useRouter();
  const { openCart } = useApp();
  const links = [
    ["Try 3 hobbies", "/bundles"],
    ["Explore hobbies", "/discover"],
    ["How it works", "/about"],
    ["Find your crew", "/crews"],
  ];
  return (
    <>
      <header className={`header ${hero ? "hero-header" : ""}`}>
        <Link href="/" aria-label="Hobly home">
          <Brand variant={hero ? "cream" : "primary"} />
        </Link>
        <nav className="desktop-nav" aria-label="Main navigation">
          {links.map(([label, href], i) => (
            <Link key={href} href={href}>
              {label}
              {i === 1 && <ChevronDown size={14} />}
            </Link>
          ))}
        </nav>
        <div className="header-actions">
          <button
            className="icon-button"
            aria-label="Search hobbies"
            onClick={() => setPanel("search")}
          >
            <Search />
          </button>
          <Link
            className="icon-button account-link"
            aria-label={state.user ? "Your profile" : "Sign in"}
            href={state.user ? "/profile" : "/login"}
          >
            <UserRound />
          </Link>
          <button
            className="icon-button bag-button"
            aria-label={`Open bag, ${cart.items.length} visits`}
            onClick={openCart}
          >
            <ShoppingBag />
            <span className="bag-count">{cart.items.length}</span>
          </button>
          <button
            className="icon-button menu-button"
            aria-label="Open menu"
            onClick={() => setPanel("menu")}
          >
            <Menu />
          </button>
        </div>
      </header>
      {panel === "search" && (
        <Modal
          title="Search activities"
          className="search-modal"
          onClose={() => setPanel(null)}
        >
          <form
            className="search-form"
            action="/search"
            onSubmit={(e) => {
              e.preventDefault();
              const q = new FormData(e.currentTarget).get("q");
              setPanel(null);
              router.push("/search?q=" + encodeURIComponent(String(q || "")));
            }}
          >
            <Search />
            <input
              autoFocus
              type="search"
              name="q"
              placeholder="Search activities"
              aria-label="Search activities"
            />
            <button
              className="round-button orange"
              type="submit"
              aria-label="Submit search"
            >
              <Arrow />
            </button>
          </form>
          <p className="muted">Browse by category</p>
          <div className="chip-row">
            {categories.slice(0, 6).map((c) => (
              <Link
                className="chip"
                onClick={() => setPanel(null)}
                key={c.id}
                href={"/discover/" + c.id}
              >
                {c.name}
              </Link>
            ))}
          </div>
        </Modal>
      )}
      {panel === "menu" && (
        <Modal
          title="Explore Hobly"
          className="menu-modal"
          onClose={() => setPanel(null)}
        >
          <nav className="menu-links">
            {[
              ...links,
              ["My bookings", "/bookings"],
              ["Saved hobbies", "/favorites"],
              ["My profile", "/profile"],
              ["For providers", "/providers"],
            ].map(([label, href]) => (
              <Link key={href} href={href} onClick={() => setPanel(null)}>
                {label}
                <Arrow />
              </Link>
            ))}
          </nav>
          <div className="season-preferences" aria-label="Homepage appearance">
            <p className="eyebrow">HOMEPAGE APPEARANCE</p>
            <div className="season-mode-options">
              {(["automatic", "classic"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  className={seasonMode === mode ? "selected" : ""}
                  aria-pressed={seasonMode === mode}
                  onClick={() => setSeasonMode(mode)}
                >
                  {mode === "automatic" ? "Automatic" : "Classic"}
                </button>
              ))}
            </div>
            <p className="season-mode-note">
              Automatic follows the season in Antwerp.
            </p>
            {process.env.NODE_ENV !== "production" && (
              <div className="season-preview-links">
                <span>Local preview</span>
                {(Object.keys(seasons) as SeasonId[]).map((id) => (
                  <Link
                    key={id}
                    href={`/?seasonPreview=${id}`}
                    onClick={() => setPanel(null)}
                  >
                    {seasons[id].label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
function Home() {
  const { seasonId } = useApp();
  const season = seasons[seasonId];
  const seasonal = seasonId !== "default";
  return (
    <div className="home" data-season={seasonId}>
      <section className="hero">
        <Header hero />
        <div className="hero-scene" aria-hidden="true">
          <div className="light-loop loop-one" />
          <div className="light-loop loop-two" />
          <div className="purple-pattern">
            {Array.from({ length: 110 }, (_, i) => (
              <span key={i}>h</span>
            ))}
          </div>
          <div className="hero-cloud" />
          {seasonId === "christmas" && (
            <img
              className="season-garland"
              src="/assets/seasons/christmas/garland.webp"
              width="1400"
              height="263"
              alt=""
            />
          )}
          {seasonal && <span className="season-scene-mark" />}
        </div>
        <div className="hero-brand" aria-hidden="true">
          <Brand big variant="cream" decorative />
        </div>
        {seasonal ? (
          <div className="season-photo-frame">
            <img
              className="hero-person"
              src={season.photo}
              alt={season.photoAlt}
              width="1536"
              height="1024"
              fetchPriority="high"
            />
          </div>
        ) : (
          <img
            className="hero-person"
            src={asset("hero")}
            alt="A joyful woman laughing in an orange knitted sweater"
            width="1024"
            height="1536"
            fetchPriority="high"
          />
        )}
        <div className="glass-shape glass-one" />
        <div className="glass-shape glass-two" />
        <Torus season={seasonId} />
        <div className="hero-copy">
          <span className="hero-kicker">
            <span /> {season.eyebrow}
          </span>
          <h1>
            {seasonId === "new-year" ? (
              <>
                New Year,
                <br />
                New Hobby.
              </>
            ) : seasonId === "better-together" ? (
              <>
                Better Together.
                <br />
                Hobbies to share.
              </>
            ) : (
              <>
                Turn curiosity
                <br />
                into a hobby.
              </>
            )}
          </h1>
          <p>{season.description}</p>
          <div className="hero-ctas">
            <ButtonLink href={season.primary.href} variant="cream">
              {season.primary.label} <Arrow />
            </ButtonLink>
            <ButtonLink
              href={seasonal ? "/bundles/build" : "/discover"}
              variant="outline-light"
            >
              {seasonal ? "Try 3 hobbies" : "Explore hobbies"}{" "}
              <ArrowUpRight size={17} />
            </ButtonLink>
          </div>
        </div>
        <div className="hero-location">
          <MapPin size={14} /> Antwerp, Belgium
        </div>
      </section>
      {seasonId !== "default" && <SeasonalCollection id={seasonId} />}
      <HomeSections />
      <div className="benefits">
        <div>
          <Package />
          <span>
            First tries.
            <br />
            <strong>No big commitments.</strong>
          </span>
        </div>
        <div>
          <Zap />
          <span>
            Discover new passions.
            <br />
            <strong>Surprise yourself.</strong>
          </span>
        </div>
        <div>
          <Heart />
          <span>
            Good company.
            <br />
            <strong>A lot in common.</strong>
          </span>
        </div>
        <div>
          <Leaf />
          <span>
            More real moments.
            <br />
            <strong>More you.</strong>
          </span>
        </div>
      </div>
      <section className="how-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">A LITTLE CURIOSITY GOES A LONG WAY</span>
            <h2>Try something. See what sticks.</h2>
          </div>
          <Link className="text-link" href="/about">
            How Hobly works <Arrow />
          </Link>
        </div>
        <div className="how-grid">
          {[
            [
              "01",
              "Follow a little curiosity",
              "Browse beginner-friendly activities. Pick the one you keep coming back to.",
              "pottery",
              "/discover",
              Compass,
            ],
            [
              "02",
              "Make it a first try",
              "Choose a date. Your First-Try Card tells you what to bring and what to expect.",
              "cooking-photo",
              "/activities/pasta",
              CalendarDays,
            ],
            [
              "03",
              "Show up as yourself",
              "Go solo or find an 18+ crew. Everyone starts somewhere.",
              "crew-creative",
              "/crews",
              Sparkles,
            ],
          ].map(([n, title, description, photo, href, Icon]) => {
            const I = Icon as typeof Compass;
            return (
              <Link className="how-card" href={String(href)} key={String(n)}>
                <div className="how-card-image">
                  <img
                    src={asset(String(photo))}
                    alt=""
                    width={600}
                    height={400}
                    loading="lazy"
                  />
                  <span>{String(n)}</span>
                </div>
                <div className="how-card-copy">
                  <I size={21} />
                  <h3>{String(title)}</h3>
                  <p>{String(description)}</p>
                  <span className="how-card-arrow" aria-hidden="true">
                    <Arrow size={19} />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </section>
      <section className="newsletter">
        <div>
          <span className="eyebrow">THE FUN PART STARTS HERE</span>
          <h2>Make room for a new favourite.</h2>
          <p>Pick a first try that sounds like you. The rest can wait.</p>
        </div>
        <ButtonLink href="/discover" variant="cream">
          Explore hobbies <Arrow />
        </ButtonLink>
        <div className="newsletter-art" aria-hidden="true">
          <img
            src={asset("crafts")}
            alt=""
            width={240}
            height={240}
            loading="lazy"
          />
          <img
            src={asset("art")}
            alt=""
            width={240}
            height={240}
            loading="lazy"
          />
        </div>
      </section>
    </div>
  );
}
function CrewCard({
  crew: c,
  compact = false,
}: {
  crew: Crew;
  compact?: boolean;
}) {
  return (
    <Link
      href={"/crews/" + c.id}
      className={`crew-card ${compact ? "compact" : ""}`}
    >
      <img
        src={asset(c.image)}
        alt={c.title}
        width={600}
        height={400}
        loading="lazy"
      />
      <div className="crew-card-info">
        <Users size={20} />
        <div>
          <h3>{c.title}</h3>
          <p>
            {compact
              ? `${c.district} · ${dateLabel(c.date, true)} · ${c.capacity - c.members.length} spots`
              : `${dateLabel(c.date, true)} · ${c.district} · ${c.capacity - c.members.length} spots`}
          </p>
        </div>
        <span className="small-circle">
          <Arrow />
        </span>
      </div>
      {!compact && <span className="crew-age">18+ · Demo crew</span>}
    </Link>
  );
}
function MobileNav() {
  const p = usePathname();
  const { state } = useApp();
  return (
    <nav className="mobile-nav" aria-label="Mobile navigation">
      {[
        [House, "Home", "/"],
        [Compass, "Discover", "/discover"],
        [Package, "Bundles", "/bundles"],
        [Users, "Crews", "/crews"],
        [UserRound, "Profile", state.user ? "/profile" : "/login"],
      ].map(([Icon, label, href]) => {
        const I = Icon as typeof House;
        return (
          <Link
            key={String(label)}
            href={String(href)}
            className={
              p === href || (href !== "/" && p.startsWith(String(href)))
                ? "active"
                : ""
            }
          >
            <I size={21} />
            <span>{String(label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}
function Footer() {
  return (
    <footer>
      <div className="footer-top">
        <div>
          <Link href="/">
            <Brand />
          </Link>
          <p>
            Good hobbies start here.
            <br />
            Try one in Antwerp.
          </p>
          <span className="location-label">
            <MapPin size={13} /> Made for Antwerp, Belgium
          </span>
        </div>
        <div className="footer-links">
          <div>
            <strong>Find your thing</strong>
            <Link href="/discover">Discover hobbies</Link>
            <Link href="/bundles">Discovery Bundles</Link>
            <Link href="/crews">Find a crew · 18+</Link>
          </div>
          <div>
            <strong>About Hobly</strong>
            <Link href="/about">Our story</Link>
            <Link href="/providers">For providers</Link>
            <Link href="/contact">Get in touch</Link>
          </div>
          <div>
            <strong>Here to help</strong>
            <Link href="/help">Help & FAQs</Link>
            <Link href="/bookings">My bookings</Link>
            <Link href="/favorites">Saved hobbies</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} Hobly.</span>
        <span className="demo-label">
          LOCAL DEMO · No real payments or partners
        </span>
        <div>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <span>English · EUR €</span>
        </div>
      </div>
    </footer>
  );
}
function PageIntro({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-intro">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
function Empty({
  icon,
  title,
  text,
  href,
  cta,
}: {
  icon?: ReactNode;
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <div className="empty-state">
      <span className="empty-icon">{icon || <Compass />}</span>
      <h2>{title}</h2>
      <p>{text}</p>
      <ButtonLink href={href}>
        {cta}
        <Arrow />
      </ButtonLink>
    </div>
  );
}
function ActivityCard({ activity: a }: { activity: Activity }) {
  const { state, act, notify } = useApp();
  const available = a.sessions.find(
    (s) => (state.availability[s.id] ?? s.capacity) > 0,
  );
  return (
    <article className="activity-card">
      <Link href={"/activities/" + a.slug} className="activity-image">
        <img
          src={asset(a.image)}
          alt={activityImageAlt(a)}
          width={600}
          height={400}
          loading="lazy"
        />
        <span className="image-label">For the first-timers</span>
      </Link>
      <button
        className={
          "save-button " + (state.user?.favorites.includes(a.id) ? "saved" : "")
        }
        aria-label={
          state.user?.favorites.includes(a.id)
            ? `Unsave ${a.hobby}`
            : `Save ${a.hobby}`
        }
        onClick={() => {
          if (!state.user) {
            notify("Sign in to save your favourite hobbies.");
            return;
          }
          void act("favorite", { id: a.id }).catch(() => {});
        }}
      >
        <Heart
          size={19}
          fill={state.user?.favorites.includes(a.id) ? "currentColor" : "none"}
        />
      </button>
      <div className="activity-card-copy">
        <span className="card-category">
          {categories.find((c) => c.id === a.category)?.name} <span>·</span>{" "}
          {a.duration} min
        </span>
        <Link href={"/activities/" + a.slug}>
          <h3>{a.title}</h3>
        </Link>
        <p>
          <MapPin size={13} />
          {a.district}, Antwerp <span>· {a.language}</span>
        </p>
        <div className="activity-card-bottom">
          <div>
            <strong>{money(a.price)}</strong>
            <span> / first try</span>
          </div>
          <Link
            className="small-circle"
            aria-label={"Explore " + a.hobby}
            href={"/activities/" + a.slug}
          >
            <Arrow />
          </Link>
        </div>
        <span className="next-session">
          {available
            ? `Next up: ${dateLabel(available.start, true)}`
            : "New dates coming soon"}{" "}
          · Demo
        </span>
      </div>
    </article>
  );
}
function Discover({
  category,
  favorites = false,
}: {
  category?: string;
  favorites?: boolean;
}) {
  const { state } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const cat = category || params.get("category") || "";
  const [filters, setFilters] = useState(false);
  function update(key: string, value: string) {
    const p = new URLSearchParams(params.toString());
    if (value) p.set(key, value);
    else p.delete(key);
    router.push(
      (category ? "/discover/" + category : "/discover") + "?" + p.toString(),
      { scroll: false },
    );
  }
  const items = state.activities.filter(
    (a) =>
      a.status === "published" &&
      (!favorites || state.user?.favorites.includes(a.id)) &&
      (!cat || a.category === cat) &&
      (!q ||
        `${a.title} ${a.hobby} ${a.category} ${a.district}`
          .toLowerCase()
          .includes(q.toLowerCase())) &&
      (!params.get("district") || a.district === params.get("district")) &&
      (!params.get("language") || a.language === params.get("language")) &&
      (!params.get("price") || a.price <= Number(params.get("price"))) &&
      (!params.get("age") || a.minAge <= Number(params.get("age"))) &&
      (!params.get("date") ||
        a.sessions.some((s) => s.start.slice(0, 10) === params.get("date"))),
  );
  return (
    <div className="page-wrap discover-page">
      <PageIntro
        eyebrow={favorites ? "SAVED ACTIVITIES" : "EXPLORE HOBBIES"}
        title={
          favorites
            ? "Your saved activities."
            : cat
              ? categories.find((c) => c.id === cat)?.name || "Explore hobbies."
              : "Explore hobbies."
        }
        description={
          favorites
            ? "Keep your favourites close. Your next first try is waiting."
            : "Beginner-friendly experiences in Antwerp. No experience, no big commitment. Just you, trying something new."
        }
      >
        <span className="city-pill">
          <MapPin size={16} />
          Antwerp, Belgium
        </span>
      </PageIntro>
      <div className="catalog-toolbar">
        <form
          className="catalog-search"
          onSubmit={(e) => {
            e.preventDefault();
            update("q", String(new FormData(e.currentTarget).get("q") || ""));
          }}
        >
          <Search size={20} />
          <input
            aria-label="Search hobbies"
            name="q"
            defaultValue={q}
            key={q}
            placeholder="Search activities"
          />
          <button className="text-button" type="submit">
            Search <Arrow size={16} />
          </button>
        </form>
        <button
          className={`button ${filters ? "orange" : "outline"}`}
          onClick={() => setFilters(!filters)}
        >
          <SlidersHorizontal size={17} />
          Filters
          {params.size > 0 && (
            <span className="filter-count">{params.size}</span>
          )}
        </button>
      </div>
      <div
        className="filter-categories discover-category-rail"
        aria-label="Browse categories"
      >
        <Link
          className={!cat ? "selected" : ""}
          href="/discover"
          aria-current={!cat ? "page" : undefined}
        >
          <span className="discover-category-icon all">
            <Compass size={19} />
          </span>
          <span>All hobbies</span>
        </Link>
        {categories.map((category) => (
          <Link
            className={cat === category.id ? "selected" : ""}
            key={category.id}
            href={"/discover/" + category.id}
            aria-current={cat === category.id ? "page" : undefined}
          >
            <span
              className="discover-category-icon"
              style={{ backgroundColor: category.color }}
            >
              <img src={asset(category.image)} alt="" width={48} height={48} />
            </span>
            <span>{category.name}</span>
          </Link>
        ))}
      </div>
      {filters && (
        <div className="filters-panel">
          <label>
            Neighbourhood
            <select
              value={params.get("district") || ""}
              onChange={(e) => update("district", e.target.value)}
            >
              <option value="">All Antwerp</option>
              {["Centrum", "Zuid", "Berchem", "Borgerhout", "Linkeroever"].map(
                (d) => (
                  <option key={d}>{d}</option>
                ),
              )}
            </select>
          </label>
          <label>
            Budget
            <select
              value={params.get("price") || ""}
              onChange={(e) => update("price", e.target.value)}
            >
              <option value="">Any price</option>
              <option value="1000">Up to €10</option>
              <option value="1500">Up to €15</option>
              <option value="2000">Up to €20</option>
            </select>
          </label>
          <label>
            Language
            <select
              value={params.get("language") || ""}
              onChange={(e) => update("language", e.target.value)}
            >
              <option value="">Any language</option>
              <option>English</option>
              <option>Dutch</option>
            </select>
          </label>
          <label>
            Your age
            <select
              value={params.get("age") || ""}
              onChange={(e) => update("age", e.target.value)}
            >
              <option value="">All ages</option>
              <option value="16">16–17</option>
              <option value="18">18+</option>
            </select>
          </label>
          <label>
            Date
            <input
              type="date"
              aria-label="Filter by date"
              value={params.get("date") || ""}
              onChange={(e) => update("date", e.target.value)}
            />
          </label>
          <Link className="text-button" href="/discover">
            Reset filters <X size={15} />
          </Link>
        </div>
      )}
      <div className="results-heading">
        <span>
          <strong>{items.length}</strong> activities
          {q && <> for “{q}”</>}
        </span>
        <span className="subtle-note">
          Demo experiences · All times Europe/Brussels
        </span>
      </div>
      {items.length ? (
        <div className="activity-grid">
          {items.map((a) => (
            <ActivityCard key={a.id} activity={a} />
          ))}
        </div>
      ) : (
        <Empty
          title={
            favorites ? "No saved activities yet." : "No matching activities."
          }
          text={
            favorites
              ? "Tap the heart on an experience to keep it here."
              : "No experiences match those filters. Try a different search or open up your options."
          }
          href="/discover"
          cta={favorites ? "Explore hobbies" : "Explore all hobbies"}
        />
      )}
      <div className="mini-bundle">
        <Package />
        <div>
          <h3>Can’t pick just one?</h3>
          <p>Try three different hobbies for €39.99.</p>
        </div>
        <ButtonLink href="/bundles/build">
          Build a bundle <Arrow />
        </ButtonLink>
      </div>
    </div>
  );
}
function ActivityPage({ slug }: { slug: string }) {
  const { state, cart, setCart, notify, act } = useApp();
  const a = state.activities.find((a) => a.slug === slug)!;
  const [session, setSession] = useState(
    a.sessions.find((s) => (state.availability[s.id] ?? s.capacity) > 0)?.id ||
      "",
  );
  const [added, setAdded] = useState(false);
  const router = useRouter();
  const selected = a.sessions.find((s) => s.id === session);
  function add() {
    if (!session) {
      notify("Choose a date for your first try.");
      return;
    }
    if (cart.kind !== "single" && cart.items.length) {
      notify(
        "You already have a bundle in your bag. Review it before adding a single visit.",
      );
      return;
    }
    const items = cart.items.some((i) => i.sessionId === session)
      ? cart.items
      : [...cart.items, { activityId: a.id, sessionId: session }];
    setCart({ kind: "single", items });
    setAdded(true);
    notify("Activity added to your bag.");
  }
  return (
    <div className="page-wrap activity-page">
      <Link className="back-link" href={"/discover/" + a.category}>
        <ArrowLeft size={16} />
        Back to {categories.find((c) => c.id === a.category)?.name}
      </Link>
      <div className="activity-layout">
        <div className="activity-main">
          <div className="activity-hero-photo">
            <img
              src={asset(a.image)}
              alt={activityImageAlt(a)}
              width={1200}
              height={800}
              fetchPriority="high"
            />
            <span className="image-label">
              BEGINNER FRIENDLY · DEMO EXPERIENCE
            </span>
            <button
              className="save-button"
              aria-label="Save experience"
              onClick={() => {
                if (!state.user) {
                  router.push("/login");
                  return;
                }
                void act("favorite", { id: a.id }).catch(() => {});
              }}
            >
              <Heart
                fill={
                  state.user?.favorites.includes(a.id) ? "currentColor" : "none"
                }
              />
            </button>
          </div>
          <div className="activity-title">
            <span className="eyebrow">
              {categories.find((c) => c.id === a.category)?.name} · YOUR FIRST
              TRY
            </span>
            <h1>{a.title}</h1>
            <p className="activity-subline">
              <MapPin size={16} />
              {a.district}, Antwerp <span>·</span>{" "}
              {state.providers.find((p) => p.id === a.providerId)?.name}
            </p>
          </div>
          <div className="activity-facts">
            <div>
              <Clock />
              <strong>{a.duration} minutes</strong>
              <span>Session length</span>
            </div>
            <div>
              <Users />
              <strong>Ages {a.minAge}+</strong>
              <span>Absolute beginners welcome</span>
            </div>
            <div>
              <Music />
              <strong>{a.language}</strong>
              <span>Your session’s language</span>
            </div>
          </div>
          <section className="activity-description">
            <h2>What to expect</h2>
            <p>{a.description}</p>
            <p>
              There’s no pressure to be good at it. Your host will guide you
              through the basics in a small group, so you can enjoy the process
              and try the activity at your own pace.
            </p>
          </section>
          <section className="first-try-card">
            <div className="first-try-header">
              <div>
                <span className="eyebrow">
                  LESS GUESSWORK. MORE GOOD TIMES.
                </span>
                <h2>Your First-Try Card</h2>
              </div>
              <button
                className="icon-button"
                onClick={() => window.print()}
                aria-label="Print preparation checklist"
              >
                <Printer size={21} />
              </button>
            </div>
            <div className="checklist-grid">
              <div>
                <h3>Bring along</h3>
                {a.bring.map((t) => (
                  <p key={t}>
                    <Check size={17} />
                    {t}
                  </p>
                ))}
              </div>
              <div>
                <h3>We’ve got you covered</h3>
                {a.included.map((t) => (
                  <p key={t}>
                    <Check size={17} />
                    {t}
                  </p>
                ))}
              </div>
            </div>
            <div className="first-try-note">
              <Clock size={17} />
              <span>
                Arrive 10 minutes early to settle in and meet your host.
              </span>
            </div>
          </section>
          <section className="venue-section">
            <h2>Find your way.</h2>
            <p>
              <MapPin size={17} />
              {a.address}
            </p>
            <div className="venue-map">
              <div className="map-grid" />
              <span className="map-pin">
                <MapPin size={30} fill="currentColor" />
              </span>
              <div>
                <strong>{a.district}, Antwerp</strong>
                <span>Illustrative demo venue · address is a fixture</span>
              </div>
            </div>
            <a
              className="text-link"
              href={
                "https://www.google.com/maps/search/?api=1&query=" +
                encodeURIComponent(a.address)
              }
              target="_blank"
              rel="noreferrer"
            >
              Open area in maps <ArrowUpRight size={17} />
            </a>
          </section>
          <section className="cancellation">
            <h3>Free cancellation</h3>
            <p>
              Cancel your demo booking up to 24 hours before the first session.
              Your place goes back to the group immediately. No money changes
              hands in this demo.
            </p>
          </section>
        </div>
        <aside className="booking-panel">
          <span className="eyebrow">BOOK A SESSION</span>
          <div className="price-line">
            <strong>{money(a.price)}</strong>
            <span>/ first try</span>
          </div>
          <p>One session. No membership.</p>
          <div className="panel-divider" />
          <label htmlFor="session">Pick your moment</label>
          <div className="session-options">
            {a.sessions.map((s) => {
              const left = state.availability[s.id] ?? s.capacity;
              return (
                <label
                  key={s.id}
                  className={
                    "session-option " +
                    (session === s.id ? "chosen" : "") +
                    (left === 0 ? " full-session" : "")
                  }
                >
                  <input
                    name="session"
                    type="radio"
                    value={s.id}
                    disabled={left === 0}
                    checked={session === s.id}
                    onChange={() => {
                      setSession(s.id);
                      setAdded(false);
                    }}
                  />
                  <span>
                    <strong>{dateLabel(s.start)}</strong>
                    <small>
                      {left === 0 ? "Fully booked" : `${left} spots left`} ·
                      Demo session
                    </small>
                  </span>
                  {session === s.id && <Check size={17} />}
                </label>
              );
            })}
          </div>
          <button
            className="button orange full"
            onClick={add}
            disabled={!selected || added}
          >
            {added ? (
              <>
                <Check size={17} />
                Added to your bag
              </>
            ) : (
              <>
                Make it a first try <Arrow />
              </>
            )}
          </button>
          {added && (
            <ButtonLink href="/checkout" variant="outline" className="full">
              Continue to checkout <Arrow />
            </ButtonLink>
          )}
          <span className="panel-reassurance">
            <ShieldCheck size={14} />
            Free demo cancellation up to 24 hours before
          </span>
          <div className="bundle-upsell">
            <Package size={23} />
            <div>
              <strong>Want to try three?</strong>
              <Link href="/bundles/build">
                Try 3 hobbies for €39.99 <Arrow size={14} />
              </Link>
            </div>
          </div>
        </aside>
      </div>
      <section className="related-section">
        <div className="section-heading">
          <h2>You might also like</h2>
          <Link className="text-link" href="/discover">
            Keep exploring <Arrow />
          </Link>
        </div>
        <div className="activity-grid">
          {state.activities
            .filter((x) => x.id !== a.id)
            .slice(0, 3)
            .map((a) => (
              <ActivityCard activity={a} key={a.id} />
            ))}
        </div>
      </section>
    </div>
  );
}
function Bundles() {
  return (
    <div className="page-wrap bundles-page">
      <PageIntro
        eyebrow="THREE HOBBIES, ONE BUNDLE"
        title="Choose a hobby. Then two more."
        description="Some things are too good to try just once. Pick three different hobbies and discover what feels like you."
      />
      <div className="bundle-offer-grid">
        {(["discovery", "extended"] as const).map((kind, i) => (
          <div className={"bundle-offer " + kind} key={kind}>
            <span className="offer-tag">
              {i ? "TWO SESSIONS EACH" : "ONE SESSION EACH"}
            </span>
            <div className="offer-art">
              <img
                src={asset("bundle")}
                alt="Hobly discovery collection"
                width={600}
                height={400}
              />
            </div>
            <h2>{i ? "Extended Discovery" : "Discovery Bundle"}</h2>
            <p>
              {i
                ? "Three hobbies. Two sessions of each. More time to practise what you enjoy."
                : "Three different hobbies. One first try of each. Your next favourite thing could be anything."}
            </p>
            <div className="offer-price">
              {money(pricing[kind])}
              <span> / {i ? "6" : "3"} sessions</span>
            </div>
            <div className="offer-includes">
              <span>
                <Check size={16} />
                Choose your hobbies and dates
              </span>
              <span>
                <Check size={16} />
                All beginner friendly
              </span>
              <span>
                <Check size={16} />
                Your own First-Try Cards
              </span>
            </div>
            <ButtonLink
              href={"/bundles/build?kind=" + kind}
              variant={i ? "outline" : "orange"}
              className="full"
            >
              Build your bundle <Arrow />
            </ButtonLink>
          </div>
        ))}
      </div>
      <div className="friendly-note">
        <Sparkles />
        <p>
          A bundle includes activity sessions, not a physical kit. The box is an
          illustration. All listings and visits here are demo examples.
        </p>
      </div>
    </div>
  );
}
function BundleBuilder() {
  const { state, setCart, notify } = useApp();
  const params = useSearchParams();
  const router = useRouter();
  const [kind, setKind] = useState<"discovery" | "extended">(
    params.get("kind") === "extended" ? "extended" : "discovery",
  );
  const [picks, setPicks] = useState<Record<string, string[]>>({});
  const [restored, setRestored] = useState(false);
  const draftKey = (type: "discovery" | "extended") =>
    `hobly-bundle-draft-${type}`;
  const validPicks = useCallback(
    (value: unknown, type: "discovery" | "extended") => {
      if (!value || typeof value !== "object" || Array.isArray(value))
        return {};
      const required = type === "extended" ? 2 : 1;
      const result: Record<string, string[]> = {};
      for (const [activityId, ids] of Object.entries(value)) {
        const activity = state.activities.find(
          (candidate) =>
            candidate.id === activityId && candidate.status === "published",
        );
        if (
          !activity ||
          !Array.isArray(ids) ||
          ids.length !== required ||
          Object.keys(result).length >= 3
        )
          continue;
        const chosen = ids.filter(
          (id): id is string =>
            typeof id === "string" &&
            activity.sessions.some(
              (session) =>
                session.id === id &&
                new Date(session.start).getTime() > Date.now() &&
                (state.availability[id] ?? session.capacity) > 0,
            ),
        );
        if (chosen.length === required && new Set(chosen).size === required)
          result[activityId] = chosen;
      }
      return result;
    },
    [state.activities, state.availability],
  );
  const readDraft = useCallback(
    (type: "discovery" | "extended") => {
      try {
        const draft = JSON.parse(
          localStorage.getItem(draftKey(type)) || "null",
        );
        if (draft) return validPicks(draft, type);
        const legacy = JSON.parse(
          localStorage.getItem("hobly-bundle-draft") || "null",
        );
        if (legacy?.kind === type) return validPicks(legacy.picks, type);
        const saved = JSON.parse(
          localStorage.getItem("hobly-cart") || "null",
        ) as Cart | null;
        if (saved?.kind === type) {
          const fromCart: Record<string, string[]> = {};
          for (const item of saved.items)
            (fromCart[item.activityId] ??= []).push(item.sessionId);
          return validPicks(fromCart, type);
        }
      } catch {
        /* Ignore malformed local drafts. */
      }
      return {};
    },
    [validPicks],
  );
  useEffect(() => {
    setPicks(readDraft(kind));
    setRestored(true);
    // Restore once; tariff changes explicitly load their own draft below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (restored) localStorage.setItem(draftKey(kind), JSON.stringify(picks));
  }, [picks, kind, restored]);
  useEffect(() => {
    if (!restored) return;
    const clean = validPicks(picks, kind);
    if (JSON.stringify(clean) !== JSON.stringify(picks)) setPicks(clean);
  }, [state.activities, state.availability, restored, kind, validPicks, picks]);
  const [filter, setFilter] = useState("");
  const [query, setQuery] = useState("");
  const [choosing, setChoosing] = useState<Activity | null>(null);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const count = Object.keys(picks).length;
  const needed = kind === "extended" ? 2 : 1;
  const filteredActivities = state.activities.filter(
    (activity) =>
      activity.status === "published" &&
      (!filter || activity.category === filter) &&
      (!query ||
        `${activity.hobby} ${activity.title} ${activity.district}`
          .toLowerCase()
          .includes(query.trim().toLowerCase())),
  );
  function removePick(id: string) {
    const next = { ...picks };
    delete next[id];
    setPicks(next);
  }
  function scrollToCatalog() {
    document
      .getElementById("builder-choices")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function chooseKind(nextKind: "discovery" | "extended") {
    if (nextKind === kind) return;
    localStorage.setItem(draftKey(kind), JSON.stringify(picks));
    setKind(nextKind);
    setPicks(readDraft(nextKind));
  }
  function continueToCheckout() {
    if (count !== 3) return;
    setCart({
      kind,
      items: Object.entries(picks).flatMap(([activityId, ids]) =>
        ids.map((sessionId) => ({ activityId, sessionId })),
      ),
    });
    router.push("/checkout");
  }
  function save(a: Activity, ids: string[]) {
    if (ids.length !== needed) {
      notify(
        `Pick ${needed === 1 ? "one date" : "two different dates"} for this hobby.`,
      );
      return;
    }
    if (!picks[a.id] && count >= 3) {
      notify(
        "Your bundle has three hobbies. Remove one before choosing another.",
      );
      return;
    }
    setPicks({ ...picks, [a.id]: ids });
    setChoosing(null);
  }
  return (
    <div className="page-wrap builder-page">
      <section className="builder-intro">
        <div className="builder-intro-copy">
          <Link href="/bundles" className="builder-back">
            <ArrowLeft size={15} /> Bundles
          </Link>
          <span className="eyebrow">THREE ACTIVITIES · ANTWERP</span>
          <h1>Build your bundle.</h1>
          <p>
            Choose three different activities and book the dates that work for
            you.
          </p>
          <span className="builder-intro-price">
            {money(pricing[kind])}{" "}
            <span>· {needed * 3} sessions · no membership</span>
          </span>
        </div>
        <div className="builder-intro-art" aria-hidden="true">
          <img
            className="builder-intro-photo photo-one"
            src={asset("pottery")}
            alt=""
            width={300}
            height={300}
          />
          <img
            className="builder-intro-photo photo-two"
            src={asset("cooking-photo")}
            alt=""
            width={300}
            height={300}
          />
          <img
            className="builder-intro-photo photo-three"
            src={asset("crafts-photo")}
            alt=""
            width={300}
            height={300}
          />
          <span className="builder-intro-number">03</span>
        </div>
      </section>
      <div className="bundle-type-switch" role="group" aria-label="Bundle type">
        <button
          className={kind === "discovery" ? "selected" : ""}
          aria-pressed={kind === "discovery"}
          onClick={() => chooseKind("discovery")}
        >
          <span className="bundle-option-name">Discovery</span>
          <span className="bundle-option-meta">
            One session per activity · 3 visits
          </span>
          <strong>{money(pricing.discovery)}</strong>
        </button>
        <button
          className={kind === "extended" ? "selected" : ""}
          aria-pressed={kind === "extended"}
          onClick={() => chooseKind("extended")}
        >
          <span className="bundle-option-name">Extended</span>
          <span className="bundle-option-meta">
            Two sessions per activity · 6 visits
          </span>
          <strong>{money(pricing.extended)}</strong>
        </button>
      </div>
      <div className="builder-layout">
        <div>
          <div className="builder-catalog-head">
            <div>
              <span className="eyebrow">THE ACTIVITIES</span>
              <h2>Explore the lineup</h2>
            </div>
            <span>{filteredActivities.length} available</span>
          </div>
          <div className="builder-search">
            <Search size={20} />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search activities or neighbourhoods"
              aria-label="Search bundle activities"
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                <X size={17} />
              </button>
            )}
          </div>
          <div className="builder-categories" aria-label="Activity categories">
            <button
              className={!filter ? "active" : ""}
              aria-pressed={!filter}
              onClick={() => setFilter("")}
            >
              <span className="builder-category-icon all">
                <Compass size={18} />
              </span>
              <span>All</span>
            </button>
            {categories.map((category) => (
              <button
                className={filter === category.id ? "active" : ""}
                aria-pressed={filter === category.id}
                key={category.id}
                onClick={() => setFilter(category.id)}
              >
                <span
                  className="builder-category-icon"
                  style={{ backgroundColor: category.color }}
                >
                  <img
                    src={asset(category.image)}
                    alt=""
                    width={34}
                    height={34}
                  />
                </span>
                <span>{category.name}</span>
              </button>
            ))}
          </div>
          <div className="builder-grid" id="builder-choices">
            {filteredActivities.map((a) => {
              const nextSession = a.sessions.find(
                (session) =>
                  new Date(session.start).getTime() > Date.now() &&
                  (state.availability[session.id] ?? session.capacity) > 0,
              );
              return (
                <article
                  className={"builder-card " + (picks[a.id] ? "picked" : "")}
                  key={a.id}
                >
                  <div className="builder-image">
                    <img
                      src={asset(a.image)}
                      alt={activityImageAlt(a)}
                      width={600}
                      height={400}
                      loading="lazy"
                    />
                    {picks[a.id] && (
                      <span className="picked-check">
                        <Check size={17} /> In your bundle
                      </span>
                    )}
                  </div>
                  <div className="builder-card-body">
                    <span className="eyebrow">
                      {a.district} · Ages {a.minAge}+
                    </span>
                    <h3>{a.hobby}</h3>
                    <p className="builder-card-facts">
                      {a.duration} min · {a.language} ·{" "}
                      {nextSession
                        ? `Next: ${dateLabel(nextSession.start, true)}`
                        : "No dates available"}
                    </p>
                    <div className="builder-card-actions">
                      <Link
                        href={"/activities/" + a.slug}
                        className="text-link"
                      >
                        Details <Arrow size={14} />
                      </Link>
                      <button
                        className={
                          "button " + (picks[a.id] ? "outline" : "orange")
                        }
                        disabled={!picks[a.id] && (count >= 3 || !nextSession)}
                        onClick={() => setChoosing(a)}
                      >
                        {picks[a.id]
                          ? "Change dates"
                          : !nextSession
                            ? "No dates"
                            : count >= 3
                              ? "Bundle full"
                              : "Add to bundle"}
                        {picks[a.id] ? (
                          <CalendarDays size={16} />
                        ) : (
                          <Plus size={16} />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
          {!filteredActivities.length && (
            <div className="builder-no-results">
              <h3>No matching activities</h3>
              <p>Try another search or category.</p>
              <button
                className="text-link"
                onClick={() => {
                  setQuery("");
                  setFilter("");
                }}
              >
                Show all activities <Arrow size={16} />
              </button>
            </div>
          )}
        </div>
        <aside className="bundle-progress" aria-label="Your bundle">
          <span className="eyebrow">YOUR BUNDLE</span>
          <h2>
            <span className="bundle-progress-number" aria-live="polite">
              {count} / 3
            </span>{" "}
            activities
            <span>
              {count === 3
                ? "Ready for checkout"
                : `${3 - count} ${count === 2 ? "activity" : "activities"} to add`}
            </span>
          </h2>
          <div className="progress-track">
            {[1, 2, 3].map((n) => (
              <span className={count >= n ? "filled" : ""} key={n} />
            ))}
          </div>
          {[0, 1, 2].map((n) => {
            const id = Object.keys(picks)[n];
            const a = state.activities.find((a) => a.id === id);
            return a ? (
              <div className="bundle-pick" key={n}>
                <img src={asset(a.image)} alt="" width={56} height={56} />
                <div>
                  <strong>{a.hobby}</strong>
                  {picks[id].map((sid) => {
                    const session = a.sessions.find((s) => s.id === sid);
                    return session ? (
                      <span key={sid}>{dateLabel(session.start)}</span>
                    ) : null;
                  })}
                </div>
                <button
                  className="icon-button"
                  aria-label={"Remove " + a.hobby}
                  onClick={() => removePick(id)}
                >
                  <X size={15} />
                </button>
              </div>
            ) : (
              <button className="bundle-slot" key={n} onClick={scrollToCatalog}>
                <span>{n + 1}</span>Add an activity
                <Plus size={17} />
              </button>
            );
          })}
          <div className="bundle-total">
            <span>
              {kind === "discovery" ? "Discovery" : "Extended"} Bundle
              <small>{needed * 3} visits · 3 different hobbies</small>
            </span>
            <strong>{money(pricing[kind])}</strong>
          </div>
          <button
            className="button orange full"
            disabled={count !== 3}
            onClick={continueToCheckout}
          >
            Continue to checkout <Arrow />
          </button>
          <p className="subtle-note">Demo booking. No payment will be taken.</p>
        </aside>
      </div>
      <div
        className="builder-mobile-tray"
        id="mobile-bundle-summary"
        hidden={!summaryOpen}
      >
        <div className="builder-mobile-tray-head">
          <strong>Your bundle</strong>
          <button
            aria-label="Close bundle summary"
            onClick={() => setSummaryOpen(false)}
          >
            <X size={18} />
          </button>
        </div>
        {[0, 1, 2].map((index) => {
          const id = Object.keys(picks)[index];
          const activity = state.activities.find((item) => item.id === id);
          return activity ? (
            <div className="builder-mobile-pick" key={index}>
              <img src={asset(activity.image)} alt="" width={42} height={42} />
              <span>
                <strong>{activity.hobby}</strong>
                <small>
                  {picks[id]
                    .map((sid) => {
                      const session = activity.sessions.find(
                        (item) => item.id === sid,
                      );
                      return session ? dateLabel(session.start, true) : "";
                    })
                    .join(" · ")}
                </small>
              </span>
              <button
                aria-label={"Remove " + activity.hobby}
                onClick={() => removePick(id)}
              >
                <X size={17} />
              </button>
            </div>
          ) : (
            <button
              className="builder-mobile-empty"
              key={index}
              onClick={() => {
                setSummaryOpen(false);
                scrollToCatalog();
              }}
            >
              {index + 1}. Add an activity <Plus size={15} />
            </button>
          );
        })}
      </div>
      <div className="builder-mobile-progress" aria-label="Bundle progress">
        <button
          className="builder-mobile-summary-toggle"
          aria-expanded={summaryOpen}
          aria-controls="mobile-bundle-summary"
          onClick={() => setSummaryOpen(!summaryOpen)}
        >
          <strong>{count} / 3 activities</strong>
          <span>
            {money(pricing[kind])} ·{" "}
            {count === 3 ? "Ready" : `${3 - count} to add`}
          </span>
          <ChevronDown size={16} />
        </button>
        <button
          className="button orange"
          disabled={count !== 3}
          onClick={continueToCheckout}
        >
          Checkout <Arrow size={16} />
        </button>
      </div>
      {choosing && (
        <SessionPicker
          activity={choosing}
          count={needed}
          initial={picks[choosing.id] || []}
          onSave={(ids) => save(choosing, ids)}
          onClose={() => setChoosing(null)}
        />
      )}
    </div>
  );
}
function SessionPicker({
  activity: a,
  count,
  initial,
  onSave,
  onClose,
}: {
  activity: Activity;
  count: number;
  initial: string[];
  onSave: (ids: string[]) => void;
  onClose: () => void;
}) {
  const { state } = useApp();
  const [ids, setIds] = useState(initial);
  return (
    <Modal
      title={"Choose " + a.hobby.toLowerCase() + " dates"}
      onClose={onClose}
    >
      <p>
        Choose {count === 1 ? "one session" : "two different sessions"} for your
        bundle.
      </p>
      <div className="session-options">
        {a.sessions.map((s) => {
          const left = state.availability[s.id] ?? s.capacity;
          return (
            <label
              className={
                "session-option " + (ids.includes(s.id) ? "chosen" : "")
              }
              key={s.id}
            >
              <input
                type={count === 1 ? "radio" : "checkbox"}
                name="bundle-date"
                checked={ids.includes(s.id)}
                disabled={!left && !ids.includes(s.id)}
                onChange={() =>
                  setIds(
                    count === 1
                      ? [s.id]
                      : ids.includes(s.id)
                        ? ids.filter((i) => i !== s.id)
                        : ids.length < count
                          ? [...ids, s.id]
                          : ids,
                  )
                }
              />
              <span>
                <strong>{dateLabel(s.start)}</strong>
                <small>
                  {left ? `${left} spots left` : "Fully booked"} · Demo
                </small>
              </span>
            </label>
          );
        })}
      </div>
      <button
        className="button orange full"
        disabled={ids.length !== count}
        onClick={() => onSave(ids)}
      >
        Save dates <Check size={17} />
      </button>
    </Modal>
  );
}
function CartSummary({ editable = false }: { editable?: boolean }) {
  const { cart, state, setCart } = useApp();
  const total =
    cart.kind === "single"
      ? cart.items.reduce(
          (s, i) =>
            s +
            (state.activities.find((a) => a.id === i.activityId)?.price || 0),
          0,
        )
      : pricing[cart.kind];
  return (
    <div className="cart-summary">
      <span className="eyebrow">
        {cart.kind === "single"
          ? "YOUR FIRST TRIES"
          : cart.kind === "discovery"
            ? "DISCOVERY BUNDLE"
            : "EXTENDED DISCOVERY BUNDLE"}
      </span>
      {cart.items.map((item, n) => {
        const a = state.activities.find((a) => a.id === item.activityId);
        const s = a?.sessions.find((s) => s.id === item.sessionId);
        if (!a || !s)
          return (
            <p key={n}>
              An activity is unavailable.{" "}
              <Link href="/discover">Find a replacement</Link>
            </p>
          );
        return (
          <div className="cart-item" key={item.sessionId}>
            <img src={asset(a.image)} alt="" width={70} height={70} />
            <div>
              <Link href={"/activities/" + a.slug}>
                <strong>{a.hobby}</strong>
              </Link>
              <span>{dateLabel(s.start)}</span>
              <small>
                {a.district} · {a.duration} min · {a.language}
              </small>
            </div>
            {cart.kind === "single" && <strong>{money(a.price)}</strong>}
            {editable && cart.kind === "single" && (
              <button
                className="icon-button"
                aria-label={"Remove " + a.hobby}
                onClick={() =>
                  setCart({
                    ...cart,
                    items: cart.items.filter(
                      (i) => i.sessionId !== item.sessionId,
                    ),
                  })
                }
              >
                <X size={16} />
              </button>
            )}
          </div>
        );
      })}
      <div className="cart-total">
        <div>
          <strong>Total</strong>
          <small>{cart.items.length} visits · EUR</small>
        </div>
        <strong>{money(total)}</strong>
      </div>
    </div>
  );
}
function Checkout() {
  const { state, cart, setCart, act, busy, notify } = useApp();
  const [accepted, setAccepted] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const [error, setError] = useState("");
  const key = useRef("");
  const submitLock = useRef(false);
  const router = useRouter();
  async function confirm() {
    if (submitLock.current) return;
    submitLock.current = true;
    setError("");
    if (!key.current) key.current = crypto.randomUUID();
    try {
      const result = (await act("book", { cart, key: key.current })) as Booking;
      setBooking(result);
      setCart(blankCart);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      submitLock.current = false;
    }
  }
  if (booking)
    return (
      <div className="page-wrap confirmation">
        <span className="confirmation-icon">
          <CheckCircle2 size={54} />
        </span>
        <span className="eyebrow">BOOKING CONFIRMED</span>
        <h1>Booking confirmed.</h1>
        <p>
          Your demo booking is ready. Find your dates and details in My
          bookings.
        </p>
        <div className="booking-reference">
          {booking.id}
          <span>Demo booking · No payment taken</span>
        </div>
        <ButtonLink href="/bookings">
          My bookings <Arrow />
        </ButtonLink>
        <Link href="/discover" className="text-link">
          You might also like
        </Link>
      </div>
    );
  if (!cart.items.length)
    return (
      <div className="page-wrap">
        <Empty
          icon={<ShoppingBag />}
          title="Your bag is empty."
          text="Choose an activity or build a three-hobby bundle to get started."
          href="/discover"
          cta="Explore hobbies"
        />
      </div>
    );
  return (
    <div className="page-wrap checkout-page">
      <PageIntro
        eyebrow="REVIEW YOUR BOOKING"
        title="Checkout"
        description="Check your selected dates and total before you confirm."
      />
      <div className="checkout-layout">
        <section className="checkout-details">
          <div className="demo-notice">
            <Sparkles />
            <div>
              <strong>Demo booking. No payment will be taken.</strong>
              <p>
                All visits, venues and profiles are examples. No card details,
                real payments or emails are involved.
              </p>
            </div>
          </div>
          <h2>Your details</h2>
          {state.user ? (
            <div className="checkout-user">
              <span className="avatar">{state.user.name[0]}</span>
              <div>
                <strong>{state.user.name}</strong>
                <span>{state.user.email}</span>
              </div>
              <CheckCircle2 size={20} />
            </div>
          ) : (
            <div className="checkout-signin">
              <p>
                Sign in to save this booking to your account. Your selections
                will stay in your bag.
              </p>
              <ButtonLink href="/login?next=/checkout">
                Sign in to continue <Arrow />
              </ButtonLink>
              <button
                className="text-button"
                onClick={() =>
                  void act("demoLogin", { id: "customer" })
                    .then(() =>
                      notify("Welcome, Alex. Your demo account is ready."),
                    )
                    .catch(() => {})
                }
              >
                Try with Alex’s demo profile <Arrow />
              </button>
            </div>
          )}
          <div className="checkout-terms">
            <h2>Cancellation policy</h2>
            <p>
              Cancel the whole booking free of charge until 24 hours before the
              first visit. Your selected sessions are reserved together when you
              confirm. Availability is checked again on the server.
            </p>
            <p>
              Session times are shown in Europe/Brussels. The bundle includes
              the listed sessions and preparation materials, with no membership
              or physical kit.
            </p>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={accepted}
                onChange={(e) => setAccepted(e.target.checked)}
              />
              <span>
                I understand this is a demo booking and agree to the{" "}
                <Link href="/terms">demo terms</Link> and cancellation policy.
              </span>
            </label>
          </div>
        </section>
        <aside className="checkout-summary">
          <h2>Order summary</h2>
          <CartSummary editable />
          <button
            className="button orange full"
            disabled={!accepted || !state.user || busy}
            onClick={confirm}
          >
            {busy ? (
              <>
                <LoaderCircle className="spin" size={17} />
                Making it happen…
              </>
            ) : (
              <>
                Confirm demo booking <Arrow />
              </>
            )}
          </button>
          {error && (
            <div className="inline-error" role="alert">
              <p>{error}</p>
              <button
                className="text-button"
                onClick={() =>
                  router.push(
                    cart.kind === "single"
                      ? "/discover"
                      : "/bundles/build?kind=" + cart.kind,
                  )
                }
              >
                Choose a replacement <Arrow />
              </button>
            </div>
          )}
          <span className="panel-reassurance">
            <ShieldCheck size={15} />
            No payment details. No real charge.
          </span>
          {cart.kind !== "single" && (
            <Link
              href={"/bundles/build?kind=" + cart.kind}
              className="text-link"
            >
              Edit my bundle
            </Link>
          )}
        </aside>
      </div>
    </div>
  );
}
function Bookings() {
  const { state, act, busy, notify } = useApp();
  const [cancel, setCancel] = useState<Booking | null>(null);
  if (!state.user)
    return <SignInGate text="Sign in to see your upcoming bookings." />;
  const orders = state.bookings.filter((b) => b.userId === state.user?.id);
  return (
    <div className="page-wrap bookings-page">
      <PageIntro
        eyebrow="MY BOOKINGS"
        title="My bookings"
        description="Your upcoming and past activity bookings in one place."
      />
      <div className="booking-list">
        {orders.length ? (
          orders
            .slice()
            .reverse()
            .map((b) => (
              <article className="order-card" key={b.id}>
                <div className="order-head">
                  <div>
                    <span className="eyebrow">
                      {b.kind === "single"
                        ? "FIRST TRY"
                        : b.kind === "discovery"
                          ? "DISCOVERY BUNDLE"
                          : "EXTENDED DISCOVERY"}
                    </span>
                    <h2>{b.id}</h2>
                  </div>
                  <span className={"status-badge " + b.status}>
                    {b.status === "confirmed" ? <Check size={13} /> : null}
                    {b.status} · Demo
                  </span>
                </div>
                {b.items.map((item) => {
                  const a = state.activities.find(
                    (a) => a.id === item.activityId,
                  );
                  return (
                    <div className="order-visit" key={item.sessionId}>
                      <img
                        src={asset(a?.image || "painting")}
                        alt=""
                        width={76}
                        height={76}
                      />
                      <div>
                        <h3>{item.title}</h3>
                        <p>{dateLabel(item.start)} · Europe/Brussels</p>
                        <Link
                          className="text-link"
                          href={"/activities/" + (a?.slug || item.activityId)}
                        >
                          Your First-Try Card <Arrow size={14} />
                        </Link>
                      </div>
                      <strong>{money(item.price)}</strong>
                    </div>
                  );
                })}
                <div className="order-footer">
                  <span>
                    Total <strong>{money(b.total)}</strong> · No payment taken
                  </span>
                  {b.status === "confirmed" && (
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => setCancel(b)}
                    >
                      Cancel booking
                    </button>
                  )}
                </div>
              </article>
            ))
        ) : (
          <Empty
            icon={<CalendarDays />}
            title="No bookings yet."
            text="Your first hobby is waiting. Find it, pick a date, and we’ll keep the details right here."
            href="/discover"
            cta="Explore hobbies"
          />
        )}
      </div>
      {cancel && (
        <Modal title="Cancel this booking?" onClose={() => setCancel(null)}>
          <p>
            Cancel all {cancel.items.length} visits in booking {cancel.id}? Your
            spots will become available to someone else. No payment or refund is
            involved.
          </p>
          <button
            className="button orange full"
            disabled={busy}
            onClick={() =>
              void act("cancel", { id: cancel.id })
                .then(() => {
                  setCancel(null);
                  notify("Booking cancelled.");
                })
                .catch(() => {})
            }
          >
            Yes, cancel this demo booking
          </button>
          <button className="text-button full" onClick={() => setCancel(null)}>
            Keep booking
          </button>
        </Modal>
      )}
    </div>
  );
}
function SignInGate({
  text = "Sign in to see your bookings and saved activities.",
}: {
  text?: string;
}) {
  return (
    <div className="page-wrap">
      <Empty
        icon={<UserRound />}
        title="Sign in to continue."
        text={text}
        href="/login"
        cta="Sign in or try a demo profile"
      />
    </div>
  );
}
function Crews() {
  const { state } = useApp();
  const [filter, setFilter] = useState("");
  return (
    <div className="page-wrap crews-page">
      <PageIntro
        eyebrow="IT’S A LITTLE BETTER TOGETHER · 18+"
        title="Find your crew."
        description="Meet a small group and try an activity together. Crews are for adults 18+."
      >
        <ButtonLink href="/crews/create">
          Start a crew <Plus size={18} />
        </ButtonLink>
      </PageIntro>
      <div className="crew-banner">
        <div>
          <Users size={30} />
          <h2>
            Come for the hobby.
            <br />
            Stay for the company.
          </h2>
          <p>
            No big groups. No awkward icebreakers.
            <br />
            Just a few people saying “let’s try it”.
          </p>
          <span className="pill">Adults 18+ · Demo communities</span>
        </div>
        <img
          src={asset("crew-running")}
          alt="People enjoying a run outdoors"
          width={900}
          height={600}
        />
        <span className="crew-banner-star" aria-hidden="true">
          ✳
        </span>
      </div>
      <div className="section-heading">
        <h2>Crews near you</h2>
        <span className="subtle-note">
          Illustrative groups · No real participants
        </span>
      </div>
      <div className="filter-categories">
        <button
          className={"chip " + (!filter ? "selected" : "")}
          onClick={() => setFilter("")}
        >
          All crews
        </button>
        {categories.slice(0, 6).map((c) => (
          <button
            className={"chip " + (filter === c.id ? "selected" : "")}
            key={c.id}
            onClick={() => setFilter(c.id)}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="crew-grid">
        {state.crews
          .filter(
            (c) => c.status === "active" && (!filter || c.category === filter),
          )
          .map((c) => (
            <CrewCard key={c.id} crew={c} />
          ))}
      </div>
      {!state.crews.some((c) => !filter || c.category === filter) && (
        <Empty
          title="No crews yet."
          text="No groups in this category yet. You could be the one to start something good."
          href="/crews/create"
          cta="Start a crew"
        />
      )}
      <div className="friendly-note">
        <ShieldCheck />
        <p>
          Crews are 18+ in this prototype. Demo profiles use a declared age,
          rather than verified identity. Activity bookings are separate from
          joining a crew. Please meet at public venues and report anything that
          feels wrong.
        </p>
      </div>
    </div>
  );
}
function CrewDetail({ id }: { id: string }) {
  const { state, act, busy, notify } = useApp();
  const c = state.crews.find((c) => c.id === id)!;
  const [report, setReport] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const joined = !!state.user && c.members.includes(state.user.id);
  return (
    <div className="page-wrap crew-detail">
      <Link className="back-link" href="/crews">
        <ArrowLeft size={16} />
        All crews
      </Link>
      <div className="crew-detail-layout">
        <img
          className="crew-detail-photo"
          src={asset(c.image)}
          alt={c.title}
          width={1100}
          height={800}
        />
        <div className="crew-detail-copy">
          <span className="eyebrow">A LITTLE COMPANY · DEMO CREW · 18+</span>
          <h1>{c.title}</h1>
          <p>{c.description}</p>
          <div className="crew-detail-facts">
            <span>
              <MapPin size={18} />
              {c.district}, Antwerp
            </span>
            <span>
              <CalendarDays size={18} />
              {dateLabel(c.date)}
            </span>
            <span>
              <Users size={18} />
              {c.capacity - c.members.length} of {c.capacity} spots available
            </span>
          </div>
          <div className="demo-notice">
            <ShieldCheck size={20} />
            <p>
              Meet at a public venue. Your activity ticket is booked separately.
              No real participants are represented in this demo.
            </p>
          </div>
          {state.user ? (
            <button
              className="button orange full"
              disabled={busy || (!joined && c.members.length >= c.capacity)}
              onClick={() => {
                setError("");
                void act(joined ? "crewLeave" : "crewJoin", { id: c.id })
                  .then(() =>
                    notify(
                      joined ? "You’ve left the crew." : "You joined the crew.",
                    ),
                  )
                  .catch((e) => setError(e.message));
              }}
            >
              {joined
                ? "Leave this crew"
                : c.members.length >= c.capacity
                  ? "This crew is full"
                  : "Join this crew · 18+"}
              {joined ? <LogOut size={17} /> : <Users size={17} />}
            </button>
          ) : (
            <ButtonLink href={"/login?next=/crews/" + c.id} className="full">
              Sign in to join · 18+ <Arrow />
            </ButtonLink>
          )}
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="text-button report-button"
            onClick={() => setReport(true)}
          >
            <Flag size={14} />
            Report this crew
          </button>
        </div>
      </div>
      {report && (
        <Modal title="Tell us what happened." onClose={() => setReport(false)}>
          <p>
            Help keep the community welcoming. Please describe the issue without
            sharing personal contact details.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void act("report", { id: c.id, reason })
                .then(() => {
                  setReport(false);
                  notify("Your report is saved for the demo moderator.");
                })
                .catch(() => {});
            }}
          >
            <label>
              What would you like to report?
              <textarea
                minLength={10}
                maxLength={1000}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <button
              className="button orange full"
              disabled={busy || !state.user}
            >
              Send report <Arrow />
            </button>
            {!state.user && (
              <p>
                <Link className="text-link" href="/login">
                  Sign in to submit a report
                </Link>
              </p>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}
function CrewCreate() {
  const { state, act, busy } = useApp();
  const router = useRouter();
  const [error, setError] = useState("");
  if (!state.user)
    return (
      <SignInGate text="Sign in with an adult demo profile to start a crew." />
    );
  return (
    <div className="page-wrap narrow-page">
      <PageIntro
        eyebrow="CREATE A CREW · 18+"
        title="Create a crew."
        description="Bring a few curious people together. Choose a hobby, a public meeting place and a time."
      />
      <form
        className="form-card"
        onSubmit={(e) => {
          e.preventDefault();
          setError("");
          const f = new FormData(e.currentTarget);
          void act("crewCreate", Object.fromEntries(f))
            .then((id) => router.push("/crews/" + id))
            .catch((e) => setError(e.message));
        }}
      >
        <label>
          Your crew’s name
          <input
            name="title"
            placeholder="The wonderfully average painters"
            required
            minLength={4}
            maxLength={60}
          />
        </label>
        <div className="form-grid">
          <label>
            Hobby
            <select name="category">
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Neighbourhood
            <select name="district">
              {["Centrum", "Zuid", "Berchem", "Borgerhout", "Linkeroever"].map(
                (d) => (
                  <option key={d}>{d}</option>
                ),
              )}
            </select>
          </label>
        </div>
        <label>
          About your crew
          <textarea
            name="description"
            placeholder="What will you try? Where will you meet? Make beginners feel welcome."
            required
            minLength={20}
            maxLength={600}
          />
        </label>
        <div className="form-grid">
          <label>
            When
            <input type="datetime-local" name="date" required />
          </label>
          <label>
            Group size
            <input
              type="number"
              name="capacity"
              min={2}
              max={20}
              defaultValue={6}
              required
            />
          </label>
        </div>
        <p className="subtle-note">
          18+ only. Use public venues and keep personal information private.
          Declared age is checked on the server in this demo.
        </p>
        {error && (
          <p role="alert" className="inline-error">
            {error}
          </p>
        )}
        <button className="button orange full" disabled={busy}>
          Start something good <Arrow />
        </button>
      </form>
    </div>
  );
}
function Auth({ register = false }: { register?: boolean }) {
  const { act, busy } = useApp();
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState("");
  const rawNext = params.get("next") || "/profile";
  const next =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/profile";
  function submit(action: string, input: unknown) {
    setError("");
    void act(action, input)
      .then(() => router.push(next))
      .catch((e) => setError(e.message));
  }
  return (
    <div className="auth-page page-wrap">
      <div className="auth-content">
        <span className="eyebrow">YOUR HOBLY ACCOUNT</span>
        <h1>{register ? "Create your account." : "Welcome back."}</h1>
        <p>
          {register
            ? "Save your bookings and follow the hobbies you enjoy."
            : "Sign in to see your bookings and saved activities."}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit(
              register ? "register" : "login",
              Object.fromEntries(new FormData(e.currentTarget)),
            );
          }}
        >
          {register && (
            <label>
              Your name
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={60}
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <input
              name="password"
              type="password"
              autoComplete={register ? "new-password" : "current-password"}
              required
              minLength={8}
              maxLength={128}
              placeholder="At least 8 characters"
            />
          </label>
          {register && (
            <label>
              Date of birth
              <input name="birthDate" type="date" required />
              <small>
                Accounts are 16+. Crews are 18+. Your declared age is used in
                this demo.
              </small>
            </label>
          )}
          {error && (
            <p className="inline-error" role="alert">
              {error}
            </p>
          )}
          <button className="button orange full" disabled={busy}>
            {register ? "Create account" : "Sign in"}
            <Arrow />
          </button>
        </form>
        <p className="auth-toggle">
          {register ? "Already have an account?" : "New to Hobly?"}{" "}
          <Link
            className="text-link"
            href={
              (register ? "/login" : "/register") +
              "?next=" +
              encodeURIComponent(next)
            }
          >
            {register ? "Sign in" : "Create an account"}
          </Link>
        </p>
        <details className="demo-profiles">
          <summary>
            Explore with a demo account <ChevronDown size={16} />
          </summary>
          <div className="demo-profile-grid">
            {[
              ["customer", "Alex", "Customer · 18+"],
              ["under18", "Jamie", "Customer · under 18"],
              ["provider", "Robin", "Provider"],
              ["admin", "Morgan", "Administrator"],
            ].map(([id, name, role]) => (
              <button
                disabled={busy}
                key={id}
                onClick={() => submit("demoLogin", { id })}
              >
                <span className="avatar">{name[0]}</span>
                <span>
                  <strong>{name}</strong>
                  <small>{role}</small>
                </span>
                <Arrow size={15} />
              </button>
            ))}
          </div>
          <p className="subtle-note">
            Local demo accounts only. No real personal information needed.
          </p>
        </details>
      </div>
      <div className="auth-art" aria-hidden="true">
        <img
          className="auth-pottery-photo"
          src={asset("auth-pottery")}
          alt=""
          width={1000}
          height={1500}
        />
        <div className="auth-photo-tint" />
        <div className="auth-art-caption">
          <span>AT THE WHEEL</span>
          <strong>
            Make time
            <br />
            to make.
          </strong>
          <small>Illustrative photo · demo activities</small>
        </div>
        <img
          className="auth-art-flower"
          src={asset("nature")}
          alt=""
          width={250}
          height={250}
        />
      </div>
    </div>
  );
}
function Profile() {
  const { state, act, busy, notify } = useApp();
  const router = useRouter();
  const u = state.user;
  if (!u) return <SignInGate />;
  const upcoming = state.bookings.filter(
    (booking) => booking.userId === u.id && booking.status === "confirmed",
  ).length;
  return (
    <div className="page-wrap profile-page">
      <section className="profile-stage">
        <div className="profile-stage-copy">
          <span className="eyebrow">YOUR LITTLE CORNER OF HOBLY</span>
          <h1>Hello, {u.name}.</h1>
          <p>
            Good things start with trying. Your plans, favourites and next
            little adventures live here.
          </p>
        </div>
        <div className="profile-stage-art" aria-hidden="true">
          <img
            className="profile-stage-paint"
            src={asset("art")}
            alt=""
            width={270}
            height={270}
          />
          <img
            className="profile-stage-yarn"
            src={asset("crafts")}
            alt=""
            width={235}
            height={235}
          />
          <span className="profile-stage-scribble">✳</span>
        </div>
      </section>
      <div className="profile-layout">
        <div className="profile-summary">
          <div className="profile-summary-person">
            <span className="avatar large">{u.name[0]}</span>
            <div>
              <span className="eyebrow">YOUR PROFILE</span>
              <h2>{u.name}</h2>
              <p>{u.email}</p>
            </div>
          </div>
          <span className="status-badge">{u.role} · demo profile</span>
          <div className="profile-snapshot" aria-label="Your activity">
            <div>
              <strong>{upcoming}</strong>
              <span>
                Upcoming
                <br />
                bookings
              </span>
            </div>
            <div>
              <strong>{u.favorites.length}</strong>
              <span>
                Saved
                <br />
                hobbies
              </span>
            </div>
          </div>
          <span className="profile-links-label eyebrow">
            A GOOD PLACE TO GO NEXT
          </span>
          <div className="profile-nav">
            {[
              [
                "My bookings",
                "See your plans and dates",
                "/bookings",
                CalendarDays,
              ],
              [
                "Saved hobbies",
                "The things that caught your eye",
                "/favorites",
                Heart,
              ],
              ["Find a crew · 18+", "Try something together", "/crews", Users],
              ...(u.role === "provider"
                ? [
                    [
                      "Provider dashboard",
                      "Manage your activities",
                      "/provider/dashboard",
                      Package,
                    ],
                  ]
                : []),
              ...(u.role === "admin"
                ? [
                    [
                      "Moderation dashboard",
                      "Review demo activity",
                      "/admin",
                      ShieldCheck,
                    ],
                  ]
                : []),
            ].map(([label, description, href, Icon]) => {
              const I = Icon as typeof Heart;
              return (
                <Link key={String(href)} href={String(href)}>
                  <span className="profile-nav-icon">
                    <I size={19} />
                  </span>
                  <span className="profile-nav-copy">
                    <strong>{String(label)}</strong>
                    <small>{String(description)}</small>
                  </span>
                  <Arrow size={17} />
                </Link>
              );
            })}
          </div>
          <button
            className="text-button"
            onClick={() =>
              void act("logout")
                .then(() => {
                  router.push("/");
                  notify("Signed out.");
                })
                .catch(() => {})
            }
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
        <form
          className="form-card"
          onSubmit={(e) => {
            e.preventDefault();
            void act("profile", {
              name: new FormData(e.currentTarget).get("name"),
            })
              .then(() => notify("Changes saved."))
              .catch(() => {});
          }}
        >
          <div className="profile-form-head">
            <div>
              <span className="eyebrow">THE ESSENTIALS</span>
              <h2>Your details.</h2>
              <p>
                Keep your name up to date. The rest stays with your account.
              </p>
            </div>
            <img
              src={asset("nature")}
              alt=""
              width={100}
              height={100}
              aria-hidden="true"
            />
          </div>
          <label>
            Your name
            <input
              name="name"
              defaultValue={u.name}
              minLength={2}
              maxLength={60}
              required
            />
          </label>
          <label>
            Email address
            <input type="email" value={u.email} readOnly />
          </label>
          <label>
            Date of birth
            <input type="date" value={u.birthDate} readOnly />
            <small>
              Declared age is set at registration. Contact support if it needs
              correction.
            </small>
          </label>
          <button className="button orange" disabled={busy}>
            Save changes <Check size={17} />
          </button>
        </form>
      </div>
    </div>
  );
}
function ProviderDashboard() {
  const { state, act, busy, notify } = useApp();
  const u = state.user;
  const [edit, setEdit] = useState<Activity | "new" | null>(null);
  if (!u)
    return (
      <SignInGate text="Sign in with Robin’s provider demo profile to manage activities." />
    );
  if (u.role !== "provider") return <AccessDenied />;
  const activities = state.activities.filter((a) => a.providerId === u.id);
  const completed = state.bookings.filter((b) => b.status === "completed");
  const gmv = completed.reduce((s, b) => s + b.total, 0);
  const commission = Math.round(gmv * pricing.commission);
  return (
    <div className="page-wrap dashboard">
      <PageIntro
        eyebrow="FOR THE PEOPLE WHO MAKE IT HAPPEN · DEMO"
        title="Business overview"
        description="Your activities, your new beginners, your next chapter."
      >
        <button className="button orange" onClick={() => setEdit("new")}>
          Add an activity <Plus size={17} />
        </button>
      </PageIntro>
      <div className="metrics">
        {[
          ["Completed GMV", money(gmv)],
          ["Hobly commission · 15%", money(commission)],
          ["Provider earnings*", money(gmv - commission)],
          ["Bookings", String(state.bookings.length)],
        ].map(([label, value]) => (
          <div key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>From demo records</small>
          </div>
        ))}
      </div>
      <p className="subtle-note">
        *Before processing fees, refunds and taxes. Only completed bookings
        accrue commission in this demo.
      </p>
      <div className="dashboard-section">
        <h2>Your activities</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Activity</th>
                <th>First try</th>
                <th>Status</th>
                <th>Next session</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {activities.map((a) => (
                <tr key={a.id}>
                  <td>
                    <strong>{a.title}</strong>
                    <small>{a.hobby}</small>
                  </td>
                  <td>{money(a.price)}</td>
                  <td>
                    <span className="status-badge">{a.status}</span>
                  </td>
                  <td>
                    {a.sessions[0]
                      ? dateLabel(a.sessions[0].start)
                      : "No dates"}
                  </td>
                  <td>
                    <button className="text-button" onClick={() => setEdit(a)}>
                      Edit <Arrow size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <div className="dashboard-section">
        <h2>A plan for your next chapter.</h2>
        <p>
          Basic listings stay free. A subscription gives providers additional
          tools in a future pilot.
        </p>
        <div className="plan-grid">
          {(["free", "introductory", "standard"] as const).map((plan) => (
            <button
              className={"plan-card " + (u.plan === plan ? "selected" : "")}
              key={plan}
              disabled={busy}
              onClick={() =>
                void act("providerPlan", { plan })
                  .then(() =>
                    notify("Demo subscription updated. No payment taken."),
                  )
                  .catch(() => {})
              }
            >
              <span>
                {plan === "free"
                  ? "Get started"
                  : plan === "introductory"
                    ? "Introductory"
                    : "Standard"}
              </span>
              <strong>
                {plan === "free" ? "Free" : money(pricing[plan])}
                <small>{plan === "free" ? "basic listings" : "/ month"}</small>
              </strong>
              <span>
                {u.plan === plan ? (
                  <>
                    <Check size={16} />
                    Current demo plan
                  </>
                ) : (
                  "Choose demo plan"
                )}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="dashboard-section">
        <h2>People trying something new.</h2>
        {state.bookings.length ? (
          state.bookings.map((b) => (
            <div className="admin-row" key={b.id}>
              <div>
                <strong>{b.id}</strong>
                <span>{b.items.map((i) => i.title).join(", ")}</span>
              </div>
              <span className="status-badge">{b.status}</span>
              <strong>{money(b.total)}</strong>
            </div>
          ))
        ) : (
          <p className="muted">Your first demo booking will appear here.</p>
        )}
      </div>
      {edit && (
        <Modal
          title={edit === "new" ? "New activity" : "Edit activity"}
          onClose={() => setEdit(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const f = Object.fromEntries(new FormData(e.currentTarget));
              void act("providerActivity", {
                ...f,
                price: Math.round(Number(f.priceEuro) * 100),
                id: edit === "new" ? "new" : edit.id,
              })
                .then(() => {
                  setEdit(null);
                  notify(
                    edit === "new"
                      ? "Activity saved for moderator review."
                      : "Your activity is updated.",
                  );
                })
                .catch(() => {});
            }}
          >
            <label>
              Activity title
              <input
                name="title"
                defaultValue={edit === "new" ? "" : edit.title}
                required
                minLength={5}
                maxLength={100}
              />
            </label>
            <div className="form-grid">
              <label>
                First-try price (€)
                <input
                  type="number"
                  name="priceEuro"
                  step="0.01"
                  defaultValue={edit === "new" ? 15 : edit.price / 100}
                  min={8}
                  max={20}
                  required
                />
              </label>
              <label>
                Seats per session
                <input
                  type="number"
                  name="capacity"
                  defaultValue={edit === "new" ? 8 : edit.sessions[0]?.capacity}
                  min={1}
                  max={30}
                  required
                />
              </label>
            </div>
            <label>
              First session · Europe/Brussels
              <input
                name="date"
                type="datetime-local"
                defaultValue={
                  edit === "new" ? "" : brusselsInput(edit.sessions[0].start)
                }
                required
              />
            </label>
            <label>
              About the activity
              <textarea
                name="description"
                minLength={20}
                maxLength={1200}
                required
                defaultValue={edit === "new" ? "" : edit.description}
              />
            </label>
            <div className="form-grid">
              <label>
                Language
                <select
                  name="language"
                  defaultValue={edit === "new" ? "English" : edit.language}
                >
                  <option>English</option>
                  <option>Dutch</option>
                </select>
              </label>
              <label>
                Minimum age
                <input
                  type="number"
                  name="minAge"
                  min={16}
                  max={99}
                  defaultValue={edit === "new" ? 16 : edit.minAge}
                />
              </label>
            </div>
            <button className="button orange full" disabled={busy}>
              Save experience <Check size={17} />
            </button>
          </form>
        </Modal>
      )}
    </div>
  );
}
function AccessDenied() {
  return (
    <div className="page-wrap">
      <Empty
        icon={<ShieldCheck />}
        title="Provider account required."
        text="This workspace needs the appropriate role. You can try the provider or administrator demo profile from sign in."
        href="/login"
        cta="Choose a demo profile"
      />
    </div>
  );
}
function Admin() {
  const { state, act, busy, notify } = useApp();
  const [tab, setTab] = useState("activities");
  if (!state.user) return <SignInGate />;
  if (state.user.role !== "admin") return <AccessDenied />;
  const action = (a: string, id: string) =>
    void act(a, { id })
      .then(() => notify("Demo change saved to the audit log."))
      .catch(() => {});
  return (
    <div className="page-wrap dashboard">
      <PageIntro
        eyebrow="KEEPING A LITTLE GOOD IN THE COMMUNITY · DEMO"
        title="Admin dashboard"
        description="Review demo providers, listings, groups and reports. Every change leaves a record."
      />
      <div className="filter-categories">
        {[
          "activities",
          "providers",
          "users",
          "crews",
          "reports",
          "bookings",
          "audit",
        ].map((t) => (
          <button
            key={t}
            className={"chip " + (tab === t ? "selected" : "")}
            onClick={() => setTab(t)}
          >
            {t[0].toUpperCase() + t.slice(1)}
            {t === "reports" &&
            state.reports.filter((r) => r.status === "open").length > 0
              ? " · " + state.reports.filter((r) => r.status === "open").length
              : ""}
          </button>
        ))}
      </div>
      <div className="dashboard-section">
        {tab === "activities" &&
          state.activities.map((a) => (
            <div className="admin-row" key={a.id}>
              <div>
                <strong>{a.title}</strong>
                <span>
                  {a.providerId} · {money(a.price)}
                </span>
              </div>
              <span className="status-badge">{a.status}</span>
              <button
                className="button small outline"
                disabled={busy}
                onClick={() => action("adminActivity", a.id)}
              >
                {a.status === "published" ? "Hide" : "Publish"}
              </button>
            </div>
          ))}
        {tab === "providers" &&
          state.providers.map((p) => (
            <div className="admin-row" key={p.id}>
              <div>
                <strong>{p.name}</strong>
                <span>
                  {p.verified
                    ? "Verified in demo only"
                    : "Awaiting demo review"}
                </span>
              </div>
              <button
                className="button small outline"
                disabled={busy}
                onClick={() => action("adminProvider", p.id)}
              >
                {p.verified ? "Revoke demo verification" : "Verify in demo"}
              </button>
            </div>
          ))}
        {tab === "users" &&
          state.profiles.map((p) => (
            <div className="admin-row" key={p.id}>
              <div>
                <strong>{p.name}</strong>
                <span>
                  {p.role} · {p.email}
                </span>
              </div>
              <span className="status-badge">{p.status}</span>
              <button
                className="button small outline"
                disabled={busy || p.id === state.user?.id}
                onClick={() => action("adminUser", p.id)}
              >
                {p.status === "active" ? "Suspend" : "Reactivate"}
              </button>
            </div>
          ))}
        {tab === "crews" &&
          state.crews.map((c) => (
            <div className="admin-row" key={c.id}>
              <div>
                <strong>{c.title}</strong>
                <span>
                  {c.members.length} / {c.capacity} · {c.status}
                </span>
              </div>
              <button
                className="button small outline"
                disabled={busy}
                onClick={() => action("adminCrew", c.id)}
              >
                {c.status === "active" ? "Hide" : "Restore"}
              </button>
            </div>
          ))}
        {tab === "reports" &&
          (state.reports.length ? (
            state.reports.map((r) => (
              <div className="admin-row" key={r.id}>
                <div>
                  <strong>
                    {state.crews.find((c) => c.id === r.crewId)?.title}
                  </strong>
                  <p>{r.reason}</p>
                  <span>
                    {r.userId} · {dateLabel(r.createdAt)}
                  </span>
                </div>
                <span className="status-badge">{r.status}</span>
                <button
                  className="button small outline"
                  disabled={busy || r.status === "resolved"}
                  onClick={() => action("adminReport", r.id)}
                >
                  Resolve
                </button>
              </div>
            ))
          ) : (
            <p>No reports to review.</p>
          ))}
        {tab === "bookings" &&
          (state.bookings.length ? (
            state.bookings.map((b) => (
              <div className="admin-row" key={b.id}>
                <div>
                  <strong>{b.id}</strong>
                  <span>
                    {b.userId} · {b.items.length} visits · {money(b.total)}
                  </span>
                </div>
                <span className="status-badge">{b.status}</span>
                <button
                  className="button small outline"
                  disabled={busy || b.status !== "confirmed"}
                  onClick={() => action("adminComplete", b.id)}
                >
                  Complete in demo
                </button>
              </div>
            ))
          ) : (
            <p>No demo bookings yet.</p>
          ))}
        {tab === "audit" &&
          (state.audit.length ? (
            state.audit
              .slice()
              .reverse()
              .map((a) => (
                <div className="admin-row" key={a.id}>
                  <div>
                    <strong>{a.action}</strong>
                    <span>
                      {a.actorId} → {a.target} · {a.result}
                    </span>
                  </div>
                  <span>{dateLabel(a.createdAt)}</span>
                </div>
              ))
          ) : (
            <p>Administrative changes will be recorded here.</p>
          ))}
      </div>
    </div>
  );
}
const info: Record<
  string,
  {
    eyebrow: string;
    title: string;
    description: string;
    sections: [string, string][];
  }
> = {
  about: {
    eyebrow: "ABOUT HOBLY",
    title: "More doing. More you.",
    description:
      "Hobly helps you try the hobbies you have been meaning to explore.",
    sections: [
      [
        "A clear first step",
        "Hobly is a prototype for discovering beginner-friendly activities in Antwerp. We bring practical details, clear prices and available dates together.",
      ],
      [
        "Your first try, without the guesswork.",
        "Find an experience, read your First-Try Card, choose a session and make a demo booking. Your checklist explains what to bring, what is included and how to get ready.",
      ],
      [
        "Three chances to surprise yourself.",
        "The €39.99 Discovery Bundle includes one session in each of three different hobbies. The €74.99 Extended Bundle includes two sessions per hobby. Choose your own activities and dates.",
      ],
      [
        "Join a crew if you want company",
        "Crews help adults aged 18+ find a small group to try something together. All groups, participants, providers and availability in this version are demonstration data. We have no confirmed commercial partners or live payments.",
      ],
    ],
  },
  help: {
    eyebrow: "HELP & FAQS",
    title: "You bring the questions.",
    description:
      "Find practical answers about bookings, bundles and eligibility.",
    sections: [
      [
        "Do I need any experience?",
        "No. These demo experiences are designed for complete beginners. Each First-Try Card explains the minimum age, language, equipment and preparation.",
      ],
      [
        "What is in a Discovery Bundle?",
        "Three different hobbies and one dated session for each, for €39.99. Extended includes two distinct sessions for each hobby, for €74.99. You are booking visits, rather than receiving a physical kit.",
      ],
      [
        "How do I cancel?",
        "Open My bookings and select Cancel booking. Cancellation is available until 24 hours before the first visit and releases all seats in the order. The demo does not charge or refund real money.",
      ],
      [
        "Can I join a crew at 16 or 17?",
        "You can browse Crews, but creating and joining a group is restricted to adult profiles, aged 18+. You can still book age-appropriate activities. The server checks these rules.",
      ],
      [
        "Why did a session become full?",
        "Seats are checked again when confirming your booking. If a date fills up while you browse, choose a different date. All visits in a bundle are confirmed together.",
      ],
      [
        "Does anything cost real money?",
        "This is a local demo. No payment details, messages or real-world reservations are involved. Create a test account or select a labelled demo profile to explore.",
      ],
    ],
  },
  privacy: {
    eyebrow: "PRIVACY",
    title: "Your details, handled with care.",
    description:
      "Prototype privacy information. This version runs as a local demonstration.",
    sections: [
      [
        "What this demo stores",
        "The local server stores test profiles, hashed passwords, opaque session tokens, favourites, bookings, crew membership, reports and administrative logs. Use fictional information. Your bag is stored in this browser’s local storage.",
      ],
      [
        "Who can see it",
        "Customers see their own bookings. Providers see bookings for their own activities. Demo administrators can inspect records and moderate accounts. Public crew pages show group information and counts, rather than member names or contact details.",
      ],
      [
        "Cookies and offline storage",
        "An HTTP-only session cookie keeps you signed in for up to seven days. The service worker caches static assets and an offline page. Personal account pages and booking requests are never stored in the shared offline cache. No advertising or analytics trackers are included.",
      ],
      [
        "Managing demo data",
        "Sign out from your profile to revoke the session. A developer can reset all demo data with the documented demo reset command. Commercial retention periods, legal basis, deletion workflows and controller contact details must be agreed before a public pilot.",
      ],
    ],
  },
  terms: {
    eyebrow: "DEMO TERMS",
    title: "The small print, simply.",
    description:
      "Demo terms. No commercial activity or real-world reservations are created here.",
    sections: [
      [
        "What you are trying",
        "Hobly is a local demonstration of an activity marketplace in Antwerp. Listings, venue addresses, session availability, participants and transactions are fixtures. They do not represent verified providers or confirmed partnerships.",
      ],
      [
        "Bookings and cancellation",
        "A demo First Try represents one session at the displayed price. Discovery represents three different hobbies and three sessions; Extended represents three hobbies and six sessions. Cancellation is available until 24 hours before the first visit and applies to the whole order. Prices are EUR and dates use Europe/Brussels.",
      ],
      [
        "Eligibility and community",
        "Accounts are available from age 16. Each activity may have a higher age threshold. Creating and joining Crews is limited to 18+. Declared dates of birth are checked in the local demo; commercial identity verification remains to be implemented. Please keep reports constructive and personal data private.",
      ],
      [
        "Before a commercial launch",
        "Provider agreements, verified prices and venues, consumer terms, payment processing, refunds, tax treatment, insurance and suitable safety procedures need review before a paid pilot. No live Stripe charges, payouts or real emails are enabled.",
      ],
    ],
  },
  contact: {
    eyebrow: "CONTACT",
    title: "Let’s start with hello.",
    description:
      "Have a question about trying a new hobby, or an idea for Hobly?",
    sections: [
      [
        "Exploring the prototype?",
        "Our Help page explains demo bookings, bundles, eligibility and cancellation. Every action here uses example data and no real messages are sent.",
      ],
      [
        "Want to offer an experience?",
        "Visit For providers to learn about free basic listings and the proposed 15% commission on completed bookings. You can explore the provider demo dashboard from the sign-in page.",
      ],
      [
        "A local demo, built for feedback",
        "Share feedback directly with the Hobly team presenting this prototype. A verified contact address and support channel will be added before the pilot opens.",
      ],
    ],
  },
  providers: {
    eyebrow: "FOR THE PEOPLE BEHIND THE PASSIONS",
    title: "Their first try. Your next regular.",
    description:
      "You run the activity. Hobly helps people discover and book it.",
    sections: [
      [
        "Manage activities in one place",
        "List your beginner-friendly sessions, show people what to expect, manage your capacity and see bookings in one place. These are demo tools; no commercial providers have been onboarded.",
      ],
      [
        "Start small. Keep basic listings free.",
        "The proposed model keeps basic listings free and takes 15% from completed bookings. Optional provider tools are priced at €14.99/month during the introductory period and €39.99/month at the standard rate. These subscriptions are separate from your club’s own memberships.",
      ],
      [
        "Make the first visit feel easy.",
        "Share practical preparation details, language, age requirements, available dates and the equipment you provide. Your First-Try Card helps beginners arrive with confidence.",
      ],
      [
        "A considered pilot, one step at a time.",
        "Provider verification, signed commercial terms, Stripe Connect onboarding, tax treatment and refund arrangements must be completed before accepting real payments. Explore the labelled demo dashboard to see the proposed flow.",
      ],
    ],
  },
};
function AboutPage() {
  return (
    <div className="page-wrap about-page">
      <section className="about-hero">
        <div className="about-hero-copy">
          <span className="eyebrow">ABOUT HOBLY · ANTWERP</span>
          <h1>
            More doing.
            <br />
            <span>More you.</span>
          </h1>
          <p>
            For the hobby you have been meaning to try, the people you might
            meet, and the good stories that start with showing up.
          </p>
          <ButtonLink href="/discover" variant="cream">
            Find your first try <Arrow />
          </ButtonLink>
        </div>
        <div className="about-hero-art" aria-hidden="true">
          <div className="about-hero-photo">
            <img src={asset("crew-creative")} alt="" width={900} height={600} />
          </div>
          <img
            className="about-hero-torus"
            src={asset("hobly-torus-3d")}
            alt=""
            width={420}
            height={420}
          />
          <span className="about-hero-sticker">
            GO ON.
            <br />
            GIVE IT
            <br />A TRY.
          </span>
        </div>
      </section>
      <section className="about-manifesto">
        <span className="eyebrow">WHAT WE BELIEVE</span>
        <h2>The first time should feel like an invitation.</h2>
        <p>
          Hobly brings beginner-friendly activities, clear prices, available
          dates and practical details into one place. You choose the thing that
          sounds fun; we help make the first step feel easier.
        </p>
        <img
          src={asset("nature")}
          alt=""
          width={160}
          height={160}
          aria-hidden="true"
        />
      </section>
      <section className="about-path">
        <div className="about-path-heading">
          <span className="eyebrow">HOW IT WORKS</span>
          <h2>Start with a little curiosity.</h2>
        </div>
        <div className="about-path-grid">
          <article>
            <img
              src={asset("pottery")}
              alt="Hands shaping clay on a pottery wheel"
              width={620}
              height={440}
              loading="lazy"
            />
            <div>
              <span>01 · EXPLORE</span>
              <h3>Find your thing.</h3>
              <p>
                Browse activities made approachable for beginners. Each listing
                shows what you need to know before you go.
              </p>
            </div>
          </article>
          <article>
            <img
              src={asset("cooking-photo")}
              alt="Hands preparing fresh pasta"
              width={620}
              height={440}
              loading="lazy"
            />
            <div>
              <span>02 · BOOK</span>
              <h3>Make it a first try.</h3>
              <p>
                Read your First-Try Card, pick a date and see what to bring.
                Bookings on this site are a demo.
              </p>
            </div>
          </article>
          <article>
            <img
              src={asset("crew-running")}
              alt="Three friends jogging together"
              width={620}
              height={440}
              loading="lazy"
            />
            <div>
              <span>03 · SHOW UP</span>
              <h3>Come as you are.</h3>
              <p>
                Go solo or find an 18+ crew if you want company. No experience
                required.
              </p>
            </div>
          </article>
        </div>
      </section>
      <section className="about-bundle">
        <div className="about-bundle-art" aria-hidden="true">
          <img
            src={asset("bundle")}
            alt=""
            width={900}
            height={600}
            loading="lazy"
          />
        </div>
        <div className="about-bundle-copy">
          <span className="eyebrow">THREE WAYS IN. ONE BUNDLE.</span>
          <h2>Why stop at one?</h2>
          <p>
            Build your own mix of three different hobbies. Discovery gives you
            one session per hobby for €39.99. Extended gives you two sessions
            per hobby for €74.99.
          </p>
          <ButtonLink href="/bundles/build">
            Build your bundle <Arrow />
          </ButtonLink>
        </div>
      </section>
      <div className="about-demo-note">
        <ShieldCheck size={23} />
        <p>
          <strong>A note about this version.</strong> Hobly is a local
          prototype. Activities, crews, providers, availability and bookings
          shown here are demonstration data. There are no confirmed commercial
          partners or live payments.
        </p>
      </div>
    </div>
  );
}
function InfoPage({ name }: { name: string }) {
  if (name === "about") return <AboutPage />;
  const data = info[name] || info.about;
  return (
    <div className="page-wrap info-page">
      <PageIntro
        eyebrow={data.eyebrow}
        title={data.title}
        description={data.description}
      />
      {name === "providers" && (
        <div className="info-provider-cta">
          <ButtonLink href="/login?next=/provider/dashboard">
            Explore the provider demo <Arrow />
          </ButtonLink>
        </div>
      )}
      <div className="info-body">
        {data.sections.map(([title, text]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{text}</p>
          </section>
        ))}
      </div>
      <div className="mini-bundle">
        <Sparkles />
        <div>
          <h3>Ready to try something?</h3>
          <p>Let’s find your next first try.</p>
        </div>
        <ButtonLink href={name === "contact" ? "/help" : "/discover"}>
          {name === "contact" ? "Get help" : "Explore hobbies"} <Arrow />
        </ButtonLink>
      </div>
    </div>
  );
}

function SeasonalCollection({ id }: { id: Exclude<SeasonId, "default"> }) {
  const { state } = useApp();
  const activities = seasonalActivities(state, id, new Date());
  const season = seasons[id];
  const crew = id === "better-together";
  return (
    <section
      className="seasonal-collection"
      aria-labelledby="seasonal-collection-title"
    >
      <div className="seasonal-collection-heading">
        <div>
          <span className="eyebrow">A CURATED FIRST TRY</span>
          <h2 id="seasonal-collection-title">{season.collection}</h2>
          <p>{season.collectionNote}</p>
        </div>
        <Link className="text-link" href="/discover">
          Explore all hobbies <Arrow />
        </Link>
      </div>
      {activities.length > 0 && (
        <div className="seasonal-activity-grid">
          {activities.map((activity) => (
            <Link
              className="seasonal-activity"
              key={activity.id}
              href={`/activities/${activity.slug}`}
            >
              <div className="seasonal-activity-image">
                <img
                  src={asset(activity.image)}
                  alt={activityImageAlt(activity)}
                  width="500"
                  height="380"
                  loading="lazy"
                />
              </div>
              <div className="seasonal-activity-content">
                <span>
                  {activity.hobby} · {activity.district}
                </span>
                <h3>{activity.title}</h3>
                <div>
                  <strong>From {money(activity.price)}</strong>
                  <Arrow size={18} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
      <div className="seasonal-promo">
        <div>
          <span className="eyebrow">
            {crew
              ? "GOOD THINGS ARE BETTER TOGETHER"
              : "A LITTLE CURIOSITY GOES A LONG WAY"}
          </span>
          <h3>{crew ? "Find your people." : "Three hobbies. One bundle."}</h3>
          <p>
            {crew
              ? "Try something new with a small local crew."
              : `Try three different hobbies for ${money(pricing.discovery)}.`}
          </p>
        </div>
        <ButtonLink href={crew ? "/crews" : "/bundles/build"} variant="cream">
          {crew ? "Find your crew" : "Build your bundle"} <Arrow />
        </ButtonLink>
      </div>
    </section>
  );
}

function HomeCategories() {
  return (
    <section className="explore-section">
      <div className="section-heading">
        <h2>
          Explore hobbies<span className="heading-dot">.</span>
        </h2>
        <p>
          Discover a new activity.
          <br />
          Find a whole new side of you.
        </p>
        <Link className="text-link" href="/discover">
          View all hobbies <Arrow />
        </Link>
      </div>
      <div
        className="category-strip"
        aria-label="Hobby categories"
        tabIndex={0}
      >
        {categories.slice(0, 6).map((c) => (
          <Link
            key={c.id}
            href={"/discover/" + c.id}
            className={"category-poster category-" + c.id}
            style={{ "--poster-color": c.color } as React.CSSProperties}
          >
            <h3>
              {c.short.split("\n").map((s, i) => (
                <span key={i}>{s}</span>
              ))}
            </h3>
            <img src={asset(c.image)} alt="" width={300} height={300} />
            <span className="poster-arrow">
              <Arrow />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
function HomeBundle() {
  return (
    <section className="bundle-section">
      <div className="mobile-section-heading">
        <h2>Discovery Bundles</h2>
        <Link href="/bundles" aria-label="Explore Discovery Bundles">
          <Arrow />
        </Link>
      </div>
      <div className="bundle-promo">
        <Link
          className="mobile-bundle-target"
          href="/bundles/build"
          aria-label="Build your three-hobby Discovery Bundle"
        />
        <div className="bundle-copy">
          <span className="eyebrow">THREE HOBBIES, ONE PRICE</span>
          <h2>
            Three hobbies.
            <br />
            One bundle.
          </h2>
          <p>
            Your next favourite thing is out there.
            <br />
            Try three different hobbies for <strong>€39.99.</strong>
          </p>
          <ButtonLink href="/bundles/build">
            Build your bundle <Arrow />
          </ButtonLink>
        </div>
        <div className="bundle-art">
          <div className="bundle-glass" />
          <img
            src={asset("bundle")}
            alt="A playful orange Hobly box with yarn, paintbrushes and a camera, representing a bundle of three experiences"
            width="1536"
            height="1024"
            loading="lazy"
          />
          <div className="bundle-badge">
            <span>
              3 hobbies.
              <br />1 bundle.
            </span>
            <span className="badge-star">✳</span>
          </div>
        </div>
      </div>
      <p className="mobile-bundle-caption">
        3 different hobbies. 3 first tries. Just €39.99.
      </p>
    </section>
  );
}
function HomeCrews() {
  const { state } = useApp();
  return (
    <section className="crew-section">
      <div className="crew-intro">
        <span className="eyebrow">GOOD THINGS ARE BETTER TOGETHER</span>
        <h2>
          Join a crew<span className="heading-dot">.</span>
        </h2>
        <p>
          Find your people. Try something new.
          <br />
          Share the first step.
        </p>
        <ButtonLink href="/crews" variant="outline">
          Find your crew <Arrow />
        </ButtonLink>
        <span className="subtle-note">18+ · Demo communities</span>
      </div>
      <div className="crew-strip" tabIndex={0} aria-label="Featured crews">
        {state.crews.slice(0, 3).map((c) => (
          <CrewCard key={c.id} crew={c} compact />
        ))}
      </div>
      <Link
        className="crew-next round-button"
        href="/crews"
        aria-label="View all crews"
      >
        <Arrow />
      </Link>
    </section>
  );
}
function HomeSections() {
  const [mobile, setMobile] = useState(false);
  useEffect(() => {
    const media = matchMedia("(max-width:700px)");
    const update = () => setMobile(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return (
    <div className="home-sections">
      {mobile ? (
        <>
          <HomeBundle />
          <HomeCategories />
        </>
      ) : (
        <>
          <HomeCategories />
          <HomeBundle />
        </>
      )}
      <HomeCrews />
    </div>
  );
}
