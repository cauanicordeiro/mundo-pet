▶ Ver funcionando: https://cauanicordeiro.github.io/mundo-pet/

# Mundo Pet — Agenda 🐾

> Agenda de agendamentos de pet shop, organizada por período do dia.
> Projeto de estudos (Rocketseat) com a identidade visual **caucode_** 💛

caucode_ — códigos, energético e vida real ☕

![Status](https://img.shields.io/badge/status-conclu%C3%ADdo-A8C686?style=flat-square&labelColor=2A3521)
![HTML](https://img.shields.io/badge/HTML5-sem%C3%A2ntico-FFC93C?style=flat-square&labelColor=2A3521)
![CSS](https://img.shields.io/badge/CSS-responsivo-A8C686?style=flat-square&labelColor=2A3521)
![JavaScript](https://img.shields.io/badge/JavaScript-vanilla-FFC93C?style=flat-square&labelColor=2A3521)

---

## Sobre o projeto

O **Mundo Pet** é uma agenda para pet shops: você escolhe o dia, vê os agendamentos separados em **manhã (9h–12h)**, **tarde (13h–18h)** e **noite (19h–21h)**, cria novos agendamentos por um modal acessível e apaga os que não forem mais necessários. Tudo fica salvo no navegador (localStorage), sem precisar de servidor.

Na primeira visita, a agenda já vem com 5 agendamentos de exemplo no dia de hoje, para você ver como ela funciona. Depois disso, ela mostra só os seus dados — apagar tudo não traz os exemplos de volta.

## Funcionalidades

- 📅 **Navegação por data** — seletor de data, botões de dia anterior/próximo e atalho "Hoje", com a data por extenso em português (ex.: *Segunda-feira, 14 de dezembro de 2026*)
- 🌅 **Agenda por período** — manhã, tarde e noite em seções próprias, cada uma com ícone, faixa de horário, contador e mensagem amigável quando está vazia
- 🐶 **Cards de agendamento** — horário, nome do pet, tutor com telefone e serviço
- ➕ **Novo agendamento** — formulário em modal com tutor, pet, telefone (com máscara), serviço, data e horário
- ⏰ **Horários inteligentes** — só horários dentro das janelas de atendimento, agrupados por período; horários já ocupados aparecem desabilitados
- 🚫 **Sem conflito** — o sistema impede dois agendamentos no mesmo dia e horário, com erro visível no formulário
- 🗑️ **Apagar com desfazer** — remoção imediata da lista, com aviso e botão "Desfazer" por alguns segundos
- 💾 **Persistência** — dados salvos em `localStorage` (chave versionada `mundo-pet:agendamentos:v1`)
- 📱 **Responsivo** — no celular as seções empilham; no desktop, viram 3 colunas

## Acessibilidade

- Modal com `role="dialog"` e `aria-modal`, foco preso dentro dele (focus trap), `Esc` e clique no fundo fecham, e o foco volta para o botão "Novo agendamento" ao fechar
- Foco visível com contorno de 2px em amarelo em todos os elementos interativos
- Alvos de toque de no mínimo 44px e texto base de 16px
- Erros sempre com ícone ⚠ + texto (cor nunca é o único sinal), ligados aos campos com `aria-describedby` e `aria-invalid`
- Avisos de criação/remoção anunciados para leitores de tela via `aria-live`
- Animações respeitam `prefers-reduced-motion`

## Tecnologias

- HTML5 semântico
- CSS3 (variáveis, grid, flexbox) — sem frameworks
- JavaScript vanilla — sem bibliotecas
- Fonte [Nunito](https://fonts.google.com/specimen/Nunito) via Google Fonts, com fallback do sistema
- Ícones em SVG inline (sol, tarde, lua, lixeira, calendário)

## Identidade visual — caucode_ 💛

| Uso | Cor |
|---|---|
| Fundo (musgo) | `#1E2619` |
| Superfície / cards | `#2A3521` |
| Borda | `#3D4D2E` |
| Amarelo assinatura | `#FFC93C` |
| Texto (creme) | `#F6F1E3` |
| Verde suave | `#A8C686` |

Grade de espaçamento de 8px, escala tipográfica 32/24/20/16/14, botões em pílula, cards com raio de 14px, fundo com grade sutil e brilho radial em verde, e o logo textual `caucode_` com o `_` em amarelo.

## Como executar

Não precisa instalar nada. É só abrir o `index.html` no navegador:

```bash
# opção 1: abrir direto
open index.html        # macOS
xdg-open index.html    # Linux

# opção 2: servir com um servidor estático simples
npx serve .
# ou
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000` (na opção 2).

> 💡 Para ver os agendamentos de exemplo de novo, apague a chave `mundo-pet:agendamentos:v1` do localStorage nas ferramentas do navegador e recarregue a página.

## Estrutura do projeto

```
mundo-pet/
├── index.html   # estrutura da página e do modal
├── style.css    # identidade caucode_, layout e responsividade
├── script.js    # lógica da agenda + interface
└── README.md    # este arquivo
```

O `script.js` é dividido em três partes: **lógica pura** (períodos, validações, conflitos, ordenação — sem tocar no DOM), **persistência** em localStorage e **interface**. A lógica pura é exportada no namespace `MundoPet`, o que permite testá-la com Node:

```js
const fs = require("fs");
const vm = require("vm");
const sandbox = {};
vm.runInNewContext(fs.readFileSync("script.js", "utf8"), sandbox);
sandbox.MundoPet.periodoDaHora("10:00"); // "manha"
```

## Regras da agenda

- **Janelas de atendimento:** manhã 9h–12h, tarde 13h–18h, noite 19h–21h (horários de início, de hora em hora)
- **Serviços:** Banho, Tosa, Banho e tosa, Hidratação e Corte de unhas
- **Telefone:** formato brasileiro básico (DDD + 8 ou 9 dígitos)
- **Conflito:** um único agendamento por dia + horário

## Limitações conhecidas

- Os dados ficam apenas no navegador atual (localStorage) — não há sincronização entre dispositivos nem backup
- Horários são de hora em hora; não há agendamentos de 30 em 30 minutos
- Não há edição de agendamento existente (apague e crie de novo)
- A agenda não bloqueia datas passadas — útil para consultar o histórico, mas permite criar agendamento retroativo

---

Feito por **Cauani Cordeiro** — [@caucode_](https://www.instagram.com/caucode_) 💛
