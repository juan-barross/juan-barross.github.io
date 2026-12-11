const CIDADES = [
  ["Saquarema", 372, 6, 95, 1147],
  ["Macaé", 438, 15, 110, 47],
  ["São José do Vale do Rio Preto", 414, 2, 19, 31],
  ["Rio de Janeiro", 153, 43, 153, 48],
  ["Niterói", 96, 6, 88, 17],
  ["Cordeiro", 90, 0, 52, 15],
  ["Nova Iguaçu", 50, 3, 68, 10],
  ["Quissamã", 115, 1, 9, 5],
  ["Belford Roxo", 3, 4, 46, 20],
  ["Armação dos Búzios", 18, 1, 12, 9],
  ["Angra dos Reis", 16, 2, 1, 4],
  ["Casimiro de Abreu", 15, 0, 7, 0],
  ["Sumidouro", 0, 0, 1, 0],
];

const CORES = {
  casou: "#e8e4da",
  provavel: "#e8e4da",
  semPar: "#ff5b2e",
  fora: "#2c2b28",
};

const TEXTOS = {
  pt: {
    extratos: "extratos lidos",
    casou: "com par no PNCP",
    provavel: "com par provável",
    semPar: "sem par",
    fora: "sem valor ou fora do escopo",
    rotulo:
      "3.877 extratos, um quadrado para cada. 1.780 encontraram par no PNCP, 83 têm par provável, 661 não têm par e 1.353 não dão para comparar.",
  },
  en: {
    extratos: "notices read",
    casou: "matched in PNCP",
    provavel: "likely match",
    semPar: "no match",
    fora: "no value or out of scope",
    rotulo:
      "3,877 notices, one square each. 1,780 matched in PNCP, 83 are likely matches, 661 have no match and 1,353 cannot be compared.",
  },
};

const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let idioma = "pt";

function escolherIdioma(novo) {
  idioma = novo;
  document.documentElement.dataset.lang = novo;
  document.documentElement.lang = novo === "pt" ? "pt-BR" : "en";
  document.querySelectorAll("[data-escolher]").forEach((botao) => {
    botao.setAttribute("aria-pressed", String(botao.dataset.escolher === novo));
  });
  document.getElementById("extratos").setAttribute("aria-label", TEXTOS[novo].rotulo);
  localStorage.setItem("idioma", novo);
}

function idiomaInicial() {
  const salvo = localStorage.getItem("idioma");
  if (salvo === "pt" || salvo === "en") return salvo;
  return navigator.language.toLowerCase().startsWith("pt") ? "pt" : "en";
}

function numero(valor) {
  return valor.toLocaleString(idioma === "pt" ? "pt-BR" : "en-US");
}

const ORDEM = ["casou", "provavel", "semPar", "fora"];
const ALTURA_ROTULO = 34;

