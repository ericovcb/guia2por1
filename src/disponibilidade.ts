import type { Janela, Oferta } from './ofertas'

export type Estado = 'sim' | 'confirmar' | 'nao'
export type Avaliacao = { estado: Estado; motivo: string }

const FERIADOS: Record<string, string> = {
  '2026-12-25': 'Natal', '2027-01-01': 'Ano Novo', '2027-01-25': 'aniversário de São Paulo',
  '2027-02-08': 'Carnaval', '2027-02-09': 'Carnaval', '2027-03-26': 'Sexta-feira Santa', '2027-04-21': 'Tiradentes',
  '2027-05-01': 'Dia do Trabalho', '2027-05-27': 'Corpus Christi', '2027-07-09': 'Revolução de 1932',
  '2027-09-07': 'Independência', '2027-10-12': 'Nossa Senhora Aparecida', '2027-11-02': 'Finados',
  '2027-11-15': 'Proclamação da República', '2027-11-20': 'Consciência Negra',
}
const COMEMORATIVAS: Record<string, string> = {
  '2026-12-24': 'véspera de Natal', '2026-12-25': 'Natal', '2026-12-31': 'Réveillon', '2027-01-01': 'Ano Novo',
  '2027-03-28': 'Páscoa', '2027-05-09': 'Dia das Mães', '2027-06-12': 'Dia dos Namorados', '2027-08-08': 'Dia dos Pais',
}

const DIAS = ['', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom']
const br = (iso: string) => iso.split('-').reverse().join('/')
const diaSeguinte = (iso: string) => new Date(Date.parse(iso) + 864e5).toISOString().slice(0, 10)
const diaSemana = (iso: string) => new Date(iso).getUTCDay() || 7
const nao = (motivo: string): Avaliacao => ({ estado: 'nao', motivo })
const confirmar = (motivo: string): Avaliacao => ({ estado: 'confirmar', motivo })

/** `hora` vazia avalia o dia inteiro; `unidade` ausente considera todas as unidades. */
export function avaliar(o: Oferta, data: string, hora: string, unidade?: number): Avaliacao {
  if (data < o.valido_de) return nao(`Vale a partir de ${br(o.valido_de)}`)
  if (data > o.valido_ate) return nao(`Valeu até ${br(o.valido_ate)}`)
  if (o.datas_bloqueadas.includes(data)) return nao(`Não vale em ${br(data)}`)

  const feriado = FERIADOS[data]
  const comemorativa = COMEMORATIVAS[data]
  if (feriado && o.exceto_feriados) return nao(`Não vale em feriado (${feriado})`)
  if (comemorativa && o.exceto_datas_comemorativas) return nao(`Não vale em data comemorativa (${comemorativa})`)
  if (o.exceto_vesperas && FERIADOS[diaSeguinte(data)]) return nao('Não vale em véspera de feriado')

  const doDia = o.janelas.filter(
    j => j.dias.includes(diaSemana(data)) && (unidade === undefined || j.unidade === null || j.unidade === unidade),
  )
  if (!doDia.length) return nao('Não vale neste dia da semana')

  const naHora = hora
    ? doDia.filter(j => !j.inicio || (j.inicio <= hora && hora < (j.fim ?? '24:00')))
    : doDia
  if (!naHora.length) return nao('Fora do horário da oferta')

  if (!o.dias_informados) return confirmar('Confirme dias e horários com o lugar')
  if ((feriado || comemorativa) && !o.aceita_feriados) return confirmar(`${feriado ?? comemorativa}: confirme com o lugar`)
  if (naHora.every(j => !j.inicio)) return confirmar('Confirme se está aberto')
  return { estado: 'sim', motivo: 'Vale neste momento' }
}

export function descreverJanela(j: Janela, o: Oferta): string {
  const { dias } = j
  const seguidos = dias.length > 2 && dias.at(-1)! - dias[0] === dias.length - 1
  const quando = !o.dias_informados
    ? 'Dias a confirmar'
    : dias.length === 7
      ? 'Todos os dias'
      : seguidos
        ? `${DIAS[dias[0]]} a ${DIAS[dias.at(-1)!]}`
        : dias.map(d => DIAS[d]).join(', ')
  const horario = j.horario_oficial
    ? j.fim ? `${j.inicio} às ${j.fim}` : `a partir das ${j.inicio}`
    : j.periodo === 'funcionamento' ? 'enquanto estiver aberto' : j.periodo
  return `${quando}, ${horario}`
}
