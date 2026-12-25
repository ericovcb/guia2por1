import { expect, test } from 'vitest'
import { avaliar } from './disponibilidade'
import { ofertas } from './ofertas'

const estado = (id: number, data: string, hora = '', unidade?: number) =>
  avaliar(ofertas.find(o => o.id === id)!, data, hora, unidade).estado

test.each([
  ['Selvagem: segunda no almoço', 318, '2027-01-04', '13:00', undefined, 'sim'],
  ['Selvagem: sábado no almoço não vale', 318, '2027-01-09', '13:00', undefined, 'nao'],
  ['Selvagem: domingo não vale', 318, '2027-01-10', '', undefined, 'nao'],
  ['Selvagem: feriado não vale', 318, '2027-01-25', '20:00', undefined, 'nao'],
  ['Hospedaria Itaim: sábado à tarde', 335, '2027-01-09', '16:00', 0, 'confirmar'],
  ['Hospedaria Mooca: sábado à tarde não', 335, '2027-01-09', '16:00', 1, 'nao'],
  ['Saiko Amauri: terça às 13h não', 343, '2027-01-05', '13:00', 0, 'nao'],
  ['Saiko Moema: terça às 13h', 343, '2027-01-05', '13:00', 1, 'sim'],
  ['Balcão Vista: fim é exclusivo', 317, '2027-01-10', '21:00', undefined, 'nao'],
  ['Starlane: véspera de Tiradentes', 354, '2027-04-20', '20:00', undefined, 'nao'],
  ['Fuentes: aceita feriado', 286, '2027-04-21', '13:00', undefined, 'sim'],
  ['Shuk: feriado sem exceção pede confirmação', 344, '2027-04-21', '13:00', undefined, 'confirmar'],
  ['Massae San: Dia dos Namorados', 275, '2027-06-12', '20:00', undefined, 'nao'],
  ['Jamile: antes de 15/01', 336, '2027-01-14', '13:00', undefined, 'nao'],
  ['Jamile: em 15/01', 336, '2027-01-15', '13:00', undefined, 'sim'],
  ['Food Street: sem horário no site', 193, '2027-01-05', '20:00', undefined, 'confirmar'],
  ['Oriba: dias não informados', 280, '2027-01-05', '', undefined, 'confirmar'],
  ['depois da validade', 193, '2027-12-21', '', undefined, 'nao'],
] as const)('%s', (_, id, data, hora, unidade, esperado) => {
  expect(estado(id, data, hora, unidade)).toBe(esperado)
})
