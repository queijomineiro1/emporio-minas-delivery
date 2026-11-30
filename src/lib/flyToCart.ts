// Fly-to-cart animation utility
export function flyToCart(
  cardRef: React.RefObject<HTMLDivElement>,
  onComplete: () => void
) {
  const cartEl = document.querySelector("[data-cart-icon]");
  const cardEl = cardRef.current;
  if (cartEl && cardEl) {
    const img = cardEl.querySelector("img");
    if (!img) { onComplete(); return; }
    const imgRect = img.getBoundingClientRect();
    const cartRect = cartEl.getBoundingClientRect();
    const clone = img.cloneNode(true) as HTMLImageElement;
    Object.assign(clone.style, {
      position: "fixed",
      left: `${imgRect.left}px`,
      top: `${imgRect.top}px`,
      width: `${imgRect.width}px`,
      height: `${imgRect.height}px`,
      borderRadius: "12px",
      zIndex: "9999",
      pointerEvents: "none",
      transition: "all 0.6s cubic-bezier(0.25, 0.46, 0.45, 0.94)",
    });
    document.body.appendChild(clone);
    requestAnimationFrame(() => {
      clone.style.left = `${cartRect.left + cartRect.width / 2 - 15}px`;
      clone.style.top = `${cartRect.top + cartRect.height / 2 - 15}px`;
      clone.style.width = "30px";
      clone.style.height = "30px";
      clone.style.opacity = "0.3";
    });
    setTimeout(() => { clone.remove(); onComplete(); }, 600);
  } else {
    onComplete();
  }
}
