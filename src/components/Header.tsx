import { useState, useMemo } from "react";
import { Search, User, ShoppingCart, Menu, X, ChevronRight, Heart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useLocation } from "react-router-dom";
import logo from "@/assets/logo-emporio-oficial.png";
import { useSearchProductsByName, useActiveCategories } from "@/hooks/useProducts";
import { useAuth } from "@/contexts/AuthContext";
import DeliveryModeToggle from "@/components/DeliveryModeToggle";

interface HeaderProps {
  cartCount: number;
  cartBounce: boolean;
}

const DEFAULT_NAV_LINKS = [
  { label: "Início", path: "/" },
  { label: "Empório Completo", path: "/loja" },
  { label: "Queijos", path: "/loja?categoria=queijo" },
  { label: "Doces", path: "/loja?categoria=doce" },
  { label: "Cachaças", path: "/loja?categoria=cachacas" },
  { label: "Ofertas", path: "/loja?ofertas=true" },
  { label: "Nossa História", path: "/sobre" },
];

const SearchDropdown = ({
  query,
  onSelect,
}: {
  query: string;
  onSelect: () => void;
}) => {
  const { data: products, isLoading } = useSearchProductsByName(query);
  const navigate = useNavigate();
  const sorted = products ?? [];

  if (query.length < 3) return null;
  if (isLoading)
    return (
      <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl z-50 p-4 text-sm text-muted-foreground text-center">
        Buscando delícias…
      </div>
    );
  if (sorted.length === 0)
    return (
      <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl z-50 p-4 text-sm text-muted-foreground text-center">
        Nenhum produto encontrado
      </div>
    );

  return (
    <motion.div
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4 }}
      transition={{ duration: 0.15 }}
      className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-xl shadow-2xl z-50 overflow-hidden max-h-[380px] overflow-y-auto"
    >
      {sorted.map((p) => (
        <button
          key={p.id}
          onMouseDown={(e) => {
            e.preventDefault();
            navigate(`/produto/${p.slug}`);
            onSelect();
          }}
          className="flex items-center gap-3 w-full px-3 py-2.5 hover:bg-muted/70 transition-colors text-left border-b border-border/40 last:border-0"
        >
          <img
            src={p.image_url}
            alt={p.name}
            className="w-11 h-11 rounded-lg object-cover flex-shrink-0 bg-muted border border-border/50"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
            <p className="text-xs text-muted-foreground">{p.weight}</p>
          </div>
          <span className="text-sm font-semibold text-foreground flex-shrink-0">
            R$ {p.price.toFixed(2).replace(".", ",")}
          </span>
        </button>
      ))}
      <button
        onMouseDown={(e) => {
          e.preventDefault();
          navigate(`/loja?q=${encodeURIComponent(query)}`);
          onSelect();
        }}
        className="w-full px-3 py-2.5 text-xs font-semibold text-secondary hover:bg-muted/70 transition-colors border-t border-border text-center bg-muted/30"
      >
        Ver todos os resultados →
      </button>
    </motion.div>
  );
};

