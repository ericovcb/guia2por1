import { useEffect, useRef, useState } from 'react'
import { type Avaliacao, descreverJanela } from './disponibilidade'
import { cores, type Oferta } from './ofertas'
import { NOMES, type Perfil, type Quem, type Uso } from './usos'

type Props = {
  oferta: Oferta
  uso: Uso | undefined
  perfil: Perfil
  avaliacao: Avaliacao | null
  hoje: string
  salvar: (u: Uso, novo: boolean) => Promise<void>
  desfazer: (id: number) => Promise<void>
  fechar: () => void
}

export const dataBr = (iso: string) => iso.split('-').reverse().join('/')

export function Detalhe({ oferta: o, uso, perfil, avaliacao, hoje, salvar, desfazer, fechar }: Props) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [quem, setQuem] = useState<Quem | null>(uso?.usado_por ?? null)
  const [data, setData] = useState(uso?.usado_em ?? hoje)
  const [nota, setNota] = useState(uso?.nota ?? '')
  const [editando, setEditando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  const podeMarcar = perfil !== 'visitante'

  useEffect(() => dialogo.current!.showModal(), [])

  async function confirmar() {
    setOcupado(true)
    await salvar({ oferta_id: o.id, usado_por: quem!, usado_em: data, nota: nota.trim() }, !uso)
    setOcupado(false)
    setEditando(false)
  }

  return (
    <dialog ref={dialogo} className="folha" onClose={fechar} onClick={e => e.target === dialogo.current && dialogo.current.close()} aria-labelledby="titulo">
      <div className="folha-corpo" style={{ '--cor': cores[o.categoria] } as React.CSSProperties}>
        <button className="fechar" onClick={() => dialogo.current!.close()} aria-label="Fechar">×</button>
        <p className="categoria">{o.categoria}</p>
        <h2 id="titulo">{o.nome}</h2>
        <p className="oferta">{o.oferta}</p>
        {avaliacao && !uso && <p className={`selo ${avaliacao.estado}`}>{avaliacao.motivo}</p>}

        <h3>Quando vale</h3>
        <ul className="janelas">
          {o.janelas.map((j, i) => (
            <li key={i}>
              {descreverJanela(j, o)}
              {(j.variante || j.unidade !== null) && (
                <small>{[j.variante, j.unidade !== null && `unidade ${o.unidades[j.unidade].bairro}`].filter(Boolean).join(' · ')}</small>
              )}
            </li>
          ))}
          {o.reserva && <li>Com reserva ou agendamento{o.reserva_obs && <small>{o.reserva_obs}</small>}</li>}
        </ul>
        <p className="regra">{o.regras}</p>

        <h3>{o.unidades.length > 1 ? 'Unidades' : 'Onde'}</h3>
        {!o.unidades.length && <p>O guia não informa o endereço. Consulte o site do lugar.</p>}
        <ul className="unidades">
          {o.unidades.map(u => (
            <li key={u.endereco}>
              <span>{u.endereco}</span>
              <span className="acoes">
                <a href={u.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${o.nome}, ${u.endereco}`)}`} target="_blank" rel="noreferrer">Abrir no Maps</a>
                {u.telefone && <a href={`tel:+55${u.telefone.replace(/\D/g, '')}`}>{u.telefone}</a>}
              </span>
            </li>
          ))}
        </ul>
        {o.descricao && <details><summary>Sobre o lugar</summary><p>{o.descricao}</p></details>}
        <p className="acoes"><a href={o.site} target="_blank" rel="noreferrer">Site do lugar</a><a href={o.url} target="_blank" rel="noreferrer">Página no guia</a></p>
      </div>

      {(podeMarcar || uso) && <div className="canhoto">
        {uso && !editando ? (
          <>
            <p><strong>Voucher usado: {NOMES[uso.usado_por]}</strong> em {dataBr(uso.usado_em)}{uso.nota && <><br />{uso.nota}</>}</p>
            {podeMarcar && <div className="linha">
              <button onClick={() => { setQuem(uso.usado_por); setData(uso.usado_em); setNota(uso.nota); setEditando(true) }}>Editar</button>
              <button disabled={ocupado} onClick={async () => { setOcupado(true); await desfazer(o.id); setQuem(null); setOcupado(false) }}>Desfazer uso</button>
            </div>}
          </>
        ) : (
          <>
            <fieldset>
              <legend>Quem usou o voucher?</legend>
              <div className="opcoes">
                {(['erico', 'patrick', 'juntos'] as Quem[]).map(q => (
                  <label key={q}><input type="radio" name="quem" checked={quem === q} onChange={() => setQuem(q)} />{NOMES[q]}</label>
                ))}
              </div>
            </fieldset>
            {quem && (
              <>
                <div className="linha">
                  <label className="campo">Data<input type="date" value={data} min="2026-12-21" max="2027-12-20" onChange={e => setData(e.target.value)} /></label>
                  <label className="campo">Nota<input value={nota} placeholder="Opcional" maxLength={300} onChange={e => setNota(e.target.value)} /></label>
                </div>
                <button className="principal" disabled={ocupado || !data} onClick={confirmar}>{uso ? 'Salvar' : 'Marcar como usado'}</button>
              </>
            )}
          </>
        )}
      </div>}
    </dialog>
  )
}
