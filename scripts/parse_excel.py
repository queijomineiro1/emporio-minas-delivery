import os
import sys
import zipfile
import xml.etree.ElementTree as ET
import re
import json

excel_path = r"C:\Users\crist\Desktop\Emporio\modelo-produtos-emporio-minas.xlsx"
output_json = os.path.join(os.path.dirname(__file__), "products_to_import.json")

def col2idx(col_str):
    idx = 0
    for ch in col_str:
        idx = idx * 26 + (ord(ch) - ord('A') + 1)
    return idx - 1

def slugify(text):
    text = text.lower().strip()
    replacements = {
        'á': 'a', 'à': 'a', 'ã': 'a', 'â': 'a', 'ä': 'a',
        'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
        'í': 'i', 'ì': 'i', 'î': 'i', 'ï': 'i',
        'ó': 'o', 'ò': 'o', 'õ': 'o', 'ô': 'o', 'ö': 'o',
        'ú': 'u', 'ù': 'u', 'û': 'u', 'ü': 'u',
        'ç': 'c', 'ñ': 'n'
    }
    for orig, rep in replacements.items():
        text = text.replace(orig, rep)
    text = re.sub(r"[^\w\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text)
    return text.strip("-")

DESCRIPTIONS = {
    "requeijao-com-raspa-divinos": (
        "Produzido artesanalmente nas montanhas de Minas Gerais, o **Requeijão com Raspa Divino's** é a mais pura expressão da culinária tradicional da roça. "
        "Com textura cremosa inigualável e generosas raspas douradas de queijo cozido na panela de cobre, ele une a suavidade do requeijão ao toque rústico e tostado da raspa tradicional. "
        "Perfeito para saborear com um pão de queijo quentinho, torradas ou no café da manhã com um bom café coado."
    ),
    "requeijao-divinos": (
        "O autêntico **Requeijão em Barra Divino's** resgata a verdadeira tradição dos mestres queijeiros mineiros. "
        "Feito com leite selecionado de fazenda e massa cozida lentamente no tacho, entrega uma consistência macia, corte perfeito e sabor lácteo suave e aveludado. "
        "Ideal para ser fatiado, derretido em frigideira ou harmonizado com goiabada cascão e café fresquinho."
    ),
    "requeijao-bom-da-fazenda": (
        "Com a cremosidade e o sabor inconfundível do campo, o **Requeijão Bom da Fazenda** é produzido com leite fresco e técnicas tradicionais que passam de geração em geração. "
        "Possui sabor equilibrado, textura firme no ponto de corte e toque amanteigado que agrada a toda a família. "
        "Um clássico na mesa mineira, indispensável no café da tarde com broa de milho e pão caseiro."
    ),
    "queijo-diamond-golden-serra-da-mantiqueira": (
        "Uma obra-prima da queijaria artesanal da **Serra da Mantiqueira**, o **Queijo Diamond Golden** é maturado pacientemente em altitude, "
        "desenvolvendo uma casca dourada exuberante e massa densa com notas florais e de castanhas. "
        "Cada lote expressa o terroir privilegiado das montanhas mineiras, resultando em um sabor nobre, complexo e ligeiramente adocicado no final. "
        "Harmoniza perfeitamente com vinhos finos, cervejas artesanais e méis silvestres."
    ),
    "doce-de-leite-em-cubos-tropical": (
        "A simplicidade e a nostalgia dos doces de fazenda em pequenas porções de puro sabor. "
        "O **Doce de Leite em Cubos Tropical** é preparado com leite puro e cozimento lento até alcançar o ponto perfeito: firme por fora, derretendo suavemente por dentro. "
        "Prático e irresistível, é aquele docinho com gosto de infância para acompanhar um queijo fresco ou adoçar o dia."
    ),
    "goiabada-cascao-estacao-minas": (
        "Elaborada em tachos de cobre segundo a centenária receita mineira, a **Goiabada Cascão Estação Minas** leva goiabas selecionadas com pedaços rústicos da casca, "
        "conferindo textura encorpada e brilho cristalizado natural. "
        "Com equilíbrio ideal entre acidez e doçura, é a parceira definitiva para fazer o verdadeiro 'Romeu e Julieta' ao lado de um bom queijo da Serra."
    ),
    "doce-em-pedacos-tropical-com-leite-e-cafe": (
        "Uma homenagem irresistível a dois dos maiores orgulhos de Minas Gerais: o leite puro da roça e o café especial. "
        "O **Doce Tropical com Leite e Café** combina a doçura aveludada do leite condensado artesanal com o aroma marcante e as notas tostadas do café mineiro. "
        "Textura macia com pedaços que derretem na boca, proporcionando uma experiência sensorial inesquecível."
    ),
    "doce-de-goiaba-cremoso-vovo-olavo": (
        "O carinho e o afeto das receitas de família embalados em um pote de pura tradição. "
        "O **Doce de Goiaba Cremoso Vovó Olavo (600g)** é feito com polpa de goiaba madura cozida lentamente, "
        "preservando o aroma frutado e uma cremosidade brilhante que desliza na colher. "
        "Excelente para cobrir bolos, rechear pães ou servir com queijo meia cura."
    ),
    "doce-em-pedacos-tropical-com-leite-e-raspas-de-limao-suico": (
        "A harmonia perfeita entre a riqueza do leite e o frescor cítrico. "
        "Este doce artesanal em pedaços combina a base de leite cozido com raspas finas de limão suíço, "
        "que equilibram a doçura com um aroma cítrico vibrante e refrescante. "
        "Uma iguaria sofisticada e artesanal para surpreender os paladares mais exigentes."
    ),
    "doce-de-goiaba-cremoso-vovo-olavo-300g": (
        "A versão de 300g do consagrado **Doce de Goiaba Cremoso Vovó Olavo**, perfeita para quem busca a dose ideal de sabor artesanal. "
        "Produzido com frutas selecionadas e sem conservantes artificiais, traz a textura aveludada e o sabor puro da fruta colhida no pomar. "
        "Ideal para presentear, compor cestas ou ter sempre à mão para uma sobremesa reconfortante."
    ),
}

with zipfile.ZipFile(excel_path, 'r') as z:
    shared_strings = []
    if 'xl/sharedStrings.xml' in z.namelist():
        tree = ET.fromstring(z.read('xl/sharedStrings.xml'))
        for si in tree.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}si'):
            text = ''.join(t.text for t in si.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}t') if t.text)
            shared_strings.append(text)
    
    sheet = ET.fromstring(z.read('xl/worksheets/sheet1.xml'))
    rows = []
    for row in sheet.findall('.//{http://schemas.openxmlformats.org/spreadsheetml/2006/main}row'):
        row_dict = {}
        for c in row.findall('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}c'):
            cell_ref = c.get('r')
            m = re.match(r'([A-Z]+)(\d+)', cell_ref)
            if not m: continue
            col_idx = col2idx(m.group(1))
            t = c.get('t')
            v = c.find('{http://schemas.openxmlformats.org/spreadsheetml/2006/main}v')
            val = v.text if v is not None else ''
            if t == 's' and val.isdigit():
                val = shared_strings[int(val)]
            row_dict[col_idx] = val
        if row_dict:
            max_c = max(row_dict.keys())
            rows.append([row_dict.get(k, '') for k in range(max_c + 1)])

