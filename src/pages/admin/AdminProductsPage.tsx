import { useState, useEffect } from "react";
import { Search, Edit, Trash2, Star, StarOff, Eye, Package, Plus, Filter, ArrowUpDown, MoreHorizontal, CheckCircle2, XCircle, AlertTriangle, Download, FileSpreadsheet, Sparkles, GripVertical } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { createProduct, updateProduct, deleteProduct, deleteProductsBulk, toggleFeatured } from "@/services/adminService";
import { ProductFormModal } from "@/components/admin/product-form/ProductFormModal";
import { ProductImportModal } from "@/components/admin/ProductImportModal";
import { ProductAIGeneratorModal } from "@/components/admin/ProductAIGeneratorModal";
import { exportProductTemplate } from "@/services/productSpreadsheetService";
import { type ProductFormData } from "@/components/admin/product-form/types";
import { defaultPageContent } from "@/components/admin/product-form/page-content-types";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

function productToFormData(p: any): Partial<ProductFormData> {
  const raw = p.page_content || {};
  const pc = { ...defaultPageContent, ...raw };
  return {
    name: p.name || "", slug: p.slug || "", sku: p.sku || "",
    description: p.description || "", price: p.price ? String(p.price) : "",
    sale_price: p.sale_price ? String(p.sale_price) : "",
    image_url: p.image_url || "", weight: p.weight || "",
    is_featured: !!p.is_featured,
    stock: p.stock != null ? String(p.stock) : "",
    manage_stock: true, category_id: p.category_id || "",
    categories: p.category_id ? [p.category_id] : [],
    gallery_urls: raw.gallery_urls || [],
    short_description: raw.short_description || "",
    page_content: pc,
    // Dimensions from DB columns
    length: p.length_cm ? String(p.length_cm) : "",
    width: p.width_cm ? String(p.width_cm) : "",
    height: p.height_cm ? String(p.height_cm) : "",
    // Extra fields from page_content JSONB
    barcode: raw.barcode || "",
    supplier: raw.supplier || "",
    origin: raw.origin || "",
    expiry_days: raw.expiry_days || "",
    artisanal_seal: raw.artisanal_seal ?? false,
    highlight_home: raw.highlight_home ?? false,
    is_active: raw.is_active ?? true,
    is_virtual: raw.is_virtual ?? false,
    product_type: raw.product_type || "simple",
    internal_notes: raw.internal_notes || "",
    sale_start: raw.sale_start || "",
    sale_end: raw.sale_end || "",
    cost_price: raw.cost_price || "",
    prep_time_minutes: raw.prep_time_minutes || "",
    offer_days: raw.offer_days || "",
    // Oferta (seção PROMOÇÕES): guardados em page_content.
    is_offer: raw.is_offer ?? false,
    offer_image_url: raw.offer_image_url || "",
    // Adicionais: grupos com itens e preços, guardados em page_content.
    addons: Array.isArray(raw.addons) ? raw.addons : [],
    low_stock_threshold: raw.low_stock_threshold || "",
    allow_backorder: raw.allow_backorder ?? false,
    sale_unit: raw.sale_unit || "unit",
    stock_status: raw.stock_status || (p.stock < 1 ? "out_of_stock" : p.stock < 10 ? "low" : "in_stock"),
    shipping_class: raw.shipping_class || "standard",
    special_shipping: raw.special_shipping ?? false,
    logistics_notes: raw.logistics_notes || "",
    seo_title: raw.seo_title || "",
    meta_description: raw.meta_description || "",
    focus_keyword: raw.focus_keyword || "",
    tags: raw.tags || [],
    brand: raw.brand || "",
    collection: raw.collection || "",
    related_products: raw.related_products || [],
    upsell_products: raw.upsell_products || [],
    display_order: raw.display_order || "",
  };
}

