import { describe, expect, it } from "vitest";
import { parseCartItems } from "./cartStorage";

describe("persistência do carrinho", () => {
  it("preserva itens válidos ao voltar para a vitrine", () => {
    const saved = JSON.stringify([
      {
        key: "10",
        quantity: 2,
        observation: "sem campainha",
        product: { id: 10, name: "Queijo Canastra", price: 58 },
      },
    ]);

    const items = parseCartItems(saved);

    expect(items).toHaveLength(1);
    expect(items[0].quantity).toBe(2);
    expect(items[0].product.name).toBe("Queijo Canastra");
    expect(items[0].observation).toBe("sem campainha");
  });

  it("ignora só linhas inválidas, sem apagar o carrinho inteiro", () => {
    const saved = JSON.stringify([
      { quantity: 0, product: { id: 1, name: "Inválido" } },
      { quantity: 1, product: { id: 2, name: "Válido" } },
      null,
    ]);

    expect(parseCartItems(saved).map((item) => item.product.id)).toEqual([2]);
  });

  it("retorna vazio para JSON quebrado", () => {
    expect(parseCartItems("{quebrado")).toEqual([]);
    expect(parseCartItems(null)).toEqual([]);
  });
});
