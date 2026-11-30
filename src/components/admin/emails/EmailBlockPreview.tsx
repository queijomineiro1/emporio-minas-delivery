import type { EmailBlock } from "@/services/emailTemplatesService";
import { renderTemplate } from "@/services/emailTemplatesService";

interface Props {
  blocks: EmailBlock[];
}

export function EmailBlockPreview({ blocks }: Props) {
  if (!blocks.length) {
    return (
      <div className="p-10 text-center text-sm italic text-muted-foreground">
        (sem blocos — adicione conteúdo para visualizar)
      </div>
    );
  }

  return (
    <div className="bg-white">
      {blocks.map((block) => {
        switch (block.type) {
          case "header":
            return (
              <div key={block.id} className="bg-[#6B3E26] px-6 py-5 text-center">
                {block.logoUrl ? (
                  <img
                    src={block.logoUrl}
                    alt="Logo"
                    style={{ width: block.width || "60%", maxWidth: "320px" }}
                    className="mx-auto h-auto object-contain"
                  />
                ) : (
                  <div className="text-lg font-semibold text-[#F5F1EB]">
                    Empório Queijo Mineiro
                  </div>
                )}
              </div>
            );
          case "text":
            return (
              <div
                key={block.id}
                className="px-6 py-4 whitespace-pre-wrap text-sm leading-relaxed text-foreground"
              >
                {renderTemplate(block.content)}
              </div>
            );
          case "image": {
            const align = block.align || "center";
            const justify =
              align === "left" ? "flex-start" : align === "right" ? "flex-end" : "center";
            return (
              <div
                key={block.id}
                className="px-6 py-3"
                style={{ display: "flex", justifyContent: justify }}
              >
                {block.url ? (
                  <img
                    src={block.url}
                    alt={block.alt || ""}
                    style={{ width: block.width || "100%" }}
                    className="h-auto max-w-full rounded"
                  />
                ) : (
                  <div className="w-full rounded border border-dashed border-border py-8 text-center text-xs text-muted-foreground">
                    (imagem sem URL)
                  </div>
                )}
              </div>
            );
          }
          case "button":
            return (
              <div key={block.id} className="px-6 py-4 text-center">
                <a
                  href={block.link || "#"}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-block rounded bg-[#D4A017] px-6 py-3 text-sm font-semibold text-[#3A2418] no-underline"
                >
                  {renderTemplate(block.text) || "Botão"}
                </a>
              </div>
            );
          case "divider":
            return (
              <div key={block.id} className="px-6 py-2">
                <hr className="border-border" />
              </div>
            );
        }
      })}
      <div className="border-t bg-muted/30 px-6 py-3 text-center text-xs text-muted-foreground">
        Empório Queijo Mineiro · emporioqueijomineiro.com.br
      </div>
    </div>
  );
}
