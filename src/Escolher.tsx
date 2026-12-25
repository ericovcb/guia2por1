import { NOMES, type Perfil } from './usos'

export function Escolher({ escolher }: { escolher: (p: Perfil) => void }) {
  return (
    <main className="entrar">
      <h1>Dois por um</h1>
      <p>Quem está usando?</p>
      <button className="principal" onClick={() => escolher('erico')}>{NOMES.erico}</button>
      <button className="principal" onClick={() => escolher('patrick')}>{NOMES.patrick}</button>
      <button onClick={() => escolher('visitante')}>{NOMES.visitante} (só ver)</button>
    </main>
  )
}
