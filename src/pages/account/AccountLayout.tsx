import { Outlet, useNavigate, useLocation, Link, Navigate } from "react-router-dom";
import { LayoutDashboard, Package, MapPin, UserCog, Coins, LogOut } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";

const menuItems = [
  { label: "Painel", icon: LayoutDashboard, path: "/minha-conta" },
  { label: "Pedidos", icon: Package, path: "/minha-conta/pedidos" },
  { label: "Endereços", icon: MapPin, path: "/minha-conta/enderecos" },
  { label: "Detalhes da Conta", icon: UserCog, path: "/minha-conta/detalhes" },
  { label: "Uai Coin", icon: Coins, path: "/minha-conta/uai-coin" },
];

export default function AccountLayout() {
  const { cartCount, cartBounce } = useCart();
  const { user, profile, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p className="text-muted-foreground">Carregando…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/entrar" state={{ from: location.pathname }} replace />;

  const displayName = profile?.full_name || user.email?.split("@")[0] || "Cliente";

  const handleLogout = async () => {
    await signOut();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      {/* Account header bar */}
      <div className="bg-primary py-6">
        <div className="container mx-auto px-4">
          <h1 className="text-primary-foreground text-2xl md:text-3xl font-serif-display">
            Olá, {displayName}
          </h1>
          <p className="text-primary-foreground/70 text-sm mt-1">
            Gerencie sua conta e acompanhe seus pedidos
          </p>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 bg-muted/40 py-8">
        <div className="container mx-auto px-4">
          {/* Menu cards */}
          <nav className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 mb-8">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex flex-col items-center gap-2 p-4 rounded-xl bg-card shadow-sm border border-border/50 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 ${
                    isActive ? "ring-2 ring-accent shadow-md" : ""
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center">
                    <item.icon size={20} className="text-accent" />
                  </div>
                  <span className="text-xs font-medium text-foreground text-center leading-tight">
                    {item.label}
                  </span>
                </Link>
              );
            })}

            {/* Logout card */}
            <button
              onClick={handleLogout}
              className="flex flex-col items-center gap-2 p-4 rounded-xl bg-card shadow-sm border border-border/50 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
            >
              <div className="w-10 h-10 rounded-full bg-accent/15 flex items-center justify-center">
                <LogOut size={20} className="text-accent" />
              </div>
              <span className="text-xs font-medium text-foreground text-center leading-tight">
                Sair
              </span>
            </button>
          </nav>

          {/* Page content */}
          <div className="bg-card rounded-2xl shadow-sm border border-border/50 p-6 md:p-8">
            <Outlet />
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
}