interface SortableProductRowProps {
  p: any;
  isSelected: boolean;
  isOrderMode: boolean;
  onToggleSelect: (id: number) => void;
  onToggleFeatured: (id: number, current: boolean) => void;
  onEdit: (p: any) => void;
  onAiGenerate: (p: any) => void;
  onDelete: (id: number, name: string) => void;
  getCategoryName: (slug: string) => string;
}

function SortableProductRow({
  p,
  isSelected,
  isOrderMode,
  onToggleSelect,
  onToggleFeatured,
  onEdit,
  onAiGenerate,
  onDelete,
  getCategoryName,
}: SortableProductRowProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: p.id, disabled: !isOrderMode });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : undefined,
    opacity: isDragging ? 0.6 : 1,
    position: isDragging ? ("relative" as const) : undefined,
  };

  return (
    <TableRow
      ref={setNodeRef}
      style={style}
      className={`group hover:bg-muted/30 transition-colors ${
        isSelected ? "bg-primary/5" : ""
      } ${isDragging ? "bg-accent/40 shadow-lg" : ""}`}
    >
      <TableCell className="w-8 px-2 py-3 text-center">
        {isOrderMode ? (
          <button
            {...attributes}
            {...listeners}
            className="cursor-grab active:cursor-grabbing p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground touch-none inline-flex items-center justify-center"
            title="Arraste para alterar a ordem no site"
          >
            <GripVertical className="h-4 w-4" />
          </button>
        ) : (
          <span className="text-[11px] font-mono text-muted-foreground/60 w-4 block text-center">
            {p.sort_order ?? 0}
          </span>
        )}
      </TableCell>
      <TableCell className="px-3 py-3 w-10">
        <Checkbox
          checked={isSelected}
          onCheckedChange={() => onToggleSelect(p.id)}
          aria-label={`Selecionar ${p.name}`}
        />
      </TableCell>
      <TableCell className="py-3">
        <div className="flex items-center gap-3">
          <div className="relative shrink-0">
            {p.image_url ? (
              <img
                src={p.image_url}
                alt=""
                className="h-11 w-11 rounded-xl object-cover border border-border shadow-sm"
              />
            ) : (
              <div className="h-11 w-11 rounded-xl bg-muted flex items-center justify-center border border-border">
                <Package className="h-4.5 w-4.5 text-muted-foreground" />
              </div>
            )}
            {p.is_featured && (
              <div className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-secondary flex items-center justify-center shadow-sm">
                <Star className="h-2.5 w-2.5 text-secondary-foreground fill-secondary-foreground" />
              </div>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-foreground line-clamp-1">{p.name}</p>
            <div className="flex items-center gap-2 mt-0.5">
              {p.sku && (
                <span className="text-[10px] text-muted-foreground font-mono bg-muted px-1 py-0.5 rounded">
                  {p.sku}
                </span>
              )}
              <span className="text-[10px] text-muted-foreground">{p.slug}</span>
              {p.weight && (
                <span className="text-[10px] text-muted-foreground">Peso/volume: {p.weight}</span>
              )}
              {((p.page_content?.is_offer) ||
                (p.sale_price && Number(p.sale_price) < Number(p.price))) && (
                <span className="text-[10px] font-bold text-white bg-[#C91F26] px-1.5 py-0.5 rounded-full">
                  OFERTA
                </span>
              )}
            </div>
          </div>
        </div>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <span className="text-xs text-muted-foreground">{getCategoryName(p.category_id)}</span>
      </TableCell>
      <TableCell>
        <div className="space-y-0.5">
          {p.sale_price && Number(p.sale_price) < Number(p.price) ? (
            <>
              <span className="text-[10px] text-muted-foreground line-through block">
                R$ {Number(p.price).toFixed(2).replace(".", ",")}
              </span>
              <span className="font-semibold text-sm text-secondary">
                R$ {Number(p.sale_price).toFixed(2).replace(".", ",")}
              </span>
            </>
          ) : (
            <span className="font-semibold text-sm text-foreground">
              R$ {Number(p.price).toFixed(2).replace(".", ",")}
            </span>
          )}
        </div>
      </TableCell>
      <TableCell className="hidden md:table-cell">
        <div className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              p.stock < 1 ? "bg-destructive" : p.stock < 10 ? "bg-secondary" : "bg-accent"
            }`}
          />
          <span
            className={`text-xs font-medium ${
              p.stock < 1 ? "text-destructive" : p.stock < 10 ? "text-secondary" : "text-muted-foreground"
            }`}
          >
            {p.stock < 1 ? "Esgotado" : `${p.stock} un.`}
          </span>
        </div>
      </TableCell>
      <TableCell className="hidden lg:table-cell text-center">
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              onClick={() => onToggleFeatured(p.id, p.is_featured)}
              className="transition-all hover:scale-110 p-1 rounded-lg hover:bg-muted"
            >
              {p.is_featured ? (
                <Star className="h-4 w-4 text-secondary fill-secondary" />
              ) : (
                <Star className="h-4 w-4 text-border hover:text-secondary transition-colors" />
              )}
            </button>
          </TooltipTrigger>
          <TooltipContent>{p.is_featured ? "Remover destaque" : "Destacar produto"}</TooltipContent>
        </Tooltip>
      </TableCell>
      <TableCell className="hidden lg:table-cell">
        <Badge
          variant={p.stock > 0 ? "outline" : "destructive"}
          className={`text-[10px] ${p.stock > 0 ? "text-accent border-accent/30 bg-accent/5" : ""}`}
        >
          {p.stock > 0 ? "Publicado" : "Inativo"}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 opacity-50 group-hover:opacity-100 transition-opacity"
            >
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-44">
            <DropdownMenuItem asChild>
              <a
                href={`/produto/${p.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="cursor-pointer"
              >
                <Eye className="h-3.5 w-3.5 mr-2" />Visualizar na loja
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onEdit(p)} className="cursor-pointer">
              <Edit className="h-3.5 w-3.5 mr-2" />Editar produto
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onAiGenerate(p)}
              className="cursor-pointer text-amber-700 dark:text-amber-400 font-medium"
            >
              <Sparkles className="h-3.5 w-3.5 mr-2 text-amber-600" />Gerar com IA
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onToggleFeatured(p.id, p.is_featured)}
              className="cursor-pointer"
            >
              <Star className="h-3.5 w-3.5 mr-2" />{p.is_featured ? "Remover destaque" : "Destacar"}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={() => onDelete(p.id, p.name)}
              className="cursor-pointer text-destructive focus:text-destructive"
            >
              <Trash2 className="h-3.5 w-3.5 mr-2" />Excluir
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </TableCell>
    </TableRow>
  );
}

