import L from 'leaflet'
import 'leaflet.markercluster'
import 'leaflet.markercluster/dist/MarkerCluster.css'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { cores, type Oferta } from './ofertas'

export type Ponto = { oferta: Oferta; unidade: number; usado: boolean; apagado: boolean }
type Props = { pontos: Ponto[]; posicao: [number, number] | null; aoAbrir: (o: Oferta) => void }

const pino = ({ oferta, usado, apagado }: Ponto) =>
  L.divIcon({
    className: '',
    html: `<span class="pino ${usado ? 'usado' : ''} ${apagado ? 'confirmar' : ''}" style="--cor:${cores[oferta.categoria]}"></span>`,
    iconSize: [30, 30],
  })

export function Mapa({ pontos, posicao, aoAbrir }: Props) {
  const div = useRef<HTMLDivElement>(null)
  const mapa = useRef<L.Map>(null)
  const abrir = useRef(aoAbrir)
  abrir.current = aoAbrir

  useEffect(() => {
    const m = L.map(div.current!, { zoomControl: false }).setView([-23.568, -46.678], 13)
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(m)
    mapa.current = m
    return () => void m.remove()
  }, [])

  useEffect(() => {
    const grupo = L.markerClusterGroup({
      maxClusterRadius: 38,
      showCoverageOnHover: false,
      iconCreateFunction: c => L.divIcon({ className: '', html: `<span class="grupo">${c.getChildCount()}</span>`, iconSize: [38, 38] }),
    })
    grupo.addLayers(
      pontos.map(p => {
        const u = p.oferta.unidades[p.unidade]
        return L.marker([u.lat, u.lng], { icon: pino(p), title: p.oferta.nome, alt: p.oferta.nome }).on('click', () => abrir.current(p.oferta))
      }),
    )
    mapa.current!.addLayer(grupo)
    return () => void mapa.current?.removeLayer(grupo)
  }, [pontos])

  useEffect(() => {
    if (!posicao) return
    const eu = L.circleMarker(posicao, { radius: 8, color: '#fff', weight: 3, fillColor: '#1467d8', fillOpacity: 1 }).addTo(mapa.current!)
    mapa.current!.setView(posicao, 15)
    return () => void eu.remove()
  }, [posicao])

  return <div ref={div} className="mapa" />
}
