import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';

const outputPath = 'C:\\Users\\crist\\Desktop\\Emporio\\modelo-produtos-emporio-minas-atualizado.xlsx';

const templateRows = [
  {
    "Nome do Produto*": "Cachaça Envelhecida Ouro de Carvalho 750ml",
    "SKU": "CCH-001",
    "Categoria*": "Cachaças",
    "Preço (R$)*": 89.90,
    "Preço Promocional (R$)": 69.90,
    "Estoque*": 25,
    "Peso ou Volume (ex: 500g, 750ml)": "750ml",
    "Comprimento (cm)": 31,
    "Largura (cm)": 10,
    "Altura (cm)": 10,
    "Pasta da capa": "C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaca Ouro",
    "Descrição": "Cachaça artesanal de alambique descansada 2 anos em barris de carvalho europeu. Notas suaves de baunilha, caramelo e madeira nobre.",
    "Destaque (Sim/Não)": "Sim"
  },
  {
    "Nome do Produto*": "Cachaça Prata Tradicional de Alambique 670ml",
    "SKU": "CCH-002",
    "Categoria*": "Cachaças",
    "Preço (R$)*": 55.00,
    "Preço Promocional (R$)": 44.90,
    "Estoque*": 30,
    "Peso ou Volume (ex: 500g, 750ml)": "670ml",
    "Comprimento (cm)": 30,
    "Largura (cm)": 10,
    "Altura (cm)": 10,
    "Pasta da capa": "C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Cachaca Prata",
    "Descrição": "Cachaça branca clássica descansada em dornas de inox. Aroma fresco de cana-de-açúcar, ideal para caipirinhas e aperitivos.",
    "Destaque (Sim/Não)": "Não"
  },
  {
    "Nome do Produto*": "Queijo Canastra Artesanal Meia Cura",
    "SKU": "QJC-001",
    "Categoria*": "Queijos",
    "Preço (R$)*": 89.90,
    "Preço Promocional (R$)": 79.90,
    "Estoque*": 20,
    "Peso ou Volume (ex: 500g, 750ml)": "1kg",
    "Comprimento (cm)": 18,
    "Largura (cm)": 18,
    "Altura (cm)": 8,
    "Pasta da capa": "C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Queijo Canastra",
    "Descrição": "Autêntico queijo da Serra da Canastra com maturação de 22 dias, casca dourada e massa cremosa.",
    "Destaque (Sim/Não)": "Sim"
  },
  {
    "Nome do Produto*": "Doce de Leite Viçosa Tradicional",
    "SKU": "DCL-001",
    "Categoria*": "Doces",
    "Preço (R$)*": 45.00,
    "Preço Promocional (R$)": 32.90,
    "Estoque*": 40,
    "Peso ou Volume (ex: 500g, 750ml)": "400g",
    "Comprimento (cm)": 12,
    "Largura (cm)": 12,
    "Altura (cm)": 10,
    "Pasta da capa": "C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Doce Vicosa",
    "Descrição": "Tradicionalíssimo doce de leite mineiro eleito diversas vezes o melhor do Brasil. Consistência sedosa e aveludada.",
    "Destaque (Sim/Não)": "Sim"
  },
  {
    "Nome do Produto*": "Carne na Lata Temperada Cozida na Banha",
    "SKU": "CRN-001",
    "Categoria*": "Carnes",
    "Preço (R$)*": 150.00,
    "Preço Promocional (R$)": 89.90,
    "Estoque*": 15,
    "Peso ou Volume (ex: 500g, 750ml)": "900g",
    "Comprimento (cm)": 15,
    "Largura (cm)": 15,
    "Altura (cm)": 15,
    "Pasta da capa": "C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\Carne na lata",
    "Descrição": "Cortes suínos nobres temperados e fritos lentamente na própria banha caipira. Carne suculenta desmanchando na boca.",
    "Destaque (Sim/Não)": "Sim"
  }
];

