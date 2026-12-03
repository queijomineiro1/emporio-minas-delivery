// Ícone de cada categoria do cardápio, para as bolinhas de filtro
// da vitrine (ícone dentro do círculo, texto abaixo). Reusa os
// ícones já usados na seção "Descubra nossos sabores": queijo e
// cachaça têm SVGs próprios; doces e charcutaria usam lucide.
import { Beef, Cookie, LayoutGrid, Package } from "lucide-react";

const CheeseIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    width="26"
    height="26"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className ?? "text-[#C98D1B]"}
  >
    <path d="M3 11l18-5v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V11z" />
    <path d="M3 11a18 18 0 0 1 18-5" />
    <circle cx="8" cy="15" r="1.5" />
    <circle cx="15" cy="13" r="1" />
    <circle cx="13" cy="17" r="1" />
  </svg>
);

const CachacaIcon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    width="26"
    height="26"
    stroke="currentColor"
    strokeWidth="2"
    fill="none"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className ?? "text-[#C98D1B]"}
  >
    <path d="M9 2h6v3H9z" />
    <path d="M10 5v4a4 4 0 0 1-2 3.5V20a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-7.5A4 4 0 0 1 14 9V5" />
    <line x1="8" y1="15" x2="16" y2="15" />
  </svg>
);

export function CategoryIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const color = className ?? "text-[#C98D1B]";
  switch (slug) {
    case "todas":
      return <LayoutGrid size={26} className={color} />;
    case "queijo":
      return <CheeseIcon className={color} />;
    case "doce":
      return <Cookie size={26} className={color} />;
    case "carnes":
      return <Beef size={26} className={color} />;
    case "cachacas":
      return <CachacaIcon className={color} />;
    default:
      return <Package size={26} className={color} />;
  }
}

export default CategoryIcon;
