import { useEffect } from "react";

const SITE_NAME = "Empório Minas 300";
const BASE_URL  = "https://emporioqueijomineiro.com.br";
const OG_IMAGE  = `${BASE_URL}/og-image.jpg`;

interface PageSEOProps {
  title: string;
  description: string;
  /** Caminho relativo da página, ex: "/loja". Padrão: window.location.pathname */
  path?: string;
  /** URL de imagem OG específica desta página. Padrão: og-image.jpg global */
  image?: string;
}

function setMeta(selector: string, attr: string, value: string) {
  let el = document.querySelector(selector);
  if (!el) {
    const tag = selector.startsWith("meta[property") ? "meta" : "meta";
    el = document.createElement(tag);
    const [attrName, attrValue] = selector.replace(/^meta\[|\]$/g, "").split("=\"");
    el.setAttribute(attrName, attrValue.replace(/"$/, ""));
    document.head.appendChild(el);
  }
  el.setAttribute(attr, value);
}

const PageSEO = ({ title, description, path, image }: PageSEOProps) => {
  useEffect(() => {
    const fullTitle = `${title} — ${SITE_NAME}`;
    const url   = `${BASE_URL}${path ?? window.location.pathname}`;
    const img   = image ?? OG_IMAGE;
    const desc  = description.slice(0, 155);

    document.title = fullTitle;
    document.documentElement.lang = "pt-BR";

    setMeta('meta[name="description"]',           "content", desc);
    setMeta('meta[property="og:title"]',          "content", fullTitle);
    setMeta('meta[property="og:description"]',    "content", desc);
    setMeta('meta[property="og:url"]',            "content", url);
    setMeta('meta[property="og:image"]',          "content", img);
    setMeta('meta[name="twitter:title"]',         "content", fullTitle);
    setMeta('meta[name="twitter:description"]',   "content", desc);
    setMeta('meta[name="twitter:image"]',         "content", img);

    // Canonical
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", url);

    return () => {
      document.title = `${SITE_NAME} | Queijos Artesanais Canastra`;
    };
  }, [title, description, path, image]);

  return null;
};

export default PageSEO;
