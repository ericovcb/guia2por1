# Mapa do Guia dois por um 2027

App pessoal para duas pessoas que dividem um guia: mapa e lista das ofertas, filtro por data e horário, e registro de quem usou cada voucher.

## O guia

- 115 ofertas: Comer (80), Beber & Balada (16), Cultura & Lazer (19).
- Vouchers válidos de 21/12/2026 a 20/12/2027. Spa Amaôa começa em 02/01/2027 e Jamile em 15/01/2027.
- Preço no site: R$ 345. Desconto de 5% para 2 livros, 10% para 3 e 12% para 5.
- Cada voucher vale uma vez, para duas pessoas: as duas consomem, uma paga. O item grátis é o de igual ou menor valor.
- Mostrar o guia **antes** de pedir. O voucher só pode ser destacado no local; destacado antes, perde a validade.
- Em grupo, cada dupla precisa do próprio guia.
- Não acumula com outras promoções. Em feriados e datas comemorativas, confirmar com o lugar.

## Decisão de modelagem: um voucher, um status

"Usei sozinho", "Patrick usou" e "usamos juntos" não são três checks independentes. O voucher é único: se um usa, acabou para o outro. É um campo só:

`disponível → usado por: erico | patrick | juntos`

A chave é a oferta: se os dois marcarem o mesmo voucher ao mesmo tempo, o banco aceita só o primeiro.

## Dados

`data/ofertas.json` é estático e vai junto com o app. Só o uso fica no banco.

| Campo | Conteúdo |
|---|---|
| `janelas[]` | `dias` (1=seg … 7=dom), `inicio`, `fim`, `periodo`, `unidade`, `variante`, `horario_oficial` |
| `dias_informados` | `false` quando o site não diz os dias |
| `reserva`, `reserva_obs` | exige reserva ou agendamento |
| `exceto_feriados`, `exceto_datas_comemorativas`, `exceto_vesperas`, `aceita_feriados`, `datas_bloqueadas` | exceções |
| `valido_de`, `valido_ate` | vigência da oferta |
| `unidades[]` | endereço, bairro, CEP, cidade, telefone, `lat`, `lng`, `geo_fonte` |
| `regras` | texto oficial; mostrar sempre no detalhe |

Cuidados com o horário:

- `horario_oficial: true`: a regra traz a hora exata.
- `horario_oficial: false` com `periodo` almoço, jantar ou café da manhã: o site só diz o período. As horas são **aproximação nossa** (almoço 12h–15h, jantar 19h–23h, café 7h–11h).
- `periodo: "funcionamento"`: vale enquanto o lugar estiver aberto, e o site não informa esse horário. No filtro, mostrar como "confirmar horário", sem esconder.
- `unidade: null` vale para todas as unidades; um número é o índice em `unidades`.

Pendências nos dados do site:

- **Andrea di Lucca:** o site não traz endereço, então não aparece no mapa. Confirmar pelo Instagram do lugar.
- **Food Street e Fazenda Churrascada:** posição aproximada, só a rua (`geo_fonte: "aproximada"`).
- **Filó, Goat e os três do Grand Hyatt:** o link do Maps no site aponta para outro lugar. As coordenadas foram corrigidas e `maps_url` ficou `null`; abrir o Maps pelo endereço.
- **Pirajá:** duas das nove unidades ficam em Barueri e duas em Campinas.

## Stack

- **App:** Vite + React + TypeScript, Leaflet com OpenStreetMap. As ofertas vão dentro do app.
- **Banco:** Supabase gratuito. Guarda só quem usou o quê, com sincronização entre os dois celulares.
- **Hospedagem:** GitHub Pages, gratuito para repositório público.
- **Celular:** abre no navegador e pode ser adicionado à tela inicial.

O plano gratuito do Supabase pausa projetos com pouca atividade em 7 dias. `.github/workflows/manter-ativo.yml` faz uma chamada a cada 6 horas para reduzir esse risco. Se mesmo assim pausar, os dados ficam guardados e dá para retomar no painel.

## Rodar

```bash
npm install
```

```bash
npm run dev
```

`npm run dev` roda em modo local: funciona inteiro, mas as marcações ficam só naquele aparelho.

## Publicar

O banco já existe (projeto `doisporum` no Supabase, São Paulo). O endereço e a chave *publishable* estão em `.env.production`.

Cada push na `main` testa e publica o app em https://ericovcb.github.io/guia2por1/ (`.github/workflows/publicar.yml`).

## Acesso

Não há login. Ao abrir, a pessoa escolhe Erico, Patrick ou Visitante, e o aparelho lembra. O visitante só olha, mas isso é uma regra da tela, não do banco: **quem tiver o link pode escolher outro nome e alterar as marcações**.

## Atualizar os dados

```bash
python scripts/extrair.py
```

As regras são transcritas à mão em `scripts/janelas.py`. Se o site mudar o texto de uma oferta, a janela precisa ser revisada lá.
