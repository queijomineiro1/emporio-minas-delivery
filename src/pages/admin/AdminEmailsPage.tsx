import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Mail, Eye, Pencil } from "lucide-react";
import { toast } from "sonner";
import { blocksFromLegacyContent, listEmailTemplates, renderTemplate, updateEmailTemplate, type EmailTemplate } from "@/services/emailTemplatesService";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { EmailBlockPreview } from "@/components/admin/emails/EmailBlockPreview";

export default function AdminEmailsPage() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewing, setPreviewing] = useState<EmailTemplate | null>(null);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    setLoading(true);
    const { data, error } = await listEmailTemplates();
    if (error) toast.error(error);
    setTemplates(data);
    setLoading(false);
  };

  const toggleActive = async (tpl: EmailTemplate) => {
    const next = !tpl.active;
    setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? { ...t, active: next } : t)));
    const { error } = await updateEmailTemplate(tpl.type, { active: next });
    if (error) {
      toast.error(error);
      setTemplates((prev) => prev.map((t) => (t.id === tpl.id ? { ...t, active: tpl.active } : t)));
    } else {
      toast.success(next ? "Template ativado" : "Template desativado");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold tracking-tight flex items-center gap-2">
          <Mail className="h-6 w-6 text-accent" /> Emails
        </h2>
        <p className="text-sm text-muted-foreground mt-1">
          Gerencie os templates de emails enviados pela plataforma. Envio via Resend já configurado globalmente.
        </p>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground py-12">Carregando templates...</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {templates.map((tpl) => (
            <Card key={tpl.id} className="flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <CardTitle className="text-base truncate">{tpl.name}</CardTitle>
                    <CardDescription className="text-xs mt-1 line-clamp-2">{tpl.description}</CardDescription>
                  </div>
                  <Badge variant={tpl.active ? "default" : "secondary"} className="shrink-0">
                    {tpl.active ? "Ativo" : "Inativo"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col gap-3">
                <div className="flex items-center justify-between text-sm">
                  <Label htmlFor={`switch-${tpl.id}`} className="text-xs text-muted-foreground">
                    Ativar envio
                  </Label>
                  <Switch id={`switch-${tpl.id}`} checked={tpl.active} onCheckedChange={() => toggleActive(tpl)} />
                </div>
                <div className="flex gap-2 mt-auto">
                  <Button variant="outline" size="sm" className="flex-1" onClick={() => setPreviewing(tpl)}>
                    <Eye className="h-4 w-4 mr-1" /> Preview
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1"
                    onClick={() => navigate(`/painel/admin/emails/${tpl.type}`)}
                  >
                    <Pencil className="h-4 w-4 mr-1" /> Editar
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={!!previewing} onOpenChange={(o) => !o && setPreviewing(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Preview — {previewing?.name}</DialogTitle>
          </DialogHeader>
          {previewing && (
            <div className="border rounded-lg overflow-hidden bg-card">
              <div className="bg-muted px-4 py-3 border-b">
                <div className="text-xs text-muted-foreground">Assunto</div>
                <div className="font-medium">{renderTemplate(previewing.subject)}</div>
              </div>
              <EmailBlockPreview
                blocks={
                  previewing.blocks.length
                    ? previewing.blocks
                    : blocksFromLegacyContent(previewing.content)
                }
              />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreviewing(null)}>Fechar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
