import { describe, expect, it } from "vitest";
import {
  couponDiscount,
  deliveryPixFee,
  generatePixAttemptCode,
  isBelowPixMinimum,
  mapMercadoPagoPaymentStatus,
} from "./deliveryPix";

describe("deliveryPixFee", () => {
  it("retirada não tem taxa", () => {
    expect(deliveryPixFee("retirada", undefined, 10)).toBe(0);
  });
  it("programada cobra 10 e libera a partir de 150", () => {
    expect(deliveryPixFee("entrega", "programada", 149.99)).toBe(10);
    expect(deliveryPixFee("entrega", "programada", 150)).toBe(0);
  });
  it("imediata cobra 25 mesmo acima de 150", () => {
    expect(deliveryPixFee("entrega", "imediata", 500)).toBe(25);
  });
});

describe("cupom e mínimo", () => {
  it("calcula percentual e fixo sem passar do subtotal", () => {
    expect(couponDiscount(100, { type: "percentage", value: 10 })).toBe(10);
    expect(couponDiscount(30, { type: "fixed", value: 50 })).toBe(30);
  });
  it("mínimo é sobre produtos após desconto", () => {
    expect(isBelowPixMinimum(25, 5)).toBe(false);
    expect(isBelowPixMinimum(25, 5.01)).toBe(true);
  });
});

describe("status e código", () => {
  it("mapeia status do Mercado Pago", () => {
    expect(mapMercadoPagoPaymentStatus("approved")).toBe("approved");
    expect(mapMercadoPagoPaymentStatus("in_process")).toBe("pending");
    expect(mapMercadoPagoPaymentStatus("charged_back")).toBe("refunded");
  });
  it("gera código DLV com entropia", () => {
    expect(generatePixAttemptCode()).toMatch(/^DLV-[A-Z0-9]{12,}$/);
  });
});
