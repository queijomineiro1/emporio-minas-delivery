import { describe, expect, it } from "vitest";
import {
  DEFAULT_DELIVERY_SETTINGS,
  defaultPickupStores,
  deliveryEstimateLabel,
  isBelowMinimumOrder,
  minimumOrderMessage,
  orderEstimateLabel,
  scheduledAfternoonWindowLabel,
  shortStoreName,
  storeBadgeStatus,
  storeMapsUrl,
  type DeliverySettings,
} from "./delivery";

function settingsWithNotice(cutoffNoticeText: string): DeliverySettings {
  return {
    ...DEFAULT_DELIVERY_SETTINGS,
    cutoffHour: 12,
    cutoffNoticeText,
  };
}

describe("janela da entrega programada", () => {
  it("usa a janela escrita no aviso de corte no checkout e no sucesso", () => {
    const settings = settingsWithNotice(
      "Atenção: pedidos feitos até as {hora} são entregues hoje à tarde, entre 14h e 18h. Pedidos feitos após as {hora} são entregues na manhã do dia seguinte."
    );
    const now = new Date(2026, 11, 15, 10, 0);

    expect(scheduledAfternoonWindowLabel(settings)).toBe("entre 14h e 18h");
    expect(deliveryEstimateLabel(settings, "programada", now)).toBe(
      "Receba hoje à tarde, entre 14h e 18h (terça-feira, 15/12)"
    );
    expect(
      orderEstimateLabel(settings, {
        mode: "entrega",
        deliveryType: "programada",
        scheduledAt: null,
        createdAt: "2026-12-15T10:00:00",
      })
    ).toBe("Receba hoje à tarde, entre 14h e 18h (terça-feira, 15/12)");
  });

  it("não inventa janela quando o aviso não traz uma", () => {
    const settings = settingsWithNotice(
      "Atenção: pedidos feitos até as {hora} são entregues no mesmo dia, à tarde."
    );

    expect(scheduledAfternoonWindowLabel(settings)).toBeNull();
    expect(
      deliveryEstimateLabel(
        settings,
        "programada",
        new Date(2026, 11, 15, 10, 0)
      )
    ).toBe("Receba hoje à tarde (terça-feira, 15/12)");
  });

  it("preserva a previsão da manhã seguinte depois do corte", () => {
    const settings = settingsWithNotice(
      "Pedidos até as {hora} são entregues hoje à tarde, entre 14h e 18h."
    );

    expect(
      deliveryEstimateLabel(
        settings,
        "programada",
        new Date(2026, 11, 15, 13, 0)
      )
    ).toBe("Receba amanhã de manhã (quarta-feira, 16/12)");
  });
});


describe("escolha de loja", () => {
  it("mostra status por loja com fechamento e próxima abertura", () => {
    const stores = defaultPickupStores();
    const cln = stores.find((store) => store.id === "cln-115")!;
    const sqsw300 = stores.find((store) => store.id === "sqsw-300")!;

    // Quarta-feira, 16/12/2026, 12h: CLN aberta até 20h.
    expect(storeBadgeStatus(cln, new Date(2026, 11, 16, 12, 0))).toEqual({
      open: true,
      label: "Aberto agora · fecha às 20h",
    });
    // Domingo, 20/12/2026, 12h: SQSW 300 fechada, abre segunda às 9h.
    expect(storeBadgeStatus(sqsw300, new Date(2026, 11, 20, 12, 0))).toEqual({
      open: false,
      label: "Fechado · abre amanhã às 9h",
    });
    expect(shortStoreName(cln)).toBe("CLN 115");
  });

  it("gera rota do Maps só com o endereço da loja", () => {
    expect(storeMapsUrl("CLN 115, Bloco D, Loja 60, Brasília, DF")).toBe(
      "https://www.google.com/maps/dir/?api=1&destination=CLN%20115%2C%20Bloco%20D%2C%20Loja%2060%2C%20Bras%C3%ADlia%2C%20DF"
    );
  });
});

describe("pedido mínimo", () => {
  it("não conta a taxa de entrega para atingir o mínimo", () => {
    const settings = { ...DEFAULT_DELIVERY_SETTINGS, minimumOrder: 20 };

    expect(isBelowMinimumOrder(settings, 15, 0)).toBe(true);
    expect(minimumOrderMessage(settings, 15, 0)).toBe(
      "Pedido mínimo de R$ 20,00 em produtos. Faltam R$ 5,00 para continuar."
    );
    expect(isBelowMinimumOrder(settings, 25, 5)).toBe(false);
    expect(minimumOrderMessage(settings, 25, 5)).toBeNull();
  });
});
