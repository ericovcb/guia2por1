import dados from '../data/ofertas.json'

export type Janela = {
  dias: number[]
  unidade: number | null
  variante: string | null
  periodo: string | null
  inicio: string | null
  fim: string | null
  horario_oficial: boolean
}

export type Unidade = {
  endereco: string
  bairro: string
  cidade: string
  telefone: string | null
  maps_url: string | null
  lat: number
  lng: number
  geo_fonte: string
}

export type Categoria = 'Comer' | 'Beber & Balada' | 'Cultura & Lazer'

export type Oferta = {
  id: number
  nome: string
  categoria: Categoria
  oferta: string
  regras: string
  descricao: string
  janelas: Janela[]
  dias_informados: boolean
  reserva: boolean
  reserva_obs: string | null
  exceto_feriados: boolean
  exceto_datas_comemorativas: boolean
  exceto_vesperas: boolean
  aceita_feriados: boolean
  valido_de: string
  valido_ate: string
  datas_bloqueadas: string[]
  unidades: Unidade[]
  site: string
  url: string
}

export const ofertas = (dados as Oferta[]).toSorted((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'))
export const categorias: Categoria[] = ['Comer', 'Beber & Balada', 'Cultura & Lazer']
export const cores: Record<Categoria, string> = {
  Comer: '#d3222a',
  'Beber & Balada': '#6a3fb5',
  'Cultura & Lazer': '#0a7566',
}
export const bairros = [...new Set(ofertas.flatMap(o => o.unidades.map(u => u.bairro)))].toSorted((a, b) =>
  a.localeCompare(b, 'pt-BR'),
)
