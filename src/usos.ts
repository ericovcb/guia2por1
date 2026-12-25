import { createClient } from '@supabase/supabase-js'
import { useCallback, useEffect, useState } from 'react'

export type Perfil = 'erico' | 'patrick' | 'visitante'
export type Quem = 'erico' | 'patrick' | 'juntos'
export type Uso = { oferta_id: number; usado_por: Quem; usado_em: string; nota: string }

export const NOMES: Record<Perfil | Quem, string> = { erico: 'Erico', patrick: 'Patrick', juntos: 'Juntos', visitante: 'Visitante' }

const { VITE_SUPABASE_URL: url, VITE_SUPABASE_KEY: chave } = import.meta.env
/** Sem Supabase configurado, o app roda em modo local: os dados ficam só neste aparelho. */
export const supabase = url ? createClient(url, chave, { auth: { persistSession: false } }) : null

const PERFIL = 'doisporum:perfil'
const CACHE = 'doisporum:usos'

export function usePerfil() {
  const [perfil, setPerfil] = useState(() => localStorage.getItem(PERFIL) as Perfil | null)
  const escolher = (p: Perfil | null) => {
    p ? localStorage.setItem(PERFIL, p) : localStorage.removeItem(PERFIL)
    setPerfil(p)
  }
  return [perfil, escolher] as const
}

export function useUsos() {
  const [usos, setUsos] = useState<Uso[]>(() => JSON.parse(localStorage.getItem(CACHE) ?? '[]'))
  const [erro, setErro] = useState('')

  useEffect(() => localStorage.setItem(CACHE, JSON.stringify(usos)), [usos])

  const recarregar = useCallback(async () => {
    const { data, error } = await supabase!.from('usos').select('oferta_id, usado_por, usado_em, nota')
    if (error) return setErro('Sem conexão. Mostrando os últimos dados salvos.')
    setErro('')
    setUsos(data)
  }, [])

  useEffect(() => {
    if (!supabase) return
    recarregar()
    const canal = supabase
      .channel('usos')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'usos' }, recarregar)
      .subscribe()
    // o celular derruba o websocket com o app em segundo plano
    const aoVoltar = () => document.visibilityState === 'visible' && recarregar()
    document.addEventListener('visibilitychange', aoVoltar)
    return () => {
      supabase!.removeChannel(canal)
      document.removeEventListener('visibilitychange', aoVoltar)
    }
  }, [recarregar])

  async function salvar(uso: Uso, novo: boolean) {
    if (!supabase) return setUsos(us => [...us.filter(u => u.oferta_id !== uso.oferta_id), uso])
    // insert, não upsert: se o outro marcou antes, a chave primária recusa em vez de sobrescrever
    const { error } = novo
      ? await supabase.from('usos').insert(uso)
      : await supabase.from('usos').update(uso).eq('oferta_id', uso.oferta_id)
    await recarregar()
    if (error) setErro(error.code === '23505' ? 'Este voucher já tinha sido marcado.' : 'Não foi possível salvar. Tente de novo.')
  }

  async function desfazer(ofertaId: number) {
    if (!supabase) return setUsos(us => us.filter(u => u.oferta_id !== ofertaId))
    const { error } = await supabase.from('usos').delete().eq('oferta_id', ofertaId)
    await recarregar()
    if (error) setErro('Não foi possível desfazer. Tente de novo.')
  }

  return { usos, erro, salvar, desfazer }
}
