import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Image as ImageIcon, Link2, Mail, Minus, Plus, Save, Send, Type } from "lucide-react";
import { toast } from "sonner";
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  AVAILABLE_VARIABLES,
  blocksFromLegacyContent,
  blocksToPlainText,
  getEmailTemplate,
  newBlock,
  renderTemplate,
  updateEmailTemplate,
  type EmailBlock,
  type EmailTemplate,
} from "@/services/emailTemplatesService";
import { EmailBlockEditor } from "@/components/admin/emails/EmailBlockEditor";
import { EmailBlockPreview } from "@/components/admin/emails/EmailBlockPreview";
import { SendTestEmailDialog } from "@/components/admin/emails/SendTestEmailDialog";

export default function AdminEmailTemplateEditPage() {
  const { type } = useParams<{ type: string }>();
  const navigate = useNavigate();
  const [tpl, setTpl] = useState<EmailTemplate | null>(null);
  const [subject, setSubject] = useState("");
  const [blocks, setBlocks] = useState<EmailBlock[]>([]);
  const [active, setActive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testOpen, setTestOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (!type) return;
    (async () => {
      setLoading(true);
      const { data, error } = await getEmailTemplate(type);
      if (error || !data) {
        toast.error(error || "Template não encontrado");
        navigate("/painel/admin/emails");
        return;
      }
      setTpl(data);
      setSubject(data.subject);
      setActive(data.active);
      // Fallback: se ainda não tem blocos, gera a partir do conteúdo legado
      setBlocks(data.blocks.length ? data.blocks : blocksFromLegacyContent(data.content));
      setLoading(false);
    })();
  }, [type, navigate]);

  const addBlock = (t: EmailBlock["type"]) => {
    setBlocks((prev) => [...prev, newBlock(t)]);
  };

  const updateBlock = (idx: number, updated: EmailBlock) => {
    setBlocks((prev) => prev.map((b, i) => (i === idx ? updated : b)));
  };

  const removeBlock = (idx: number) => {
    setBlocks((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveBlock = (idx: number, dir: -1 | 1) => {
    setBlocks((prev) => {
      const next = [...prev];
      const target = idx + dir;
      if (target < 0 || target >= next.length) return prev;
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active: a, over } = event;
    if (!over || a.id === over.id) return;
    setBlocks((prev) => {
      const oldIndex = prev.findIndex((b) => b.id === a.id);
      const newIndex = prev.findIndex((b) => b.id === over.id);
      if (oldIndex < 0 || newIndex < 0) return prev;
      return arrayMove(prev, oldIndex, newIndex);
    });
  };

  const insertVariableInSubject = (key: string) => {
    setSubject((s) => s + `{{${key}}}`);
  };

  const handleSave = async () => {
    if (!tpl) return;
    if (!subject.trim()) {
      toast.error("Informe o assunto do email");
      return;
    }
    setSaving(true);
    // Mantém também `content` em texto puro p/ compatibilidade com edge function antiga
    const plain = blocksToPlainText(blocks);
    const { error } = await updateEmailTemplate(tpl.type, {
      subject,
      blocks,
      content: plain,
      active,
    });
    setSaving(false);
    if (error) {
      toast.error(error);
      return;
    }
    toast.success("Template salvo com sucesso");
    navigate("/painel/admin/emails");
  };

  if (loading || !tpl) {
    return <div className="text-center text-muted-foreground py-12">Carregando template...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 min-w-0">
          <Button variant="ghost" size="icon" onClick={() => navigate("/painel/admin/emails")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="min-w-0">
            <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
              <Mail className="h-5 w-5 text-accent" />
              <span className="truncate">{tpl.name}</span>
            </h2>
            <p className="text-sm text-muted-foreground truncate">{tpl.description}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge variant={active ? "default" : "secondary"}>{active ? "Ativo" : "Inativo"}</Badge>
          <div className="flex items-center gap-2">
            <Label htmlFor="active-toggle" className="text-sm">Enviar este email</Label>
            <Switch id="active-toggle" checked={active} onCheckedChange={setActive} />
          </div>
          <Button variant="outline" onClick={() => setTestOpen(true)}>
            <Send className="h-4 w-4 mr-1" /> Enviar email teste
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            <Save className="h-4 w-4 mr-1" /> {saving ? "Salvando..." : "Salvar"}
          </Button>
        </div>
      </div>

      <SendTestEmailDialog
        open={testOpen}
        onOpenChange={setTestOpen}
        templateType={tpl.type}
        subject={subject}
        blocks={blocks}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Editor de blocos */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Assunto</CardTitle>
              <CardDescription>Use variáveis como {"{{nome}}"} para personalizar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Ex: Seu pedido foi confirmado!"
              />
              <div className="flex flex-wrap gap-1.5">
                {AVAILABLE_VARIABLES.map((v) => (
                  <Button
                    key={v.key}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => insertVariableInSubject(v.key)}
                    className="h-7 text-xs"
                  >
                    <code className="text-accent">{`{{${v.key}}}`}</code>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="text-base">Blocos do email</CardTitle>
                <CardDescription>
                  Arraste pelo ícone <code className="text-accent">⋮⋮</code> para reordenar, ou use as setas.
                </CardDescription>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {blocks.length === 0 && (
                <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                  Nenhum bloco. Adicione abaixo.
                </div>
              )}
              <DndContext
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={blocks.map((b) => b.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="space-y-3">
                    {blocks.map((block, idx) => (
                      <EmailBlockEditor
                        key={block.id}
                        block={block}
                        index={idx}
                        total={blocks.length}
                        onChange={(b) => updateBlock(idx, b)}
                        onRemove={() => removeBlock(idx)}
                        onMove={(dir) => moveBlock(idx, dir)}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>

              <div className="rounded-lg border bg-muted/30 p-3">
                <Label className="text-xs text-muted-foreground">Adicionar bloco</Label>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock("header")}>
                    <ImageIcon className="h-4 w-4 mr-1.5" /> Cabeçalho
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock("text")}>
                    <Type className="h-4 w-4 mr-1.5" /> Texto
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock("image")}>
                    <ImageIcon className="h-4 w-4 mr-1.5" /> Imagem
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock("button")}>
                    <Link2 className="h-4 w-4 mr-1.5" /> Botão
                  </Button>
                  <Button type="button" variant="outline" size="sm" onClick={() => addBlock("divider")}>
                    <Minus className="h-4 w-4 mr-1.5" /> Divisor
                  </Button>
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Variáveis disponíveis</Label>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {AVAILABLE_VARIABLES.map((v) => (
                    <Badge key={v.key} variant="outline" className="font-mono text-[11px]">
                      {`{{${v.key}}}`} <span className="ml-1 text-muted-foreground font-sans">— {v.label}</span>
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Preview */}
        <Card className="lg:sticky lg:top-4 lg:self-start">
          <CardHeader>
            <CardTitle className="text-base">Preview em tempo real</CardTitle>
            <CardDescription>Como o cliente verá o email (com dados de exemplo).</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border rounded-lg overflow-hidden bg-card">
              <div className="bg-muted px-4 py-3 border-b">
                <div className="text-xs text-muted-foreground">De</div>
                <div className="text-sm font-medium">
                  Empório Queijo Mineiro &lt;contato@emporioqueijomineiro.com.br&gt;
                </div>
              </div>
              <div className="bg-muted/60 px-4 py-3 border-b">
                <div className="text-xs text-muted-foreground">Assunto</div>
                <div className="font-medium">
                  {renderTemplate(subject) || (
                    <span className="text-muted-foreground italic">(sem assunto)</span>
                  )}
                </div>
              </div>
              <EmailBlockPreview blocks={blocks} />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