headers = rows[0]
products = []
for r in rows[1:]:
    name = r[0] if len(r) > 0 else ''
    if not name.strip(): continue
    
    item = {headers[j] if j < len(headers) else f'Col{j}': r[j] if j < len(r) else '' for j in range(len(headers))}
    
    prod_name = item.get("Nome do Produto*", "").strip()
    slug = slugify(prod_name)
    category_raw = item.get("Categoria*", "").strip().lower()
    
    if "cachac" in category_raw or "bebida" in category_raw:
        category_id = "cachacas"
    elif "carne" in category_raw:
        category_id = "carnes"
    elif "queijo" in category_raw:
        category_id = "queijo"
    elif "cafe" in category_raw:
        category_id = "cafe"
    elif "kit" in category_raw:
        category_id = "kits"
    else:
        category_id = "doce"
    
    price_val = float(item.get("Preço (R$)*", "0").replace(",", ".").strip() or 0)
    promo_raw = item.get("Preço Promocional (R$)", "").replace(",", ".").strip()
    sale_price_val = round(float(promo_raw), 2) if promo_raw else None
    
    stock_val = int(item.get("Estoque*", "20").strip() or 20)
    
    weight_raw = (
        item.get("Peso ou Volume (ex: 500g, 750ml)") or
        item.get("Peso ou Volume") or
        item.get("Peso (g ou kg)") or
        item.get("Volume") or
        item.get("Peso") or ""
    ).strip()

    is_liquid = ("ml" in weight_raw.lower()) or ("l" in weight_raw.lower() and "g" not in weight_raw.lower()) or category_id == "cachacas"
    if not weight_raw:
        display_weight = "750ml" if is_liquid else "500g"
    else:
        display_weight = weight_raw

    length_val = int(item.get("Comprimento (cm)", "").strip() or (31 if is_liquid else 16))
    width_val = int(item.get("Largura (cm)", "").strip() or (10 if is_liquid else 11))
    height_val = int(item.get("Altura (cm)", "").strip() or (10 if is_liquid else 5))
    
    folder_path = item.get("Pasta da capa", "").strip()
    image_file = None
    if os.path.exists(folder_path):
        candidates = [f for f in os.listdir(folder_path) if f.lower().endswith(('.png', '.jpg', '.jpeg', '.webp'))]
        if candidates:
            image_file = os.path.join(folder_path, candidates[0])
    
    is_featured = (item.get("Destaque (Sim/Não)", "").strip().lower() == "sim")
    
    desc = DESCRIPTIONS.get(slug, f"Delicioso {prod_name}, preparado com a autêntica tradição e qualidade artesanal mineira.")
    
    products.append({
        "name": prod_name,
        "slug": slug,
        "category_id": category_id,
        "price": price_val,
        "sale_price": sale_price_val,
        "stock": stock_val,
        "weight": display_weight,
        "length_cm": length_val,
        "width_cm": width_val,
        "height_cm": height_val,
        "is_featured": is_featured,
        "description": desc,
        "folder_path": folder_path,
        "image_file": image_file
    })

with open(output_json, 'w', encoding='utf-8') as f:
    json.dump(products, f, ensure_ascii=False, indent=2)

print(f"Successfully exported {len(products)} products to {output_json}")