function prepararMapa() {
  const tela = document.getElementById("extratos");
  const ficha = document.getElementById("ficha");
  const pincel = tela.getContext("2d");
  const estado = { lado: 8, espaco: 2, quadrados: [], faixas: [], largura: 0, progresso: movimentoReduzido ? 2 : 0, cidadeEmFoco: null };

  function linhasNecessarias(colunas) {
    const separadores = CIDADES.length - 1;
    for (let linhas = 8; linhas < 400; linhas += 1) {
      const usadas = CIDADES.reduce((soma, [, ...tipos]) => soma + Math.ceil(tipos.reduce((a, b) => a + b, 0) / linhas), 0);
      if (usadas + separadores <= colunas) return linhas;
    }
    return 400;
  }

  function medir() {
    const largura = tela.clientWidth;
    estado.largura = largura;
    estado.lado = largura < 600 ? 4 : largura < 1000 ? 6 : 8;
    estado.espaco = largura < 600 ? 1 : 2;
    const passo = estado.lado + estado.espaco;
    const colunas = Math.floor((largura + estado.espaco) / passo);
    const linhas = linhasNecessarias(colunas);
    estado.quadrados = [];
    estado.faixas = [];
    let coluna = 0;
    CIDADES.forEach(([nome, ...quantidades], cidade) => {
      const total = quantidades.reduce((a, b) => a + b, 0);
      const largo = Math.ceil(total / linhas);
      const tipos = ORDEM.flatMap((tipo, i) => Array(quantidades[i]).fill(tipo));
      tipos.forEach((tipo, k) => {
        const linhaDeBaixo = Math.floor(k / largo);
        estado.quadrados.push({
          tipo,
          cidade,
          x: (coluna + (k % largo)) * passo,
          y: (linhas - 1 - linhaDeBaixo) * passo,
        });
      });
      estado.faixas.push({ nome, cidade, x0: coluna * passo, x1: (coluna + largo) * passo - estado.espaco });
      coluna += largo + 1;
    });
    const altura = linhas * passo - estado.espaco + ALTURA_ROTULO;
    estado.base = linhas * passo - estado.espaco;
    const densidade = window.devicePixelRatio || 1;
    tela.style.height = `${altura}px`;
    tela.width = Math.round(largura * densidade);
    tela.height = Math.round(altura * densidade);
    pincel.setTransform(densidade, 0, 0, densidade, 0, 0);
    desenhar();
  }

  function corDe(quadrado) {
    const fase = estado.progresso;
    const chegada = quadrado.x / estado.largura;
    if (fase < 1 && chegada > fase) return null;
    if (quadrado.tipo === "semPar") return fase >= 1 + chegada ? CORES.semPar : CORES.fora;
    return CORES[quadrado.tipo];
  }

  function desenhar() {
    pincel.clearRect(0, 0, tela.width, tela.height);
    estado.quadrados.forEach((quadrado) => {
      const cor = corDe(quadrado);
      if (!cor) return;
      const foraDeFoco = estado.cidadeEmFoco !== null && quadrado.cidade !== estado.cidadeEmFoco;
      pincel.globalAlpha = foraDeFoco ? 0.18 : 1;
      if (quadrado.tipo === "provavel") {
        pincel.strokeStyle = cor;
        pincel.lineWidth = 1;
        pincel.strokeRect(quadrado.x + 0.5, quadrado.y + 0.5, estado.lado - 1, estado.lado - 1);
      } else {
        pincel.fillStyle = cor;
        pincel.fillRect(quadrado.x, quadrado.y, estado.lado, estado.lado);
      }
    });
    pincel.globalAlpha = 1;
    desenharRotulos();
  }

  function desenharRotulos() {
    const tamanho = estado.largura < 600 ? 10 : 12;
    pincel.font = `${tamanho}px "Bricolage Grotesque", Arial, sans-serif`;
    pincel.textBaseline = "top";
    estado.faixas.forEach((faixa) => {
      const emFoco = estado.cidadeEmFoco === faixa.cidade;
      const espaco = faixa.x1 - faixa.x0;
      if (!emFoco && pincel.measureText(faixa.nome).width > espaco) return;
      pincel.fillStyle = emFoco ? "#f5f3ee" : "#8f8a80";
      pincel.fillRect(faixa.x0, estado.base + 8, Math.max(espaco, 1), 1);
      const x = Math.min(faixa.x0, estado.largura - pincel.measureText(faixa.nome).width);
      pincel.fillText(faixa.nome, x, estado.base + 15);
    });
  }

  function animar() {
    if (movimentoReduzido) return;
    const inicio = performance.now();
    const duracao = 2600;
    function quadro(agora) {
      const t = Math.min(1, (agora - inicio) / duracao);
      estado.progresso = (1 - Math.pow(1 - t, 3)) * 2;
      desenhar();
      if (t < 1) requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
  }

  function cidadeNoPonto(evento) {
    const caixa = tela.getBoundingClientRect();
    const x = evento.clientX - caixa.left;
    const y = evento.clientY - caixa.top;
    const faixa = estado.faixas.find((f) => x >= f.x0 - estado.espaco && x <= f.x1 + estado.espaco);
    return faixa ? { cidade: faixa.cidade, x, y } : null;
  }

  function mostrarFicha(alvo) {
    if (!alvo || estado.progresso < 2) {
      ficha.hidden = true;
      if (estado.cidadeEmFoco !== null) {
        estado.cidadeEmFoco = null;
        desenhar();
      }
      return;
    }
    const [nome, casou, provavel, semPar, fora] = CIDADES[alvo.cidade];
    const textos = TEXTOS[idioma];
    const titulo = document.createElement("strong");
    titulo.textContent = nome;
    const linhas = [
      `${numero(casou + provavel + semPar + fora)} ${textos.extratos}`,
      `${numero(casou)} ${textos.casou}`,
      `${numero(provavel)} ${textos.provavel}`,
      `${numero(semPar)} ${textos.semPar}`,
      `${numero(fora)} ${textos.fora}`,
    ].map((texto) => {
      const item = document.createElement("span");
      item.textContent = texto;
      item.style.display = "block";
      return item;
    });
    ficha.replaceChildren(titulo, ...linhas);
    const metade = 115;
    ficha.style.left = `${Math.min(Math.max(alvo.x, metade), tela.clientWidth - metade)}px`;
    ficha.style.top = `${Math.max(alvo.y, 150)}px`;
    ficha.hidden = false;
    if (estado.cidadeEmFoco !== alvo.cidade) {
      estado.cidadeEmFoco = alvo.cidade;
      desenhar();
    }
  }

  tela.addEventListener("pointermove", (evento) => mostrarFicha(cidadeNoPonto(evento)));
  tela.addEventListener("pointerdown", (evento) => mostrarFicha(cidadeNoPonto(evento)));
  tela.addEventListener("pointerleave", (evento) => {
    if (evento.pointerType === "mouse") mostrarFicha(null);
  });
  document.addEventListener("pointerdown", (evento) => {
    if (evento.target !== tela) mostrarFicha(null);
  });

  new ResizeObserver(medir).observe(tela);
  document.fonts.ready.then(desenhar);

  const observador = new IntersectionObserver(
    (entradas) => {
      if (entradas.some((entrada) => entrada.isIntersecting)) {
        observador.disconnect();
        animar();
      }
    },
    { threshold: 0.35 },
  );
  observador.observe(tela);
}

function prepararRespostas() {
  const botoes = document.querySelectorAll(".resposta");
  const textos = document.querySelectorAll("[data-regra-texto]");
  botoes.forEach((botao) => {
    botao.addEventListener("click", () => {
      const ativa = botao.getAttribute("aria-pressed") === "true";
      const escolhida = ativa ? "nenhuma" : botao.dataset.regra;
      botoes.forEach((outro) => outro.setAttribute("aria-pressed", String(!ativa && outro === botao)));
      textos.forEach((texto) => {
        texto.hidden = texto.dataset.regraTexto !== escolhida;
      });
    });
  });
}

function prepararPlacar() {
  document.querySelectorAll(".celulas").forEach((linha) => {
    const acertos = Number(linha.dataset.acertos);
    const total = Number(linha.dataset.total);
    for (let i = 0; i < total; i += 1) {
      const celula = document.createElement("i");
      if (i < acertos) celula.className = "certa";
      linha.append(celula);
    }
  });
}

function prepararNavegacao() {
  const links = new Map(
    [...document.querySelectorAll(".trilho nav a")].map((link) => [link.getAttribute("href").slice(1), link]),
  );
  const observador = new IntersectionObserver(
    (entradas) => {
      entradas.forEach((entrada) => {
        const link = links.get(entrada.target.id);
        if (!link || !entrada.isIntersecting) return;
        links.forEach((outro) => outro.removeAttribute("aria-current"));
        link.setAttribute("aria-current", "true");
      });
    },
    { rootMargin: "-45% 0px -50% 0px" },
  );
  links.forEach((_, id) => observador.observe(document.getElementById(id)));
}

escolherIdioma(idiomaInicial());
document.querySelectorAll("[data-escolher]").forEach((botao) => {
  botao.addEventListener("click", () => escolherIdioma(botao.dataset.escolher));
});
prepararMapa();
prepararRespostas();
prepararPlacar();
prepararNavegacao();
