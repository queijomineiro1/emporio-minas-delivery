import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Plus, Minus, Trash2, ShoppingBag, ArrowLeft } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

const CartPage = () => {
  const navigate = useNavigate();
  const {
    items, cartCount, cartBounce, subtotal, deliveryFee, discount, total,
    updateQuantity, removeItem,
  } = useCart();

  const formatPrice = (v: number) => `R$ ${v.toFixed(2).replace(".", ",")}`;

  // ─── Empty state ───
  if (items.length === 0) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header cartCount={cartCount} cartBounce={cartBounce} />
        <main className="flex-1 flex items-center justify-center px-4 py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-background rounded-2xl p-10 md:p-16 shadow-sm text-center max-w-md mx-auto"
          >
            <ShoppingBag size={48} className="mx-auto text-muted-foreground mb-6" />
            <h1 className="font-serif-display text-2xl md:text-3xl text-foreground mb-3">
              Seu carrinho está vazio.
            </h1>
            <p className="font-sans-body text-muted-foreground mb-8">
              Que tal escolher um sabor mineiro para levar para casa?
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-primary text-primary-foreground rounded-full py-3 px-8 font-semibold hover:bg-wood-light transition-colors"
            >
              Explorar Produtos
            </Link>
          </motion.div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header cartCount={cartCount} cartBounce={cartBounce} />

      <main className="flex-1 py-8 px-4">
        <div className="container mx-auto">
          {/* Title */}
          <div className="mb-6">
            <h1 className="font-serif-display text-3xl md:text-4xl text-foreground mb-1">
              Seu Carrinho
            </h1>
            <p className="font-sans-body text-sm text-muted-foreground">
              Revise seus sabores antes de finalizar.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6">
            {/* ─── Items list ─── */}
            <div className="bg-background rounded-2xl p-5 md:p-8 shadow-sm">
              {items.map((item, idx) => (
                <motion.div
                  key={item.product.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  className={`flex gap-4 py-5 ${idx > 0 ? "border-t border-border" : ""}`}
                >
                  {/* Thumbnail */}
                  <Link to={`/produto/${item.product.slug}`} className="flex-shrink-0">
                    <img
                      src={item.product.image_url}
                      alt={item.product.name}
                      className="w-20 h-20 md:w-24 md:h-24 rounded-xl object-cover"
                    />
                  </Link>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <Link to={`/produto/${item.product.slug}`} className="hover:text-secondary transition-colors">
                      <h3 className="font-semibold text-foreground text-sm md:text-base truncate">
                        {item.product.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-muted-foreground mt-0.5">{item.product.weight}</p>
                    {item.product.sale_price != null && Number(item.product.sale_price) > 0 ? (
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs text-muted-foreground line-through">{formatPrice(item.product.price)}</span>
                        <span className="text-price text-sm font-bold">{formatPrice(Number(item.product.sale_price))}</span>
                      </div>
                    ) : (
                      <p className="text-price text-sm mt-1">{formatPrice(item.product.price)}</p>
                    )}

                    {/* Quantity */}
                    <div className="flex items-center gap-3 mt-3">
                      <div className="flex items-center border border-border rounded-full px-1 py-0.5 bg-card">
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity - 1)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="text-foreground font-semibold text-sm min-w-[24px] text-center select-none">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.product.id, item.quantity + 1)}
                          className="w-7 h-7 rounded-full flex items-center justify-center text-foreground hover:bg-muted transition-colors"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.product.id)}
                        className="p-1.5 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        aria-label="Remover produto"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Subtotal */}
                  <div className="text-right flex-shrink-0">
                    <p className="text-price text-base md:text-lg">
                      {formatPrice(
                        ((item.product.sale_price != null && Number(item.product.sale_price) > 0)
                          ? Number(item.product.sale_price)
                          : item.product.price) * item.quantity
                      )}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* ─── Summary ─── */}
            <div className="lg:sticky lg:top-24 h-fit">
              <div className="bg-background rounded-2xl p-6 md:p-8 shadow-sm">
                <h2 className="font-serif-display text-lg text-foreground mb-2">Resumo do Pedido</h2>
                <p className="text-xs text-muted-foreground mb-5 font-sans-body">
                  {cartCount} {cartCount === 1 ? "item" : "itens"} no carrinho
                </p>

                <div className="space-y-3 font-sans-body text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span className="text-foreground">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Frete</span>
                    <span className="text-foreground text-right">
                      {subtotal >= 150 ? (
                        <span className="text-accent font-medium">Grátis</span>
                      ) : (
                        <span className="text-muted-foreground text-xs italic">A calcular no checkout</span>
                      )}
                    </span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Desconto</span>
                      <span className="text-accent font-medium">-{formatPrice(discount)}</span>
                    </div>
                  )}
                  <div className="border-t border-border pt-3 flex justify-between">
                    <span className="font-semibold text-foreground text-base">Total</span>
                    <span className="text-price text-xl">{formatPrice(total)}</span>
                  </div>
                </div>

                {subtotal > 0 && subtotal < 150 && (
                  <p className="text-xs text-accent mt-3 font-sans-body">
                    Faltam {formatPrice(150 - subtotal)} para frete grátis!
                  </p>
                )}

                {/* Checkout button — placeholder for future gateway */}
                <button
                  className="w-full mt-6 bg-primary text-primary-foreground rounded-full py-3.5 font-semibold text-base hover:bg-wood-light transition-colors"
                  onClick={() => navigate("/checkout")}
                >
                  Finalizar Compra
                </button>

                <Link
                  to="/"
                  className="flex items-center justify-center gap-2 mt-3 text-sm text-muted-foreground hover:text-foreground transition-colors font-sans-body"
                >
                  <ArrowLeft size={14} />
                  Continuar Comprando
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile sticky checkout */}
      <div className="lg:hidden sticky bottom-0 bg-background border-t border-border p-4 shadow-[0_-4px_20px_rgba(0,0,0,0.08)]">
        <div className="flex items-center justify-between mb-2">
          <span className="font-sans-body text-sm text-muted-foreground">Total</span>
          <span className="text-price text-xl">{formatPrice(total)}</span>
        </div>
        <button
          className="w-full bg-primary text-primary-foreground rounded-full py-3.5 font-semibold text-base hover:bg-wood-light transition-colors"
          onClick={() => navigate("/checkout")}
        >
          Finalizar Compra
        </button>
      </div>

      <Footer />
    </div>
  );
};

export default CartPage;
