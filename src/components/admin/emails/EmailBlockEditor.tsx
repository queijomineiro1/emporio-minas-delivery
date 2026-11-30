import { ArrowDown, ArrowUp, GripVertical, Image as ImageIcon, Link2, Minus, Trash2, Type } from "lucide-react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import type { EmailBlock, ImageAlign, ImageWidth } from "@/services/emailTemplatesService";
import { EmailImageUpload } from "./EmailImageUpload";

interface Props {
  block: EmailBlock;
  index: number;
  total: number;
  onChange: (updated: EmailBlock) => void;
  onRemove: () => void;
  onMove: (dir: -1 | 1) => void;
}

const TYPE_LABEL: Record<EmailBlock["type"], { label: string; icon: typeof Type }> = {
  header: { label: "Cabeçalho (Logo)", icon: ImageIcon },
  text: { label: "Texto", icon: Type },
  image: { label: "Imagem", icon: ImageIcon },
  button: { label: "Botão", icon: Link2 },
  divider: { label: "Divisor", icon: Minus },
};

export function EmailBlockEditor({ block, index, total, onChange, onRemove, onMove }: Props) {
  const meta = TYPE_LABEL[block.type];
  const Icon = meta.icon;

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: block.id });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div ref={setNodeRef} style={style} className={cn(isDragging && "z-50")}>
      <Card
        className={cn(
          "p-4 space-y-3 transition-shadow",
          isDragging && "opacity-60 shadow-2xl ring-2 ring-accent"
        )}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              className="cursor-grab active:cursor-grabbing touch-none rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Arraste para reordenar"
              {...attributes}
              {...listeners}
            >
              <GripVertical className="h-4 w-4" />
            </button>
            <Badge variant="secondary" className="gap-1.5">
              <Icon className="h-3.5 w-3.5" />
              {meta.label}
            </Badge>
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={index === 0}
              onClick={() => onMove(-1)}
              aria-label="Mover para cima"
            >
              <ArrowUp className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              disabled={index === total - 1}
              onClick={() => onMove(1)}
              aria-label="Mover para baixo"
            >
              <ArrowDown className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-destructive hover:text-destructive"
              onClick={onRemove}
              aria-label="Remover bloco"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {block.type === "header" && (
          <div className="space-y-3">
            <EmailImageUpload
              label="Logo"
              value={block.logoUrl}
              onChange={(url) => onChange({ ...block, logoUrl: url })}
              placeholder="https://.../logo.png"
            />
            <div>
              <Label className="text-xs">Largura do logo</Label>
              <Select
                value={block.width || "60%"}
                onValueChange={(v) => onChange({ ...block, width: v as ImageWidth })}
              >
                <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="40%">Pequeno (40%)</SelectItem>
                  <SelectItem value="60%">Médio (60%)</SelectItem>
                  <SelectItem value="80%">Grande (80%)</SelectItem>
                  <SelectItem value="100%">Total (100%)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <p className="text-xs text-muted-foreground">
              Sem logo: será exibido o nome da loja.
            </p>
          </div>
        )}

        {block.type === "text" && (
          <div className="space-y-2">
            <Label className="text-xs">Conteúdo</Label>
            <Textarea
              value={block.content}
              onChange={(e) => onChange({ ...block, content: e.target.value })}
              rows={5}
              className="font-mono text-sm"
            />
          </div>
        )}

        {block.type === "image" && (
          <div className="space-y-3">
            <EmailImageUpload
              label="Imagem"
              value={block.url}
              onChange={(url) => onChange({ ...block, url })}
            />
            <div>
              <Label className="text-xs">Texto alternativo</Label>
              <Input
                value={block.alt || ""}
                onChange={(e) => onChange({ ...block, alt: e.target.value })}
                placeholder="Descrição da imagem"
                className="mt-1"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label className="text-xs">Largura</Label>
                <Select
                  value={block.width || "100%"}
                  onValueChange={(v) => onChange({ ...block, width: v as ImageWidth })}
                >
                  <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="40%">40%</SelectItem>
                    <SelectItem value="60%">60%</SelectItem>
                    <SelectItem value="80%">80%</SelectItem>
                    <SelectItem value="100%">100%</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Alinhamento</Label>
                <Select
                  value={block.align || "center"}
                  onValueChange={(v) => onChange({ ...block, align: v as ImageAlign })}
                >
                  <SelectTrigger className="mt-1 h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Esquerda</SelectItem>
                    <SelectItem value="center">Centro</SelectItem>
                    <SelectItem value="right">Direita</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        )}

        {block.type === "button" && (
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <Label className="text-xs">Texto do botão</Label>
              <Input
                value={block.text}
                onChange={(e) => onChange({ ...block, text: e.target.value })}
              />
            </div>
            <div>
              <Label className="text-xs">Link</Label>
              <Input
                value={block.link}
                onChange={(e) => onChange({ ...block, link: e.target.value })}
                placeholder="https://..."
              />
            </div>
          </div>
        )}

        {block.type === "divider" && (
          <p className="text-xs text-muted-foreground">Linha horizontal de separação.</p>
        )}
      </Card>
    </div>
  );
}