const instructionsRows = [
  { "Coluna": "Nome do Produto*", "Obrigatório": "SIM", "Regras e Dicas": "Nome completo e descritivo do produto para a loja." },
  { "Coluna": "SKU", "Obrigatório": "NÃO", "Regras e Dicas": "Código de estoque único (ex: CCH-001). Usado para atualizar o produto se já existir." },
  { "Coluna": "Categoria*", "Obrigatório": "SIM", "Regras e Dicas": "Opções: Cachaças, Queijos, Doces, Cafés, Carnes, Kits ou Geral." },
  { "Coluna": "Preço (R$)*", "Obrigatório": "SIM", "Regras e Dicas": "Preço normal do produto. Use ponto ou vírgula decimal (ex: 89.90)." },
  { "Coluna": "Preço Promocional (R$)", "Obrigatório": "NÃO", "Regras e Dicas": "Preço com desconto. Deixe vazio se o produto não estiver em promoção." },
  { "Coluna": "Estoque*", "Obrigatório": "SIM", "Regras e Dicas": "Quantidade de unidades disponíveis (número inteiro)." },
  { "Coluna": "Peso ou Volume", "Obrigatório": "SIM", "Regras e Dicas": "Para Cachaças/Bebidas: digite o volume (ex: 750ml, 670ml, 1L). O sistema exibe o volume para o cliente e calcula automaticamente o peso bruto com a garrafa de vidro (~1.300g) para o frete dos Correios/Melhor Envio!\nPara Queijos/Doces: digite em gramas ou quilos (ex: 500g, 1kg)." },
  { "Coluna": "Comprimento / Largura / Altura", "Obrigatório": "NÃO", "Regras e Dicas": "Em centímetros. Para garrafas (ml/L), se deixar vazio o sistema usa 31 x 10 x 10 cm automaticamente." },
  { "Coluna": "Pasta da capa", "Obrigatório": "NÃO", "Regras e Dicas": "Caminho da pasta que contém a foto da capa no seu computador (ex: C:\\Users\\crist\\Desktop\\Emporio\\Produtos\\NomeDaPasta)." },
  { "Coluna": "Descrição", "Obrigatório": "NÃO", "Regras e Dicas": "Texto descritivo com história, ingredientes e notas de degustação." },
  { "Coluna": "Destaque (Sim/Não)", "Obrigatório": "NÃO", "Regras e Dicas": "Preencha com 'Sim' para o produto aparecer nos destaques da página inicial." }
];

const categoriesRows = [
  { "Nome da Categoria": "Cachaças", "Slug no Sistema": "cachacas", "Ícone": "🥃", "Exemplos": "Cachaça Prata, Ouro, Envelhecida em Amburana, Carvalho" },
  { "Nome da Categoria": "Queijos", "Slug no Sistema": "queijo", "Ícone": "🧀", "Exemplos": "Canastra, Meia Cura, Parmesão, Provolone" },
  { "Nome da Categoria": "Doces", "Slug no Sistema": "doce", "Ícone": "🍯", "Exemplos": "Doce de Leite, Goiabada Cascão, Compotas em Calda" },
  { "Nome da Categoria": "Carnes", "Slug no Sistema": "carnes", "Ícone": "🥩", "Exemplos": "Carne na Lata, Torresmo, Linguiça Defumada" },
  { "Nome da Categoria": "Cafés", "Slug no Sistema": "cafe", "Ícone": "☕", "Exemplos": "Café Gourmet, Especial da Mantiqueira, Moído ou Grãos" },
  { "Nome da Categoria": "Kits", "Slug no Sistema": "kits", "Ícone": "🎁", "Exemplos": "Kit Degustação, Cesta Mineira, Kit 4 Queijos" }
];

const wb = XLSX.utils.book_new();

const wsModel = XLSX.utils.json_to_sheet(templateRows);
wsModel["!cols"] = [
  { wch: 45 }, // Nome
  { wch: 12 }, // SKU
  { wch: 16 }, // Categoria
  { wch: 14 }, // Preço
  { wch: 22 }, // Preço Promo
  { wch: 10 }, // Estoque
  { wch: 32 }, // Peso ou Volume
  { wch: 18 }, // Comprimento
  { wch: 15 }, // Largura
  { wch: 15 }, // Altura
  { wch: 55 }, // Pasta da capa
  { wch: 60 }, // Descrição
  { wch: 18 }  // Destaque
];
XLSX.utils.book_append_sheet(wb, wsModel, "Produtos (Preencher Aqui)");

const wsInstructions = XLSX.utils.json_to_sheet(instructionsRows);
wsInstructions["!cols"] = [{ wch: 30 }, { wch: 14 }, { wch: 80 }];
XLSX.utils.book_append_sheet(wb, wsInstructions, "Instruções de Preenchimento");

const wsCategories = XLSX.utils.json_to_sheet(categoriesRows);
wsCategories["!cols"] = [{ wch: 22 }, { wch: 20 }, { wch: 10 }, { wch: 60 }];
XLSX.utils.book_append_sheet(wb, wsCategories, "Categorias Disponíveis");

XLSX.writeFile(wb, outputPath);
console.log(`Planilha modelo atualizada com sucesso em: ${outputPath}`);
