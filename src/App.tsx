import { useMemo, useState } from 'react'
import { type Avaliacao, avaliar } from './disponibilidade'
import { dataBr, Detalhe } from './Detalhe'
import { Escolher } from './Escolher'
import { Mapa, type Ponto } from './Mapa'
import { bairros, type Categoria, categorias, cores, type Oferta, ofertas } from './ofertas'
import { NOMES, type Perfil, type Quem, supabase, usePerfil, useUsos } from './usos'

type Aba = 'mapa' | 'lista' | 'placar'
type Status = 'todos' | 'livres' | 'usados'

const semAcento = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString()
const hoje = () => local(new Date()).slice(0, 10)
const agora = () => local(new Date()).slice(11, 16)

function distancia([lat, lng]: [number, number], o: Oferta) {
  return Math.min(...o.unidades.map(u => Math.hypot((u.lat - lat) * 111, (u.lng - lng) * 102)))
}

export function App() {
  const [perfil, escolher] = usePerfil()
  return perfil ? <Guia perfil={perfil} trocar={() => escolher(null)} /> : <Escolher escolher={escolher} />
}

function Guia({ perfil, trocar }: { perfil: Perfil; trocar: () => void }) {
  const { usos, erro, salvar, desfazer } = useUsos()
  const [aba, setAba] = useState<Aba>('mapa')
  const [aberta, setAberta] = useState<Oferta | null>(null)
  const [filtrando, setFiltrando] = useState(false)
  const [busca, setBusca] = useState('')
  const [data, setData] = useState('')
  const [hora, setHora] = useState('')
  const [cats, setCats] = useState<Categoria[]>([])
  const [bairro, setBairro] = useState('')
  const [status, setStatus] = useState<Status>('todos')
  const [semReserva, setSemReserva] = useState(false)
  const [posicao, setPosicao] = useState<[number, number] | null>(null)
  const [avisoLocal, setAvisoLocal] = useState('')

  const usoDe = useMemo(() => new Map(usos.map(u => [u.oferta_id, u])), [usos])

  const visiveis = useMemo(() => {
    const termo = semAcento(busca)
    const lista = ofertas.filter(
      o =>
        (!termo || semAcento(`${o.nome} ${o.oferta} ${o.unidades.map(u => u.bairro).join(' ')}`).includes(termo)) &&
        (!cats.length || cats.includes(o.categoria)) &&
        (!bairro || o.unidades.some(u => u.bairro === bairro)) &&
        (status === 'todos' || usoDe.has(o.id) === (status === 'usados')) &&
        (!semReserva || !o.reserva) &&
        (!data || avaliar(o, data, hora).estado !== 'nao'),
    )
    return posicao ? lista.toSorted((a, b) => distancia(posicao, a) - distancia(posicao, b)) : lista
  }, [busca, cats, bairro, status, semReserva, data, hora, usoDe, posicao])

  const pontos = useMemo<Ponto[]>(
    () =>
      visiveis.flatMap(oferta =>
        oferta.unidades.flatMap((u, unidade) => {
          const estado = data ? avaliar(oferta, data, hora, unidade).estado : 'sim'
          return estado === 'nao' || (bairro && u.bairro !== bairro)
            ? []
            : [{ oferta, unidade, usado: usoDe.has(oferta.id), apagado: estado === 'confirmar' }]
        }),
      ),
    [visiveis, data, hora, bairro, usoDe],
  )

  const ehAgora = data === hoje() && hora === agora()
  const quando = !data ? 'Qualquer dia' : `${data === hoje() ? 'Hoje' : dataBr(data).slice(0, 5)}${hora && `, ${hora}`}`
  const extras = +!!bairro + +(status !== 'todos') + +semReserva

  const localizar = () =>
    posicao
      ? setPosicao(null)
      : navigator.geolocation.getCurrentPosition(
          p => { setAvisoLocal(''); setPosicao([p.coords.latitude, p.coords.longitude]) },
          () => setAvisoLocal('Libere a localização no navegador para ver o que está perto.'),
        )
  const limpar = () => { setBusca(''); setData(''); setHora(''); setCats([]); setBairro(''); setStatus('todos'); setSemReserva(false) }

  return (
    <div className="app">
      <header>
        <div className="linha">
          <input type="search" className="busca" placeholder="Buscar lugar, bairro ou prato" aria-label="Buscar" value={busca} onChange={e => setBusca(e.target.value)} />
          <button aria-expanded={filtrando} onClick={() => setFiltrando(!filtrando)}>Filtros{extras > 0 && ` (${extras})`}</button>
        </div>
        <div className="chips">
          <button aria-pressed={!!data} onClick={() => setFiltrando(true)}>{quando}</button>
          <button aria-pressed={ehAgora} onClick={() => { ehAgora ? (setData(''), setHora('')) : (setData(hoje()), setHora(agora())) }}>Agora</button>
          <button aria-pressed={!!posicao} onClick={localizar}>Perto de mim</button>
          {categorias.map(c => (
            <button key={c} aria-pressed={cats.includes(c)} onClick={() => setCats(cats.includes(c) ? cats.filter(x => x !== c) : [...cats, c])}>
              <i style={{ background: cores[c] }} />{c}
            </button>
          ))}
        </div>
        {filtrando && (
          <div className="filtros">
            <label className="campo">Dia<input type="date" value={data} min="2026-12-21" max="2027-12-20" onChange={e => { setData(e.target.value); if (!e.target.value) setHora('') }} /></label>
            <label className="campo">Horário<input type="time" value={hora} disabled={!data} onChange={e => setHora(e.target.value)} /></label>
            <label className="campo">Bairro<select value={bairro} onChange={e => setBairro(e.target.value)}><option value="">Todos</option>{bairros.map(b => <option key={b}>{b}</option>)}</select></label>
            <label className="campo">Vouchers<select value={status} onChange={e => setStatus(e.target.value as Status)}><option value="todos">Todos</option><option value="livres">Disponíveis</option><option value="usados">Usados</option></select></label>
            <label className="marca"><input type="checkbox" checked={semReserva} onChange={e => setSemReserva(e.target.checked)} />Sem exigir reserva</label>
            <div className="linha"><button onClick={limpar}>Limpar</button><button className="principal" onClick={() => setFiltrando(false)}>Ver {visiveis.length}</button></div>
          </div>
        )}
        {(erro || avisoLocal) && <p role="status" className="selo confirmar">{erro || avisoLocal}</p>}
      </header>

      <main>
        {aba === 'mapa' && <Mapa pontos={pontos} posicao={posicao} aoAbrir={setAberta} />}
        {aba === 'lista' && (
          <div className="rolagem">
            <p className="contagem">{visiveis.length} de {ofertas.length} ofertas</p>
            {!visiveis.length && <p className="vazio">Nada com esses filtros. <button onClick={limpar}>Limpar filtros</button></p>}
            <ul className="vouchers">
              {visiveis.map(o => (
                <Voucher key={o.id} o={o} usadoPor={usoDe.get(o.id)?.usado_por} abrir={() => setAberta(o)}
                  avaliacao={data ? avaliar(o, data, hora) : null} km={posicao && o.unidades.length ? distancia(posicao, o) : null} />
              ))}
            </ul>
          </div>
        )}
        {aba === 'placar' && (
          <div className="rolagem placar">
            <h1>{ofertas.length - usos.length} vouchers para usar</h1>
            <p>{usos.length} de {ofertas.length} usados. O guia vale até 20/12/2027.</p>
            <dl>{(['erico', 'patrick', 'juntos'] as Quem[]).map(q => <div key={q}><dt>{NOMES[q]}</dt><dd>{usos.filter(u => u.usado_por === q).length}</dd></div>)}</dl>
            <h2>Por categoria</h2>
            {categorias.map(c => {
              const todas = ofertas.filter(o => o.categoria === c)
              const feitas = todas.filter(o => usoDe.has(o.id)).length
              return <label key={c} className="barra">{c}<span>{feitas} de {todas.length}</span><progress value={feitas} max={todas.length} style={{ accentColor: cores[c] }} /></label>
            })}
            {usos.length > 0 && <h2>Histórico</h2>}
            <ul className="historico">
              {usos.toSorted((a, b) => b.usado_em.localeCompare(a.usado_em)).map(u => {
                const o = ofertas.find(x => x.id === u.oferta_id)!
                return <li key={u.oferta_id}><button onClick={() => setAberta(o)}><strong>{o.nome}</strong><span>{NOMES[u.usado_por]}, {dataBr(u.usado_em)}</span></button></li>
              })}
            </ul>
            {!supabase && <p className="selo confirmar">Modo local: as marcações ficam só neste aparelho.</p>}
            <p className="perfil">Você entrou como {NOMES[perfil]}. <button onClick={trocar}>Trocar</button></p>
          </div>
        )}
      </main>

      <nav>
        {(['mapa', 'lista', 'placar'] as Aba[]).map(a => <button key={a} aria-current={aba === a ? 'page' : undefined} onClick={() => setAba(a)}>{a}</button>)}
      </nav>

      {aberta && (
        <Detalhe key={aberta.id} oferta={aberta} uso={usoDe.get(aberta.id)} perfil={perfil} hoje={hoje()} salvar={salvar} desfazer={desfazer}
          avaliacao={data ? avaliar(aberta, data, hora) : null} fechar={() => setAberta(null)} />
      )}
    </div>
  )
}

type VoucherProps = { o: Oferta; usadoPor?: Quem; avaliacao: Avaliacao | null; km: number | null; abrir: () => void }

function Voucher({ o, usadoPor, avaliacao, km, abrir }: VoucherProps) {
  const locais = [...new Set(o.unidades.map(u => u.bairro))]
  return (
    <li>
      <button className={`voucher ${usadoPor ? 'usado' : ''}`} style={{ '--cor': cores[o.categoria] } as React.CSSProperties} onClick={abrir}>
        <span className="corpo">
          <strong>{o.nome}</strong>
          <span>{o.oferta}</span>
          <small>
            {locais.length ? locais.slice(0, 2).join(', ') + (locais.length > 2 ? ` e mais ${locais.length - 2}` : '') : 'Endereço não informado'}
            {km !== null && ` · ${km.toFixed(1).replace('.', ',')} km`}
            {o.reserva && ' · com reserva'}
          </small>
          {avaliacao?.estado === 'confirmar' && !usadoPor && <small className="alerta">{avaliacao.motivo}</small>}
        </span>
        <span className="ponta">{usadoPor ? NOMES[usadoPor] : '2 por 1'}</span>
      </button>
    </li>
  )
}
