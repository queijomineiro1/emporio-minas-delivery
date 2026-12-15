import { describe, expect, it } from "vitest";
import {
  DEFAULT_DELIVERY_SETTINGS,
  deliveryEstimateLabel,
  orderEstimateLabel,
  scheduledAfternoonWindowLabel,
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
