/* ==========================================================
   Mundo Pet — Agenda
   Agendamento de pet shop organizado por período do dia.

   Estrutura:
   1. Lógica pura (sem DOM) — testável com Node via `vm`
      ou `require` (ver namespace `MundoPet` no fim do arquivo).
   2. Persistência em localStorage (chave versionada).
   3. Interface (DOM) — só roda no navegador.
   ========================================================== */

"use strict";

/* ==========================================================
   1. Lógica pura
   ========================================================== */

const SERVICOS = ["Banho", "Tosa", "Banho e tosa", "Hidratação", "Corte de unhas"];

/* Janelas de atendimento (em minutos desde a meia-noite).
   O último horário de cada janela é o horário de início do
   atendimento: manhã até 12:00, tarde até 18:00, noite até 21:00. */
const JANELAS = [
  { periodo: "manha", rotulo: "Manhã", inicio: 9 * 60, fim: 12 * 60 },
  { periodo: "tarde", rotulo: "Tarde", inicio: 13 * 60, fim: 18 * 60 },
  { periodo: "noite", rotulo: "Noite", inicio: 19 * 60, fim: 21 * 60 },
];

const CHAVE_STORAGE = "mundo-pet:agendamentos:v1";

/**
 * Converte "10", "10:00", "10:30" ou 10 em minutos desde a meia-noite.
 * Retorna null para valores inválidos.
 */
