import { useState, useRef } from "react";
import { Upload, FileSpreadsheet, Download, AlertCircle, CheckCircle2, RefreshCw, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  exportProductTemplate,
  parseProductSpreadsheet,
  importProductsToDb,
  type CategoryRef,
  type ParsedProductRow,
} from "@/services/productSpreadsheetService";

interface Props {
  categories: CategoryRef[];
  existingProducts: { id: number; name: string; sku?: string | null }[];
  onImportSuccess: () => void;
}

export function ProductImportModal({ categories, existingProducts, onImportSuccess }: Props) {
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parsedRows, setParsedRows] = useState<ParsedProductRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState<"upload" | "preview" | "done">("upload");
  const [importResult, setImportResult] = useState<{ created: number; updated: number; errors: string[] } | null>(null);

  const resetState = () => {
    setFile(null);
    setParsing(false);
    setParsedRows([]);
    setImporting(false);
    setImportProgress(0);
    setCurrentStep("upload");
    setImportResult(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    setFile(selectedFile);
    setParsing(true);

    try {
      const rows = await parseProductSpreadsheet(selectedFile, categories, existingProducts);
      setParsedRows(rows);
      setCurrentStep("preview");
    } catch (err: any) {
      toast({
        title: "Erro ao ler planilha",
        description: err.message || "Verifique se o arquivo está no formato correto.",
        variant: "destructive",
      });
      resetState();
    } finally {
      setParsing(false);
    }
  };

  const handleConfirmImport = async () => {
    if (parsedRows.length === 0) return;

    setImporting(true);
    setImportProgress(0);

    try {
      const result = await importProductsToDb(parsedRows, (current, total) => {
        setImportProgress(Math.round((current / total) * 100));
      });

      setImportResult(result);
      setCurrentStep("done");
      onImportSuccess();

      toast({
        title: "Importação concluída!",
        description: `${result.created} criado(s), ${result.updated} atualizado(s).`,
      });
    } catch (err: any) {
      toast({
        title: "Erro durante a importação",
        description: err.message,
        variant: "destructive",
      });
    } finally {
      setImporting(false);
    }
  };

  const validRows = parsedRows.filter((r) => r.isValid);
  const invalidRows = parsedRows.filter((r) => !r.isValid);
  const newCount = validRows.filter((r) => !r.existsInDb).length;
  const updateCount = validRows.filter((r) => r.existsInDb).length;

  return (
    <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetState(); }}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 text-xs h-9">
          <Upload className="h-4 w-4" />
          <span>Importar Planilha</span>
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-6">
        <DialogHeader className="pb-3 border-b border-border">
          <DialogTitle className="text-xl font-serif font-bold flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            <span>Importador de Produtos via Planilha</span>
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Adicione ou atualize produtos em lote utilizando arquivos Excel (.xlsx) ou CSV.
          </DialogDescription>
        </DialogHeader>

        {/* ── ETAPA 1: UPLOAD DO ARQUIVO ── */}
        {currentStep === "upload" && (
          <div className="py-6 space-y-6">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx, .xls, .csv"
              className="hidden"
              onChange={handleFileChange}
            />

            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-border hover:border-primary/60 bg-muted/20 hover:bg-muted/40 transition-colors rounded-xl p-8 flex flex-col items-center justify-center gap-3 cursor-pointer text-center"
            >
              <div className="h-14 w-14 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                {parsing ? <Loader2 className="h-7 w-7 animate-spin" /> : <Upload className="h-7 w-7" />}
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">
                  {parsing ? "Analisando planilha..." : "Clique para selecionar o arquivo da planilha"}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Suporta arquivos .XLSX (Excel) ou .CSV
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 rounded-lg bg-secondary/10 flex items-center justify-center text-secondary">
                  <Download className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">Ainda não tem a planilha preenchida?</p>
                  <p className="text-[11px] text-muted-foreground">Baixe o modelo oficial com todas as colunas e exemplos prontos.</p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => exportProductTemplate(categories)}
                className="gap-1.5 text-xs h-8"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Baixar Modelo</span>
              </Button>
            </div>
          </div>
        )}

        {/* ── ETAPA 2: PRÉ-VISUALIZAÇÃO DOS DADOS ── */}
        {currentStep === "preview" && (
          <div className="space-y-4 py-2 flex-1 overflow-hidden flex flex-col">
            {/* Resumo do arquivo */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-border bg-muted/30">
              <div className="flex items-center gap-2 text-xs">
                <FileSpreadsheet className="h-4 w-4 text-primary" />
                <span className="font-semibold">{file?.name}</span>
                <span className="text-muted-foreground">({parsedRows.length} linhas detectadas)</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[11px]">
                  +{newCount} novo(s)
                </Badge>
                <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[11px]">
                  ↻ {updateCount} atualização(ões)
                </Badge>
                {invalidRows.length > 0 && (
                  <Badge variant="destructive" className="text-[11px]">
                    ⚠ {invalidRows.length} com erro
                  </Badge>
                )}
              </div>
            </div>

            {/* Tabela de Preview */}
            <div className="flex-1 overflow-y-auto border border-border rounded-lg max-h-[340px]">
              <Table>
                <TableHeader className="sticky top-0 bg-card z-10 shadow-xs">
                  <TableRow className="text-xs">
                    <TableHead className="w-12">Linha</TableHead>
                    <TableHead className="w-24">Ação</TableHead>
                    <TableHead>Produto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Categoria</TableHead>
                    <TableHead>Preço</TableHead>
                    <TableHead>Estoque</TableHead>
                    <TableHead>Foto</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {parsedRows.map((p, idx) => (
                    <TableRow key={idx} className={!p.isValid ? "bg-destructive/5" : undefined}>
                      <TableCell className="font-mono text-muted-foreground text-[11px]">{p.rowNumber}</TableCell>
                      <TableCell>
                        {!p.isValid ? (
                          <Badge variant="destructive" className="text-[10px] py-0">Inválido</Badge>
                        ) : p.existsInDb ? (
                          <Badge variant="outline" className="bg-blue-500/10 text-blue-600 border-blue-500/20 text-[10px] py-0">Atualizar</Badge>
                        ) : (
                          <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] py-0">Cadastrar</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <p className="font-medium text-foreground truncate max-w-[180px]">{p.name}</p>
                        {p.validationError && (
                          <p className="text-[10px] text-destructive">{p.validationError}</p>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground text-[11px]">{p.sku || "—"}</TableCell>
                      <TableCell className="text-muted-foreground">{p.categoryName}</TableCell>
                      <TableCell className="font-semibold text-foreground">
                        R$ {p.price.toFixed(2).replace(".", ",")}
                        {p.salePrice && (
                          <span className="block text-[10px] text-emerald-600 font-normal">
                            Promo: R$ {p.salePrice.toFixed(2).replace(".", ",")}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>{p.stock} un.</TableCell>
                      <TableCell>
                        {p.imageUrl ? (
                          <div className="w-8 h-8 rounded-md border border-border overflow-hidden bg-muted">
                            <img src={p.imageUrl} alt="" className="w-full h-full object-cover" />
                          </div>
                        ) : (
                          <span className="text-[10px] text-muted-foreground">Sem foto</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Barra de Progresso durante a importação */}
            {importing && (
              <div className="space-y-1.5 pt-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Importando produtos para o banco de dados...</span>
                  <span>{importProgress}%</span>
                </div>
                <Progress value={importProgress} className="h-2" />
              </div>
            )}

            {/* Ações da Etapa 2 */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              <Button variant="ghost" size="sm" onClick={resetState} disabled={importing} className="text-xs">
                Escolher outro arquivo
              </Button>
              <Button
                onClick={handleConfirmImport}
                disabled={importing || validRows.length === 0}
                className="gap-2 text-xs font-semibold"
              >
                {importing ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                <span>Confirmar e Importar {validRows.length} Produto(s)</span>
              </Button>
            </div>
          </div>
        )}

        {/* ── ETAPA 3: RESULTADO DA IMPORTAÇÃO ── */}
        {currentStep === "done" && importResult && (
          <div className="py-8 space-y-6 text-center">
            <div className="h-16 w-16 rounded-full bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="h-9 w-9" />
            </div>

            <div>
              <h3 className="text-lg font-serif font-bold text-foreground">Importação Finalizada com Sucesso!</h3>
              <p className="text-xs text-muted-foreground mt-1">Seu catálogo de produtos foi atualizado.</p>
            </div>

            <div className="grid grid-cols-2 gap-3 max-w-sm mx-auto">
              <div className="p-3 rounded-lg border border-border bg-card">
                <p className="text-2xl font-bold font-serif text-emerald-600">{importResult.created}</p>
                <p className="text-xs text-muted-foreground">Produtos Criados</p>
              </div>
              <div className="p-3 rounded-lg border border-border bg-card">
                <p className="text-2xl font-bold font-serif text-blue-600">{importResult.updated}</p>
                <p className="text-xs text-muted-foreground">Produtos Atualizados</p>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div className="text-left p-3 rounded-lg border border-destructive/30 bg-destructive/5 text-destructive text-xs max-h-36 overflow-y-auto">
                <p className="font-semibold mb-1">Avisos ocorridos:</p>
                <ul className="list-disc pl-4 space-y-0.5">
                  {importResult.errors.map((e, idx) => (
                    <li key={idx}>{e}</li>
                  ))}
                </ul>
              </div>
            )}

            <Button onClick={() => setOpen(false)} className="gap-2 text-xs">
              <span>Fechar e Ver Produtos</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
