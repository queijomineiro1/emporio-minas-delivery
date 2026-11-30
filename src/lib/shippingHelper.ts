/**
 * Utilitário para converter peso/volume do produto em peso bruto para cálculo de frete (em gramas)
 * e calcular dimensões de embalagem seguras (especialmente para garrafas de cachaça/bebidas em vidro).
 */

export interface ShippingProductDimensions {
  weightGrams: number;
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export function parseShippingDimensions(
  rawWeight: string | number | null | undefined,
  lengthCm?: number | null,
  widthCm?: number | null,
  heightCm?: number | null,
  categorySlug?: string
): ShippingProductDimensions {
  const str = String(rawWeight || "").trim().toLowerCase();
  
  const isLiquid = str.includes("ml") || str.includes("l") || str.includes("litro") || categorySlug === "cachacas";
  
  let netWeightGrams = 500;
  
  if (str.includes("kg")) {
    const num = parseFloat(str.replace(/[^0-9.,]/g, "").replace(",", "."));
    netWeightGrams = isNaN(num) ? 1000 : Math.round(num * 1000);
  } else if (str.includes("l") && !str.includes("ml")) {
    const num = parseFloat(str.replace(/[^0-9.,]/g, "").replace(",", "."));
    netWeightGrams = isNaN(num) ? 1000 : Math.round(num * 1000);
  } else {
    // Digits, ml or g
    const num = parseFloat(str.replace(/[^0-9.,]/g, "").replace(",", "."));
    netWeightGrams = isNaN(num) ? 500 : Math.round(num);
  }

  // Calculate gross shipping weight (tare da garrafa de vidro)
  let grossWeightGrams = netWeightGrams;
  if (isLiquid) {
    let bottleTare = 550;
    if (netWeightGrams <= 375) bottleTare = 350;
    else if (netWeightGrams <= 500) bottleTare = 450;
    else if (netWeightGrams <= 750) bottleTare = 550;
    else bottleTare = 600;
    
    grossWeightGrams = netWeightGrams + bottleTare;
  }

  // Default dimensions (31x10x10 cm para garrafas, 16x11x5 cm padrão)
  const defLength = isLiquid ? 31 : 16;
  const defWidth = isLiquid ? 10 : 11;
  const defHeight = isLiquid ? 10 : 5;

  return {
    weightGrams: grossWeightGrams,
    lengthCm: lengthCm && lengthCm > 0 ? lengthCm : defLength,
    widthCm: widthCm && widthCm > 0 ? widthCm : defWidth,
    heightCm: heightCm && heightCm > 0 ? heightCm : defHeight,
  };
}