function horaParaMinutos(hora) {
  if (hora === null || hora === undefined || hora === "") return null;

  if (typeof hora === "number") {
    if (!Number.isInteger(hora) || hora < 0 || hora > 23) return null;
    return hora * 60;
  }

  const texto = String(hora).trim();
  const partes = texto.match(/^(\d{1,2})(?::(\d{2}))?$/);
  if (!partes) return null;

  const h = Number(partes[1]);
  const m = partes[2] === undefined ? 0 : Number(partes[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

/** Normaliza "9:00" para "09:00". Retorna null se inválido. */
function normalizarHora(hora) {
  const minutos = horaParaMinutos(hora);
  if (minutos === null) return null;
  const h = String(Math.floor(minutos / 60)).padStart(2, "0");
  const m = String(minutos % 60).padStart(2, "0");
  return `${h}:${m}`;
}

/**
 * Retorna o período de um horário: "manha" (9h–12h),
 * "tarde" (13h–18h), "noite" (19h–21h) ou null (fora do atendimento).
 */
function periodoDaHora(hora) {
  const minutos = horaParaMinutos(hora);
  if (minutos === null) return null;
  for (const janela of JANELAS) {
    if (minutos >= janela.inicio && minutos <= janela.fim) return janela.periodo;
  }
  return null;
}

/** Lista de horários de início válidos, de hora em hora dentro das janelas. */
function horariosValidos() {
  const horarios = [];
  for (const janela of JANELAS) {
    for (let m = janela.inicio; m <= janela.fim; m += 60) {
      horarios.push(normalizarHora(m / 60));
    }
  }
  return horarios;
}

/** Verifica se já existe agendamento na mesma data + hora. */
function existeConflito(agendamentos, data, hora, idIgnorar) {
  const horaNormalizada = normalizarHora(hora);
  if (!data || horaNormalizada === null || !Array.isArray(agendamentos)) return false;
  return agendamentos.some(
    (agendamento) =>
      agendamento &&
      agendamento.data === data &&
      normalizarHora(agendamento.hora) === horaNormalizada &&
      agendamento.id !== idIgnorar
  );
}

/** Telefone brasileiro básico: DDD + 8 ou 9 dígitos (10 ou 11 no total). */
function telefoneValido(telefone) {
  if (!telefone) return false;
  const digitos = String(telefone).replace(/\D/g, "");
  return digitos.length === 10 || digitos.length === 11;
}

/** Data no formato AAAA-MM-DD que existe de verdade no calendário. */
function dataValida(data) {
  if (typeof data !== "string") return false;
  const partes = data.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!partes) return false;
  const ano = Number(partes[1]);
  const mes = Number(partes[2]);
  const dia = Number(partes[3]);
  const dataUtc = new Date(Date.UTC(ano, mes - 1, dia));
  return (
    dataUtc.getUTCFullYear() === ano &&
    dataUtc.getUTCMonth() === mes - 1 &&
    dataUtc.getUTCDate() === dia
  );
}

/**
 * Valida os dados de um agendamento.
 * Retorna { valido: boolean, erros: { campo: "mensagem" } }.
 * Cada mensagem já traz o ícone ⚠ (cor nunca é o único sinal).
 */
function validarAgendamento(dados, agendamentos) {
  const entrada = dados || {};
  const lista = Array.isArray(agendamentos) ? agendamentos : [];
  const erros = {};

  const tutor = String(entrada.tutor || "").trim();
  if (tutor.length < 2) erros.tutor = "⚠ Informe o nome do tutor.";

  const pet = String(entrada.pet || "").trim();
  if (pet.length < 1) erros.pet = "⚠ Informe o nome do pet.";

  const telefone = String(entrada.telefone || "").trim();
  if (!telefone) {
    erros.telefone = "⚠ Informe o telefone do tutor.";
  } else if (!telefoneValido(telefone)) {
    erros.telefone = "⚠ Telefone inválido. Use DDD + número, ex.: (48) 99999-0000.";
  }

  const servico = String(entrada.servico || "").trim();
  if (!servico) {
    erros.servico = "⚠ Selecione um serviço.";
  } else if (!SERVICOS.includes(servico)) {
    erros.servico = "⚠ Serviço inválido. Escolha uma opção da lista.";
  }

  const data = String(entrada.data || "").trim();
  if (!data) {
    erros.data = "⚠ Informe a data do agendamento.";
  } else if (!dataValida(data)) {
    erros.data = "⚠ Data inválida. Confira o dia escolhido.";
  }

  const hora = String(entrada.hora || "").trim();
  if (!hora) {
    erros.hora = "⚠ Selecione um horário.";
  } else if (periodoDaHora(hora) === null) {
    erros.hora = "⚠ Horário fora do atendimento (9h–12h, 13h–18h ou 19h–21h).";
  } else if (!erros.data && existeConflito(lista, data, hora, entrada.id)) {
    erros.hora = "⚠ Já existe um agendamento neste dia e horário. Escolha outro horário.";
  }

  return { valido: Object.keys(erros).length === 0, erros };
}

/** Ordena por data e depois por hora (crescente). Não altera a lista original. */
function ordenarAgendamentos(agendamentos) {
  if (!Array.isArray(agendamentos)) return [];
  return [...agendamentos].sort((a, b) => {
    if (a.data !== b.data) return a.data < b.data ? -1 : 1;
    const horaA = normalizarHora(a.hora) || "";
    const horaB = normalizarHora(b.hora) || "";
    if (horaA !== horaB) return horaA < horaB ? -1 : 1;
    return 0;
  });
}

/**
 * Agrupa os agendamentos em { manha: [], tarde: [], noite: [] },
 * cada lista em ordem cronológica. Horários inválidos são ignorados.
 */
function agruparPorPeriodo(agendamentos) {
  const grupos = { manha: [], tarde: [], noite: [] };
  for (const agendamento of ordenarAgendamentos(agendamentos)) {
    const periodo = periodoDaHora(agendamento.hora);
    if (periodo) grupos[periodo].push(agendamento);
  }
  return grupos;
}

/** Filtra apenas os agendamentos de uma data (AAAA-MM-DD). */
function filtrarPorData(agendamentos, data) {
  if (!Array.isArray(agendamentos)) return [];
  return ordenarAgendamentos(agendamentos.filter((a) => a && a.data === data));
}

/** "2026-12-14" → "Segunda-feira, 14 de dezembro de 2026". */
function formatarDataExtenso(data) {
  if (!dataValida(data)) return "";
  const [ano, mes, dia] = data.split("-").map(Number);
  const texto = new Intl.DateTimeFormat("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(ano, mes - 1, dia)));
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/** Data de hoje no fuso local, em AAAA-MM-DD. */
function hojeISO(agora) {
  const d = agora instanceof Date ? agora : new Date();
  const ano = d.getFullYear();
  const mes = String(d.getMonth() + 1).padStart(2, "0");
  const dia = String(d.getDate()).padStart(2, "0");
  return `${ano}-${mes}-${dia}`;
}

/** Soma (ou subtrai) dias de uma data AAAA-MM-DD. */
function somarDias(data, dias) {
  if (!dataValida(data)) return data;
  const [ano, mes, dia] = data.split("-").map(Number);
  const resultado = new Date(Date.UTC(ano, mes - 1, dia + dias));
  const a = resultado.getUTCFullYear();
  const m = String(resultado.getUTCMonth() + 1).padStart(2, "0");
  const d = String(resultado.getUTCDate()).padStart(2, "0");
  return `${a}-${m}-${d}`;
}

/** Agendamentos de exemplo exibidos apenas na primeira visita. */
function criarDadosIniciais(hoje) {
  const data = dataValida(hoje) ? hoje : hojeISO();
  return [
    { id: "exemplo-1", tutor: "Maria Silva", pet: "Thor", telefone: "(48) 99912-3456", servico: "Banho", data, hora: "09:00" },
    { id: "exemplo-2", tutor: "João Pereira", pet: "Mel", telefone: "(48) 98823-4567", servico: "Tosa", data, hora: "11:00" },
    { id: "exemplo-3", tutor: "Ana Costa", pet: "Luna", telefone: "(48) 97734-5678", servico: "Banho e tosa", data, hora: "14:00" },
    { id: "exemplo-4", tutor: "Carlos Souza", pet: "Bob", telefone: "(48) 96645-6789", servico: "Hidratação", data, hora: "16:00" },
    { id: "exemplo-5", tutor: "Fernanda Lima", pet: "Nina", telefone: "(48) 95556-7890", servico: "Corte de unhas", data, hora: "20:00" },
  ];
}

function gerarId() {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `agendamento-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/* ==========================================================
   2. Persistência (localStorage)
   ========================================================== */

function carregarAgendamentos() {
  try {
    const bruto = localStorage.getItem(CHAVE_STORAGE);
    if (bruto === null) {
      // Primeira visita: semeia os exemplos e já persiste.
      const iniciais = criarDadosIniciais(hojeISO());
      salvarAgendamentos(iniciais);
      return iniciais;
    }
    const dados = JSON.parse(bruto);
    if (!Array.isArray(dados)) return [];
    return dados.filter(
      (a) =>
        a &&
        typeof a.id === "string" &&
        dataValida(a.data) &&
        periodoDaHora(a.hora) !== null &&
        typeof a.pet === "string" &&
        typeof a.tutor === "string"
    );
  } catch (erro) {
    // localStorage indisponível ou corrompido: segue só em memória.
    return criarDadosIniciais(hojeISO());
  }
}

function salvarAgendamentos(agendamentos) {
  try {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(agendamentos));
  } catch (erro) {
    // Sem armazenamento (ex.: modo privado restrito): a agenda
    // continua funcionando durante a sessão, sem persistir.
  }
}

/* ==========================================================
   3. Interface (DOM) — executada apenas no navegador
   ========================================================== */

const ICONE_LIXEIRA =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
  '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" /></svg>';

function iniciarInterface() {
  const elementos = {
    inputData: document.getElementById("input-data"),
    btnAnterior: document.getElementById("btn-dia-anterior"),
    btnSeguinte: document.getElementById("btn-dia-seguinte"),
    btnHoje: document.getElementById("btn-hoje"),
    dataExtenso: document.getElementById("data-extenso"),
    resumoDia: document.getElementById("resumo-dia"),
    btnNovo: document.getElementById("btn-novo"),
    modalFundo: document.getElementById("modal-fundo"),
    modal: document.getElementById("modal"),
    btnFechar: document.getElementById("btn-fechar-modal"),
    btnCancelar: document.getElementById("btn-cancelar"),
    form: document.getElementById("form-agendamento"),
    erroGeral: document.getElementById("erro-geral"),
    avisos: document.getElementById("avisos"),
    toast: document.getElementById("toast"),
    toastTexto: document.getElementById("toast-texto"),
    toastDesfazer: document.getElementById("toast-desfazer"),
    listas: {
      manha: document.getElementById("lista-manha"),
      tarde: document.getElementById("lista-tarde"),
      noite: document.getElementById("lista-noite"),
    },
    vazios: {
      manha: document.getElementById("vazio-manha"),
      tarde: document.getElementById("vazio-tarde"),
      noite: document.getElementById("vazio-noite"),
    },
    contadores: {
      manha: document.getElementById("contador-manha"),
      tarde: document.getElementById("contador-tarde"),
      noite: document.getElementById("contador-noite"),
    },
    campos: {
      tutor: document.getElementById("campo-tutor"),
      pet: document.getElementById("campo-pet"),
      telefone: document.getElementById("campo-telefone"),
      servico: document.getElementById("campo-servico"),
      data: document.getElementById("campo-data"),
      hora: document.getElementById("campo-hora"),
    },
    erros: {
      tutor: document.getElementById("erro-tutor"),
      pet: document.getElementById("erro-pet"),
      telefone: document.getElementById("erro-telefone"),
      servico: document.getElementById("erro-servico"),
      data: document.getElementById("erro-data"),
      hora: document.getElementById("erro-hora"),
    },
  };

  let agendamentos = carregarAgendamentos();
  let dataExibida = hojeISO();
  let ultimoFoco = null;
  let timerToast = null;
  let agendamentoApagado = null;

  /* ---------- Avisos ---------- */

  function anunciar(mensagem) {
    // Limpa antes para leitores de tela anunciarem mensagens repetidas.
    elementos.avisos.textContent = "";
    window.setTimeout(() => {
      elementos.avisos.textContent = mensagem;
    }, 30);
  }

  function mostrarToast(mensagem, comDesfazer) {
    elementos.toastTexto.textContent = mensagem;
    elementos.toastDesfazer.hidden = !comDesfazer;
    elementos.toast.hidden = false;
    window.clearTimeout(timerToast);
    timerToast = window.setTimeout(() => {
      elementos.toast.hidden = true;
      agendamentoApagado = null;
    }, 6000);
    anunciar(mensagem);
  }

  /* ---------- Renderização ---------- */

  function criarCard(agendamento) {
    const item = document.createElement("li");
    item.className = "card";

    const hora = document.createElement("span");
    hora.className = "card-hora";
    hora.textContent = normalizarHora(agendamento.hora);

    const conteudo = document.createElement("div");
    conteudo.className = "card-conteudo";

    const pet = document.createElement("p");
    pet.className = "card-pet";
    pet.textContent = agendamento.pet;

    const tutor = document.createElement("p");
    tutor.className = "card-tutor";
    tutor.textContent = agendamento.telefone
      ? `${agendamento.tutor} · ${agendamento.telefone}`
      : agendamento.tutor;

    const servico = document.createElement("span");
    servico.className = "card-servico";
    servico.textContent = agendamento.servico;

    conteudo.append(pet, tutor, servico);

    const btnApagar = document.createElement("button");
    btnApagar.type = "button";
    btnApagar.className = "btn-apagar";
    btnApagar.innerHTML = ICONE_LIXEIRA;
    btnApagar.setAttribute(
      "aria-label",
      `Apagar agendamento de ${agendamento.pet} às ${normalizarHora(agendamento.hora)}`
    );
    btnApagar.addEventListener("click", () => apagarAgendamento(agendamento.id));

    item.append(hora, conteudo, btnApagar);
    return item;
  }

  function renderizar() {
    elementos.inputData.value = dataExibida;
    elementos.dataExtenso.textContent = formatarDataExtenso(dataExibida);

    const doDia = filtrarPorData(agendamentos, dataExibida);
    const grupos = agruparPorPeriodo(doDia);

    elementos.resumoDia.textContent =
      doDia.length === 0
        ? "Nenhum agendamento neste dia."
        : doDia.length === 1
          ? "1 agendamento neste dia."
          : `${doDia.length} agendamentos neste dia.`;

    for (const periodo of ["manha", "tarde", "noite"]) {
      const lista = elementos.listas[periodo];
      lista.replaceChildren(...grupos[periodo].map(criarCard));
      elementos.vazios[periodo].hidden = grupos[periodo].length > 0;
      elementos.contadores[periodo].textContent = String(grupos[periodo].length);
    }
  }

  function irParaData(data) {
    if (!dataValida(data)) return;
    dataExibida = data;
    renderizar();
  }

  /* ---------- Apagar (com desfazer) ---------- */

  function focarBotaoApagar(periodo, pet, hora) {
    const rotulo = `Apagar agendamento de ${pet} às ${normalizarHora(hora)}`;
    const botoes = [...elementos.listas[periodo].querySelectorAll(".btn-apagar")];
    const alvo = botoes.find((b) => b.getAttribute("aria-label") === rotulo) || botoes[0];
    if (alvo) {
      alvo.focus();
      return true;
    }
    return false;
  }

  function apagarAgendamento(id) {
    const indice = agendamentos.findIndex((a) => a.id === id);
    if (indice === -1) return;
    agendamentoApagado = agendamentos[indice];
    const periodo = periodoDaHora(agendamentoApagado.hora);
    // Posição do card na lista do período, para devolver o foco ao vizinho.
    const botoesAntes = [...elementos.listas[periodo].querySelectorAll(".btn-apagar")];
    const posicao = botoesAntes.findIndex(
      (b) =>
        b.getAttribute("aria-label") ===
        `Apagar agendamento de ${agendamentoApagado.pet} às ${normalizarHora(agendamentoApagado.hora)}`
    );
    agendamentos = agendamentos.filter((a) => a.id !== id);
    salvarAgendamentos(agendamentos);
    renderizar();
    mostrarToast(
      `Agendamento de ${agendamentoApagado.pet} às ${normalizarHora(agendamentoApagado.hora)} apagado.`,
      true
    );
    // O botão clicado saiu do DOM: move o foco para o próximo card
    // do período (ou o anterior, ou o título da seção).
    const botoesDepois = [...elementos.listas[periodo].querySelectorAll(".btn-apagar")];
    const vizinho = botoesDepois[posicao] || botoesDepois[botoesDepois.length - 1];
    if (vizinho) {
      vizinho.focus();
    } else {
      const titulo = document.getElementById(`titulo-${periodo}`);
      titulo.setAttribute("tabindex", "-1");
      titulo.focus();
    }
  }

  elementos.toastDesfazer.addEventListener("click", () => {
    if (!agendamentoApagado) return;
    agendamentos = ordenarAgendamentos([...agendamentos, agendamentoApagado]);
    salvarAgendamentos(agendamentos);
    const restaurado = agendamentoApagado;
    agendamentoApagado = null;
    elementos.toast.hidden = true;
    window.clearTimeout(timerToast);
    irParaData(restaurado.data);
    anunciar(`Agendamento de ${restaurado.pet} restaurado.`);
    // Devolve o foco ao card restaurado.
    if (!focarBotaoApagar(periodoDaHora(restaurado.hora), restaurado.pet, restaurado.hora)) {
      elementos.btnNovo.focus();
    }
  });

  /* ---------- Navegação de data ---------- */

  elementos.inputData.addEventListener("change", () => {
    if (dataValida(elementos.inputData.value)) {
      irParaData(elementos.inputData.value);
    } else {
      // Campo limpo/inválido: volta para a data que está na tela.
      elementos.inputData.value = dataExibida;
    }
  });
  elementos.btnAnterior.addEventListener("click", () => irParaData(somarDias(dataExibida, -1)));
  elementos.btnSeguinte.addEventListener("click", () => irParaData(somarDias(dataExibida, 1)));
  elementos.btnHoje.addEventListener("click", () => irParaData(hojeISO()));

  /* ---------- Modal ---------- */

  function preencherHorarios() {
    const select = elementos.campos.hora;
    select.replaceChildren();

    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "Selecione um horário";
    select.appendChild(placeholder);

    for (const janela of JANELAS) {
      const grupo = document.createElement("optgroup");
      grupo.label = `${janela.rotulo} (${janela.inicio / 60}h–${janela.fim / 60}h)`;
      for (let m = janela.inicio; m <= janela.fim; m += 60) {
        const valor = normalizarHora(m / 60);
        const opcao = document.createElement("option");
        opcao.value = valor;
        opcao.textContent = valor;
        grupo.appendChild(opcao);
      }
      select.appendChild(grupo);
    }
    atualizarHorariosOcupados();
  }

  function atualizarHorariosOcupados() {
    const data = elementos.campos.data.value;
    for (const opcao of elementos.campos.hora.querySelectorAll("option[value]")) {
      if (!opcao.value) continue;
      const ocupado = dataValida(data) && existeConflito(agendamentos, data, opcao.value);
      opcao.disabled = ocupado;
      opcao.textContent = ocupado ? `${opcao.value} (ocupado)` : opcao.value;
    }
    // Se o horário selecionado ficou ocupado, volta ao placeholder.
    const selecionada = elementos.campos.hora.selectedOptions[0];
    if (selecionada && selecionada.disabled) elementos.campos.hora.value = "";
  }

  function limparErros() {
    for (const campo of Object.keys(elementos.erros)) {
      elementos.erros[campo].hidden = true;
      elementos.erros[campo].textContent = "";
      elementos.campos[campo].removeAttribute("aria-invalid");
    }
    elementos.erroGeral.hidden = true;
    elementos.erroGeral.textContent = "";
  }

  function mostrarErros(erros) {
    limparErros();
    let primeiroCampo = null;
    for (const [campo, mensagem] of Object.entries(erros)) {
      elementos.erros[campo].textContent = mensagem;
      elementos.erros[campo].hidden = false;
      elementos.campos[campo].setAttribute("aria-invalid", "true");
      if (!primeiroCampo) primeiroCampo = elementos.campos[campo];
    }
    elementos.erroGeral.textContent =
      "⚠ Não foi possível agendar. Verifique os campos destacados abaixo.";
    elementos.erroGeral.hidden = false;
    if (primeiroCampo) primeiroCampo.focus();
  }

  function abrirModal() {
    ultimoFoco = document.activeElement;
    elementos.form.reset();
    limparErros();
    elementos.campos.data.value = dataExibida;
    preencherHorarios();
    elementos.modalFundo.hidden = false;
    document.body.classList.add("modal-aberto");
    elementos.campos.tutor.focus();
  }

  function fecharModal() {
    elementos.modalFundo.hidden = true;
    document.body.classList.remove("modal-aberto");
    // Devolve o foco a quem abriu o modal (o botão "Novo agendamento").
    // Se o foco estava no body (ex.: clique sem foco em alguns navegadores),
    // volta para o botão que abre o modal.
    const destino =
      ultimoFoco && ultimoFoco !== document.body && document.contains(ultimoFoco)
        ? ultimoFoco
        : elementos.btnNovo;
    destino.focus();
  }

  function elementosFocaveis() {
    return [...elementos.modal.querySelectorAll("button, input, select, [tabindex]")].filter(
      (el) => !el.disabled && !el.hidden && el.closest("[hidden]") === null
    );
  }

  elementos.btnNovo.addEventListener("click", abrirModal);
  elementos.btnFechar.addEventListener("click", fecharModal);
  elementos.btnCancelar.addEventListener("click", fecharModal);

  // Clique no fundo (fora do card do modal) fecha.
  elementos.modalFundo.addEventListener("click", (evento) => {
    if (evento.target === elementos.modalFundo) fecharModal();
  });

  // Esc fecha; Tab fica preso dentro do modal (focus trap).
  elementos.modalFundo.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") {
      evento.preventDefault();
      fecharModal();
      return;
    }
    if (evento.key !== "Tab") return;
    const focaveis = elementosFocaveis();
    if (focaveis.length === 0) return;
    const primeiro = focaveis[0];
    const ultimo = focaveis[focaveis.length - 1];
    if (!focaveis.includes(document.activeElement)) {
      // Foco escapou do modal: traz de volta para o primeiro campo.
      evento.preventDefault();
      primeiro.focus();
    } else if (evento.shiftKey && document.activeElement === primeiro) {
      evento.preventDefault();
      ultimo.focus();
    } else if (!evento.shiftKey && document.activeElement === ultimo) {
      evento.preventDefault();
      primeiro.focus();
    }
  });

  // Esc também fecha se o foco estiver fora do modal por algum motivo.
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && !elementos.modalFundo.hidden) fecharModal();
  });

  /* ---------- Formulário ---------- */

  // Máscara leve de telefone enquanto digita: (00) 00000-0000
  elementos.campos.telefone.addEventListener("input", (evento) => {
    const digitos = evento.target.value.replace(/\D/g, "").slice(0, 11);
    let formatado = digitos;
    if (digitos.length > 2) formatado = `(${digitos.slice(0, 2)}) ${digitos.slice(2)}`;
    if (digitos.length > 7) {
      const corte = digitos.length === 11 ? 7 : 6;
      formatado = `(${digitos.slice(0, 2)}) ${digitos.slice(2, corte)}-${digitos.slice(corte)}`;
    }
    evento.target.value = formatado;
  });

  elementos.campos.data.addEventListener("change", atualizarHorariosOcupados);

  // Limpa o erro do campo assim que a pessoa corrige o valor.
  for (const [campo, elemento] of Object.entries(elementos.campos)) {
    elemento.addEventListener("input", () => {
      elementos.erros[campo].hidden = true;
      elemento.removeAttribute("aria-invalid");
    });
    elemento.addEventListener("change", () => {
      elementos.erros[campo].hidden = true;
      elemento.removeAttribute("aria-invalid");
    });
  }

  elementos.form.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const dados = {
      tutor: elementos.campos.tutor.value.trim(),
      pet: elementos.campos.pet.value.trim(),
      telefone: elementos.campos.telefone.value.trim(),
      servico: elementos.campos.servico.value,
      data: elementos.campos.data.value,
      hora: elementos.campos.hora.value,
    };

    const resultado = validarAgendamento(dados, agendamentos);
    if (!resultado.valido) {
      mostrarErros(resultado.erros);
      return;
    }

    const novo = { id: gerarId(), ...dados, hora: normalizarHora(dados.hora) };
    agendamentos = ordenarAgendamentos([...agendamentos, novo]);
    salvarAgendamentos(agendamentos);
    fecharModal();

    if (novo.data !== dataExibida) {
      // Criou em outro dia: navega para ele para mostrar o resultado.
      irParaData(novo.data);
      mostrarToast(
        `Agendamento de ${novo.pet} criado para ${formatarDataExtenso(novo.data)} às ${novo.hora}. Mostrando esse dia.`,
        false
      );
    } else {
      renderizar();
      mostrarToast(`Agendamento de ${novo.pet} criado às ${novo.hora}.`, false);
    }
  });

  renderizar();
}

/* ==========================================================
   Exportação para testes (Node via vm/require) e início no navegador
   ========================================================== */

const MundoPet = {
  SERVICOS,
  JANELAS,
  CHAVE_STORAGE,
  horaParaMinutos,
  normalizarHora,
  periodoDaHora,
  horariosValidos,
  existeConflito,
  telefoneValido,
  dataValida,
  validarAgendamento,
  ordenarAgendamentos,
  agruparPorPeriodo,
  filtrarPorData,
  formatarDataExtenso,
  hojeISO,
  somarDias,
  criarDadosIniciais,
  gerarId,
};

if (typeof globalThis !== "undefined") globalThis.MundoPet = MundoPet;
if (typeof module !== "undefined" && module.exports) module.exports = MundoPet;

if (typeof document !== "undefined" && document.getElementById("agenda")) {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciarInterface);
  } else {
    iniciarInterface();
  }
}