export default function AdminProductsPage() {
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editProduct, setEditProduct] = useState<any | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [aiModalProduct, setAiModalProduct] = useState<any | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [bulkAiModalOpen, setBulkAiModalOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [stockFilter, setStockFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"order" | "name" | "price" | "stock" | "created">("order");
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    const oldIndex = products.findIndex((p) => p.id === active.id);
    const newIndex = products.findIndex((p) => p.id === over.id);

    if (oldIndex === -1 || newIndex === -1) return;

    const reordered = arrayMove(products, oldIndex, newIndex).map((p, idx) => ({
      ...p,
      sort_order: idx + 1,
    }));
    setProducts(reordered);

    try {
      const updates = reordered.map((p) =>
        supabase.from("products").update({ sort_order: p.sort_order }).eq("id", p.id)
      );
      await Promise.all(updates);
      toast({
        title: "Ordem salva com sucesso!",
        description: "A nova ordem dos produtos já está visível na loja.",
      });
    } catch (err: any) {
      toast({
        title: "Erro ao salvar ordenação",
        description: err.message,
        variant: "destructive",
      });
      loadData();
    }
  };

  const loadData = async () => {
    setLoading(true);
    const [p, c] = await Promise.all([
      supabase.from("products").select("*").order("sort_order", { ascending: true }),
      supabase.from("categories").select("slug, name, emoji").order("sort_order"),
    ]);
    setProducts(p.data || []);
    setCategories(c.data || []);
    setLoading(false);
  };

  useEffect(() => { loadData(); }, []);

  const filtered = products
    .filter((p) => p.name.toLowerCase().includes(search.toLowerCase()))
    .filter((p) => categoryFilter === "all" || p.category_id === categoryFilter)
    .filter((p) => {
      if (stockFilter === "low") return p.stock > 0 && p.stock < 10;
      if (stockFilter === "out") return p.stock < 1;
      if (stockFilter === "in") return p.stock >= 10;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "order") return (a.sort_order ?? 0) - (b.sort_order ?? 0);
      if (sortBy === "price") return Number(b.price) - Number(a.price);
      if (sortBy === "stock") return a.stock - b.stock;
      if (sortBy === "created") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return a.name.localeCompare(b.name);
    });

  // Stats
  const totalProducts = products.length;
  const activeProducts = products.filter((p) => p.stock > 0).length;
  const lowStock = products.filter((p) => p.stock > 0 && p.stock < 10).length;
  const outOfStock = products.filter((p) => p.stock < 1).length;
  const featuredCount = products.filter((p) => p.is_featured).length;

  const buildPageContent = (form: ProductFormData) => ({
    ...form.page_content,
    gallery_urls: form.gallery_urls,
    short_description: form.short_description,
    barcode: form.barcode, supplier: form.supplier, origin: form.origin,
    expiry_days: form.expiry_days, artisanal_seal: form.artisanal_seal,
    highlight_home: form.highlight_home, is_active: form.is_active,
    is_virtual: form.is_virtual, product_type: form.product_type,
    internal_notes: form.internal_notes, sale_start: form.sale_start, sale_end: form.sale_end,
    cost_price: form.cost_price, prep_time_minutes: form.prep_time_minutes,
    offer_days: form.offer_days,
    // Oferta (seção PROMOÇÕES): guardados em page_content, sem
    // coluna própria no banco.
    is_offer: form.is_offer, offer_image_url: form.offer_image_url,
    // Adicionais: grupos com itens e preços, guardados em
    // page_content, sem coluna própria no banco.
    addons: form.addons,
    low_stock_threshold: form.low_stock_threshold, allow_backorder: form.allow_backorder,
    sale_unit: form.sale_unit, stock_status: form.stock_status,
    shipping_class: form.shipping_class, special_shipping: form.special_shipping,
    logistics_notes: form.logistics_notes,
    seo_title: form.seo_title, meta_description: form.meta_description, focus_keyword: form.focus_keyword,
    tags: form.tags, brand: form.brand, collection: form.collection,
    related_products: form.related_products, upsell_products: form.upsell_products,
    display_order: form.display_order,
  });

  const handleCreate = async (form: ProductFormData, status: "draft" | "published") => {
    const slug = form.slug || form.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const { error } = await supabase.from("products").insert({
      name: form.name, slug, category_id: form.categories[0] || form.category_id, description: form.description,
      price: Number(form.price) || 0, image_url: form.image_url, weight: form.weight,
      is_featured: form.is_featured, stock: Number(form.stock) || 0,
      sale_price: form.sale_price ? Number(form.sale_price) : null,
      sku: form.sku || null,
      length_cm: Number(form.length) || 0,
      width_cm: Number(form.width) || 0,
      height_cm: Number(form.height) || 0,
      page_content: buildPageContent(form) as any,
    }).select().single();
    if (error) { toast({ title: "Erro", description: error.message, variant: "destructive" }); throw new Error(error.message); }
    toast({ title: status === "draft" ? "Rascunho salvo!" : "Produto publicado!" });
    loadData();
  };

  const handleEdit = async (form: ProductFormData) => {
    if (!editProduct) return;
    const slug = form.slug || form.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "");
    const { error } = await supabase.from("products").update({
      name: form.name, slug, category_id: form.categories[0] || form.category_id, description: form.description,
      price: Number(form.price) || 0, image_url: form.image_url, weight: form.weight,
      is_featured: form.is_featured, stock: Number(form.stock) || 0,
      sale_price: form.sale_price ? Number(form.sale_price) : null,
      sku: form.sku || null,
      length_cm: Number(form.length) || 0,
      width_cm: Number(form.width) || 0,
      height_cm: Number(form.height) || 0,
      page_content: buildPageContent(form) as any,
      updated_at: new Date().toISOString(),
    }).eq("id", editProduct.id).select().single();
    if (error) { toast({ title: "Erro ao atualizar", description: error.message, variant: "destructive" }); throw new Error(error.message); }
    toast({ title: "Produto atualizado!" });
    setEditProduct(null);
    loadData();
  };

  const handleDelete = async (id: number, name: string) => {
    if (!confirm(`Tem certeza que deseja excluir "${name}"?`)) return;
    const { error } = await deleteProduct(id);
    if (error) { toast({ title: "Erro ao deletar", description: error, variant: "destructive" }); return; }
    toast({ title: "Produto removido" });
    loadData();
  };

  const handleToggleFeatured = async (id: number, current: boolean) => {
    await toggleFeatured(id, !current);
    toast({ title: current ? "Destaque removido" : "Produto destacado!" });
    loadData();
  };

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((p) => p.id)));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0) return;
    if (!confirm(`Tem certeza que deseja excluir ${selectedIds.size} produto(s)?`)) return;
    setDeleting(true);
    const ids = Array.from(selectedIds);
    const { error } = await deleteProductsBulk(ids);
    setDeleting(false);
    if (error) { toast({ title: "Erro ao excluir", description: error, variant: "destructive" }); return; }
    toast({ title: `${ids.length} produto(s) excluído(s)` });
    setSelectedIds(new Set());
    loadData();
  };

  const getCategoryName = (slug: string) => {
    const cat = categories.find((c) => c.slug === slug);
    return cat ? `${cat.emoji || ""} ${cat.name}` : slug;
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-2xl font-serif font-bold text-foreground">Produtos</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Gerencie o catálogo do Empório Queijo Mineiro</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button
              variant="outline"
              size="sm"
              onClick={() => exportProductTemplate(categories)}
              className="gap-2 text-xs h-9"
              title="Baixar planilha modelo para preenchimento de produtos"
            >
              <Download className="h-4 w-4 text-muted-foreground" />
              <span>Exportar Modelo</span>
            </Button>
            <ProductImportModal
              categories={categories}
              existingProducts={products}
              onImportSuccess={loadData}
            />
            <ProductFormModal onSave={handleCreate} />
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <button onClick={() => { setCategoryFilter("all"); setStockFilter("all"); }} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
            <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center"><Package className="h-4 w-4 text-primary" /></div>
            <div><p className="text-lg font-bold font-serif text-foreground">{totalProducts}</p><p className="text-[11px] text-muted-foreground">Total</p></div>
          </button>
          <button onClick={() => { setStockFilter("in"); setCategoryFilter("all"); }} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
            <div className="h-9 w-9 rounded-lg bg-accent/10 flex items-center justify-center"><CheckCircle2 className="h-4 w-4 text-accent" /></div>
            <div><p className="text-lg font-bold font-serif text-foreground">{activeProducts}</p><p className="text-[11px] text-muted-foreground">Ativos</p></div>
          </button>
          <button onClick={() => { setStockFilter("low"); setCategoryFilter("all"); }} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
            <div className="h-9 w-9 rounded-lg bg-secondary/10 flex items-center justify-center"><AlertTriangle className="h-4 w-4 text-secondary" /></div>
            <div><p className="text-lg font-bold font-serif text-foreground">{lowStock}</p><p className="text-[11px] text-muted-foreground">Estoque baixo</p></div>
          </button>
          <button onClick={() => { setStockFilter("out"); setCategoryFilter("all"); }} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
            <div className="h-9 w-9 rounded-lg bg-destructive/10 flex items-center justify-center"><XCircle className="h-4 w-4 text-destructive" /></div>
            <div><p className="text-lg font-bold font-serif text-foreground">{outOfStock}</p><p className="text-[11px] text-muted-foreground">Esgotados</p></div>
          </button>
          <button onClick={() => { setStockFilter("all"); setCategoryFilter("all"); }} className="flex items-center gap-3 p-3 rounded-xl border border-border bg-card hover:bg-muted/50 transition-colors text-left">
            <div className="h-9 w-9 rounded-lg bg-secondary/10 flex items-center justify-center"><Star className="h-4 w-4 text-secondary" /></div>
            <div><p className="text-lg font-bold font-serif text-foreground">{featuredCount}</p><p className="text-[11px] text-muted-foreground">Destaques</p></div>
          </button>
        </div>
      </div>

      {/* Filters & Table */}
      <Card className="overflow-hidden">
        {/* Toolbar */}
        <div className="px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 border-b border-border bg-card">
          <div className="flex items-center gap-2 flex-1">
            <Search className="h-4 w-4 text-muted-foreground shrink-0" />
            <Input placeholder="Buscar produto..." value={search} onChange={(e) => setSearch(e.target.value)} className="max-w-xs h-9 text-sm" />
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 w-[160px] text-xs">
                <Filter className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas categorias</SelectItem>
                {categories.map((c) => <SelectItem key={c.slug} value={c.slug}>{c.emoji} {c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={stockFilter} onValueChange={setStockFilter}>
              <SelectTrigger className="h-9 w-[140px] text-xs">
                <SelectValue placeholder="Estoque" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todo estoque</SelectItem>
                <SelectItem value="in">Em estoque</SelectItem>
                <SelectItem value="low">Estoque baixo</SelectItem>
                <SelectItem value="out">Esgotados</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
              <SelectTrigger className="h-9 w-[170px] text-xs">
                <ArrowUpDown className="h-3.5 w-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="order">Ordem da loja (Arraste)</SelectItem>
                <SelectItem value="name">Nome</SelectItem>
                <SelectItem value="price">Preço</SelectItem>
                <SelectItem value="stock">Estoque</SelectItem>
                <SelectItem value="created">Recentes</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results info */}
        <div className="px-4 py-2 flex items-center justify-between bg-muted/30 border-b border-border">
          <p className="text-xs text-muted-foreground">
            {selectedIds.size > 0
              ? `${selectedIds.size} selecionado(s)`
              : `${filtered.length} produto${filtered.length !== 1 ? "s" : ""}${(categoryFilter !== "all" || stockFilter !== "all" || search) ? " filtrado" + (filtered.length !== 1 ? "s" : "") : ""}`
            }
          </p>
          <div className="flex items-center gap-2">
            {selectedIds.size > 0 && (
              <>
                <Button
                  size="sm"
                  className="h-7 text-xs bg-amber-600 hover:bg-amber-700 text-white gap-1.5 shadow-sm"
                  onClick={() => setBulkAiModalOpen(true)}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  Gerar com IA ({selectedIds.size})
                </Button>
                <Button variant="destructive" size="sm" className="h-7 text-xs" onClick={handleBulkDelete} disabled={deleting}>
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" />
                  {deleting ? "Excluindo..." : `Excluir ${selectedIds.size}`}
                </Button>
              </>
            )}
            {(categoryFilter !== "all" || stockFilter !== "all" || search) && (
              <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => { setSearch(""); setCategoryFilter("all"); setStockFilter("all"); }}>
                Limpar filtros
              </Button>
            )}
          </div>
        </div>

        {/* Order Mode notification banner */}
        {sortBy === "order" && (
          <div className="bg-amber-500/10 border-b border-amber-500/20 px-4 py-2 flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
            <GripVertical className="h-3.5 w-3.5 text-amber-600 shrink-0" />
            <span>
              <strong>Modo de Ordenação:</strong> Arraste os produtos pelo ícone para definir a posição que eles aparecem na loja. A ordem é salva automaticamente.
            </span>
          </div>
        )}

        {/* Table */}
        <CardContent className="p-0">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-8 px-2 text-center text-[10px] text-muted-foreground font-mono">
                    {sortBy === "order" ? "Pos." : "#"}
                  </TableHead>
                  <TableHead className="w-10 px-3">
                    <Checkbox
                      checked={filtered.length > 0 && selectedIds.size === filtered.length}
                      onCheckedChange={toggleSelectAll}
                      aria-label="Selecionar todos"
                    />
                  </TableHead>
                  <TableHead className="w-[300px] text-xs font-semibold uppercase tracking-wider text-muted-foreground">Produto</TableHead>
                  <TableHead className="hidden md:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground">Categoria</TableHead>
                  <TableHead className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Preço</TableHead>
                  <TableHead className="hidden md:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground">Estoque</TableHead>
                  <TableHead className="hidden lg:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground text-center">Destaque</TableHead>
                  <TableHead className="hidden lg:table-cell text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</TableHead>
                  <TableHead className="text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground w-[100px]">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <SortableContext
                items={filtered.map((p: any) => p.id)}
                strategy={verticalListSortingStrategy}
              >
                <TableBody>
                  {loading && (
                    <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      <div className="flex flex-col items-center gap-2"><Package className="h-8 w-8 opacity-30 animate-pulse" /><span className="text-sm">Carregando produtos...</span></div>
                    </TableCell></TableRow>
                  )}
                  {!loading && filtered.length === 0 && (
                    <TableRow><TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                      <div className="flex flex-col items-center gap-2"><Package className="h-8 w-8 opacity-30" /><span className="text-sm">Nenhum produto encontrado</span></div>
                    </TableCell></TableRow>
                  )}
                  {filtered.map((p: any) => (
                    <SortableProductRow
                      key={p.id}
                      p={p}
                      isSelected={selectedIds.has(p.id)}
                      isOrderMode={sortBy === "order"}
                      onToggleSelect={toggleSelect}
                      onToggleFeatured={handleToggleFeatured}
                      onEdit={(prod) => { setEditProduct(prod); setEditModalOpen(true); }}
                      onAiGenerate={(prod) => { setAiModalProduct(prod); setAiModalOpen(true); }}
                      onDelete={handleDelete}
                      getCategoryName={getCategoryName}
                    />
                  ))}
                </TableBody>
              </SortableContext>
            </Table>
          </DndContext>
        </CardContent>
      </Card>

      {/* Edit modal */}
      {editProduct && (
        <ProductFormModal
          onSave={handleEdit}
          isEdit
          initialData={productToFormData(editProduct)}
          open={editModalOpen}
          onOpenChange={(v) => { setEditModalOpen(v); if (!v) setEditProduct(null); }}
        />
      )}

      {/* AI Generator Modal (Individual or Bulk) */}
      {(aiModalProduct || bulkAiModalOpen) && (
        <ProductAIGeneratorModal
          product={aiModalProduct}
          products={bulkAiModalOpen ? products.filter((p) => selectedIds.has(p.id)) : undefined}
          open={aiModalOpen || bulkAiModalOpen}
          onOpenChange={(v) => {
            if (!v) {
              setAiModalOpen(false);
              setBulkAiModalOpen(false);
              setAiModalProduct(null);
            }
          }}
          onSuccess={() => {
            setSelectedIds(new Set());
            loadData();
          }}
        />
      )}
    </div>
  );
}

