"""Baixa as ofertas de doisporum.net e gera data/ofertas.json. Uso: python scripts/extrair.py"""
import html, json, re, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from geo import LINK_ERRADO, coordenada
from janelas import DATAS_BLOQUEADAS, OBS_RESERVA, REGRAS, VALIDO_DE

BASE = "https://doisporum.net"
DATA = Path(__file__).parent.parent / "data"
PERIODOS = {"M": ("café da manhã", "07:00", "11:00"), "A": ("almoço", "12:00", "15:00"),
            "J": ("jantar", "19:00", "23:00"), "D": ("funcionamento", None, None)}
CATEGORIAS = {1: "Comer", 2: "Beber & Balada", 3: "Cultura & Lazer"}

BAIRROS = {193: ["Consolação"], 195: ["Brooklin Novo"], 200: ["Barra Funda"], 204: ["República"], 238: ["Brooklin Novo"],
           250: ["Pinheiros"], 280: ["Pinheiros", "Vila Madalena", "Higienópolis", "Vila Olímpia",
                              "Jardim Universidade Pinheiros", "Jardim Paulista"],
           311: ["Brooklin Novo"], 318: ["Parque do Ibirapuera"], 317: ["Parque do Ibirapuera"]}

get = lambda path: urllib.request.urlopen(BASE + path, timeout=60).read().decode()
limpa = lambda s: re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", s))).strip()
tags = lambda tag, s: [limpa(x) for x in re.findall(rf"<{tag}[ >].*?</{tag}>", s, re.S)]


def janelas(spec):
    out = []
    for parte in spec.split(";"):
        corpo, _, variante = parte.strip().partition("#")
        corpo, _, unidade = corpo.partition("@")
        dias, per = corpo.split()
        base = {"dias": list(range(1, 8)) if dias in "*?" else [int(d) for d in dias],
                "unidade": int(unidade) if unidade else None, "variante": variante or None}
        if ":" in per:
            ini, fim = per.split("-")
            out.append(base | {"periodo": None, "inicio": ini, "fim": fim or None, "horario_oficial": True})
        else:
            out += [base | dict(zip(("periodo", "inicio", "fim"), PERIODOS[p])) | {"horario_oficial": False} for p in per]
    return out


def unidade(id_, i, url, spans):
    end = spans[0]
    lat, lng, fonte = coordenada(id_, i, url)
    cep = re.search(r"\d{5}-\d{3}", end)
    cidade = re.search(r"(Barueri|Campinas|Guarulhos)", end)
    bairro = re.search(r" - ([^-,]+?)(?: \([^)]*\))?,+ \d{5}-", end)
    return {"endereco": end, "bairro": BAIRROS[id_][i] if id_ in BAIRROS else bairro[1], "cep": cep and cep[0],
            "cidade": cidade[0] if cidade else "São Paulo",
            "telefone": spans[1] if len(spans) > 1 else None, "maps_url": None if (id_, i) in LINK_ERRADO else url,
            "lat": lat, "lng": lng, "geo_fonte": fonte}


def oferta(id_, categoria):
    h = get(f"/offer/{id_}/")
    h = h[h.index('<h3 class="text-red'):h.index("pwa-install-modal-root")]
    nome, titulo = tags("h3", h)
    spec, flags = REGRAS[id_]
    site = re.search(r'<a href="([^"]+)"\s+class="flex flex-row items-center', h)
    locais = re.findall(r'<a href="([^"]*)" class="" target="_blank">(.*?)</a>', h, re.S)
    return {
        "id": id_, "nome": nome, "categoria": categoria[nome], "oferta": titulo, "regras": tags("h4", h)[0],
        "descricao": " ".join(limpa(x) for x in re.findall(r'<p class="text-md mb-6.*?</p>', h, re.S)),
        "janelas": janelas(spec), "dias_informados": "?" not in spec,
        "reserva": "R" in flags, "reserva_obs": OBS_RESERVA.get(id_),
        "exceto_feriados": "F" in flags, "exceto_datas_comemorativas": "C" in flags,
        "exceto_vesperas": "V" in flags, "aceita_feriados": "H" in flags,
        "valido_de": VALIDO_DE.get(id_, "2026-12-21"), "valido_ate": "2027-12-20",
        "datas_bloqueadas": DATAS_BLOQUEADAS.get(id_, []),
        "unidades": [unidade(id_, i, u, [limpa(s) for s in re.findall(r"<span>(.*?)</span>", b, re.S)])
                     for i, (u, b) in enumerate(locais)],
        "site": site and site[1], "url": f"{BASE}/offer/{id_}/",
    }


if __name__ == "__main__":
    ids = sorted({int(i) for i in re.findall(r"/offer/(\d+)/", get("/?region=1&currentCount=200"))})
    categoria = {limpa(n): nome for c, nome in CATEGORIAS.items()
                 for n in re.findall(r'<span class="block font-black">(.*?)</span>',
                                     get(f"/offers-overview-modal/?region=1&category={c}"))}
    with ThreadPoolExecutor(4) as ex:
        ofertas = list(ex.map(lambda i: oferta(i, categoria), ids))
    (DATA / "ofertas.json").write_text(json.dumps(ofertas, ensure_ascii=False, indent=1))