const Header = ({ cartCount, cartBounce }: HeaderProps) => {
  const [search, setSearch] = useState("");
  const [focused, setFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { data: activeCategories } = useActiveCategories();

  const navLinks = useMemo(() => {
    if (!activeCategories || activeCategories.length === 0) {
      return DEFAULT_NAV_LINKS;
    }
    const catLinks = activeCategories.map((c) => ({
      label: c.name,
      path: `/loja?categoria=${c.slug}`,
    }));

    return [
      { label: "Início", path: "/" },
      { label: "Empório Completo", path: "/loja" },
      ...catLinks,
      { label: "Ofertas", path: "/loja?ofertas=true" },
      { label: "Nossa História", path: "/sobre" },
    ];
  }, [activeCategories]);

  const handleSearch = () => {
    const q = search.trim();
    if (q) {
      navigate(`/loja?q=${encodeURIComponent(q)}`);
      setSearch("");
      setFocused(false);
      setMobileMenuOpen(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
    if (e.key === "Escape") setFocused(false);
  };

  const clearAndClose = () => {
    setSearch("");
    setFocused(false);
  };

  const showDropdown = focused && search.trim().length >= 3;

  return (
    <>
      <header className="sticky top-0 z-50 bg-[#0c0c0c] border-b border-white/10 text-white shadow-md">
        <div className="container mx-auto flex items-center justify-between gap-2 sm:gap-3 lg:gap-4 py-2 sm:py-2.5 px-3 sm:px-4 lg:px-6">
          {/* Logo Oficial (Aumentada no mobile) */}
          <Link
            to="/"
            aria-label="Empório Minas — Início"
            className="flex-shrink-0 flex items-center hover:opacity-95 transition-opacity"
          >
            <img
              src={logo}
              alt="Empório Minas — Delícias De Minas Gerais"
              className="h-[48px] sm:h-13 md:h-14 w-auto object-contain drop-shadow-md"
            />
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden lg:flex items-center gap-5 xl:gap-7 text-xs xl:text-sm font-medium">
            {navLinks.map((link) => {
              const isActive =
                link.path === "/"
                  ? location.pathname === "/"
                  : location.pathname + location.search === link.path;
              return (
                <Link
                  key={link.label}
                  to={link.path}
                  className={`transition-colors py-1 relative hover:text-[#C98D1B] ${
                    isActive ? "text-[#C98D1B] font-semibold" : "text-white/90"
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.div
                      layoutId="activeNavIndicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#C98D1B] rounded-full"
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Barra de Busca Unificada (Mobile & Desktop em linha única) */}
          <div className="relative flex-1 min-w-0 max-w-[200px] xs:max-w-[240px] sm:max-w-xs lg:max-w-sm">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onKeyDown={handleKeyDown}
              placeholder="Busque seus produtos..."
              className="w-full pl-3 sm:pl-4 pr-8 sm:pr-9 py-1.5 md:py-2 rounded-full bg-white text-[#1A1613] text-xs lg:text-sm placeholder:text-muted-foreground placeholder:text-[11px] sm:placeholder:text-xs focus:outline-none focus:ring-2 focus:ring-[#C98D1B] shadow-inner transition-all truncate"
            />
            <button
              onClick={handleSearch}
              aria-label="Buscar"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-0.5"
            >
              <Search size={15} className="sm:w-4 sm:h-4" />
            </button>
            <AnimatePresence>
              {showDropdown && (
                <SearchDropdown query={search.trim()} onSelect={clearAndClose} />
              )}
            </AnimatePresence>
          </div>

          {/* Ícones de Ação à Direita (Minha Conta, Carrinho e Toggle Menu) */}
          <div className="flex items-center gap-1.5 sm:gap-3 lg:gap-4 flex-shrink-0">
            {/* User Account */}
            <Link
              to={user ? "/minha-conta" : "/entrar"}
              className="hidden sm:flex items-center gap-1.5 text-xs lg:text-sm font-medium text-white/90 hover:text-[#C98D1B] transition-colors py-1 px-2 rounded-full hover:bg-white/5"
            >
              <User size={18} />
              <span>{user ? "Minha Conta" : "Entrar"}</span>
            </Link>

            {/* Cart Icon with Badge */}
            <Link
              to="/carrinho"
              aria-label={`Carrinho com ${cartCount} itens`}
              className="relative p-1.5 sm:p-2 rounded-full hover:bg-white/10 transition-colors text-white"
              data-cart-icon
            >
              <motion.div
                animate={cartBounce ? { scale: [1, 1.3, 1] } : {}}
                transition={{ duration: 0.4 }}
              >
                <ShoppingCart size={22} />
              </motion.div>
              <span
                className={`absolute -top-0.5 -right-0.5 bg-[#C91F26] text-white text-[10px] font-bold w-4 h-4 sm:w-5 sm:h-5 rounded-full flex items-center justify-center border-2 border-[#0c0c0c] shadow-sm transition-transform ${
                  cartCount > 0 ? "scale-100" : "scale-90 opacity-90"
                }`}
              >
                {cartCount}
              </span>
            </Link>

            {/* Mobile Menu Button (Toggle) */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Abrir menu"
              className="lg:hidden p-1.5 sm:p-2 text-white hover:text-[#C98D1B] transition-colors"
            >
              {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
            </button>
          </div>
        </div>
      </header>

      {/* Barra do delivery: modo Entrega ou Retirada, sempre visível */}
      <div className="bg-[#FAF7F2] border-b border-[#EAE2D5]">
        <div className="container mx-auto flex items-center justify-between gap-3 px-3 sm:px-4 lg:px-6 py-2">
          <span className="text-xs sm:text-sm font-semibold text-[#1A1613]">
            Empório Minas Delivery
          </span>
          <DeliveryModeToggle variant="compact" />
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs"
            />
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="fixed top-0 bottom-0 left-0 w-4/5 max-w-xs bg-[#0c0c0c] text-white z-50 p-6 flex flex-col justify-between shadow-2xl border-r border-white/10"
            >
              <div>
                <div className="flex items-center justify-between pb-6 border-b border-white/10">
                  <img src={logo} alt="Empório Minas" className="h-10 w-auto" />
                  <button
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1 text-white/70 hover:text-white"
                  >
                    <X size={22} />
                  </button>
                </div>

                <nav className="mt-6 flex flex-col gap-1">
                  {navLinks.map((link) => (
                    <Link
                      key={link.label}
                      to={link.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center justify-between py-3 px-3 rounded-lg text-sm font-medium text-white/90 hover:bg-white/10 hover:text-[#C98D1B] transition-colors"
                    >
                      <span>{link.label}</span>
                      <ChevronRight size={16} className="text-white/40" />
                    </Link>
                  ))}
                </nav>
              </div>

              <div className="pt-6 border-t border-white/10 space-y-3 text-sm">
                <Link
                  to={user ? "/minha-conta" : "/entrar"}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2 text-white/90 hover:text-[#C98D1B] transition-colors"
                >
                  <User size={18} />
                  <span>{user ? "Minha Conta" : "Entrar / Cadastrar"}</span>
                </Link>
                <p className="text-xs text-white/50 pt-2">
                  Tradição, qualidade e o verdadeiro sabor de Minas Gerais.
                </p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Header;
