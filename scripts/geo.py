"""Coordenadas: posição no link oficial do Google Maps, com correções para links errados ou sem posição."""
import re
import urllib.error
import urllib.request

# (id, índice da unidade): (lat, lng, fonte)
CORRECOES = {
    (193, 0): (-23.5544366, -46.6562818, "aproximada"),  # Food Street: só a rua
    (195, 0): (-23.6165465, -46.6975882, "osm"),         # Grand Hyatt: link aponta para a Vila Leopoldina
    (238, 0): (-23.6165465, -46.6975882, "osm"),
    (311, 0): (-23.6165465, -46.6975882, "osm"),
    (200, 0): (-23.5282143, -46.6730912, "aproximada"),  # Fazenda Churrascada: só a rua
    (217, 0): (-23.5610983, -46.6919368, "osm"),         # Casa Rios
    (230, 0): (-23.5642200, -46.6981451, "osm"),         # Filó: link é o do Farabbud
    (250, 0): (-23.5605875, -46.6749034, "osm"),         # Padoca do Jaca
    (325, 0): (-23.5681400, -46.6948781, "osm"),         # Fitó Pinheiros
    (360, 0): (-23.5361282, -46.6751432, "osm"),         # Goat: link é o do Cinesala
}
LINK_ERRADO = {(195, 0), (238, 0), (311, 0), (230, 0), (360, 0)}


class SemRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a):
        return None


opener = urllib.request.build_opener(SemRedirect)


def coordenada(id_, i, url):
    if (id_, i) in CORRECOES:
        return CORRECOES[id_, i]
    try:
        opener.open(url, timeout=30)
    except urllib.error.HTTPError as redirect:
        lat, lng = re.search(r"!3d(-?[\d.]+)!4d(-?[\d.]+)", redirect.headers["Location"]).groups()
    return float(lat), float(lng), "google"
