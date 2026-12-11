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
  document.querySelectorAll(".passo-numero").forEach((elemento) => {
    elemento.textContent = numero(Number(elemento.dataset.valor));
  });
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

const TIPOS = ["casou", "provavel", "semPar", "fora"];
const BRANCO = [232, 228, 218];
const BRASA = [255, 91, 46];
const ESCURO = [48, 46, 43];
const MEDIO = [96, 92, 85];
const PALETA = [
  { casou: [...BRANCO, 0.9], provavel: [...BRANCO, 0.9], semPar: [...BRANCO, 0.9], fora: [...BRANCO, 0.9] },
  { casou: [...BRANCO, 1], provavel: [...BRANCO, 1], semPar: [...BRANCO, 1], fora: [...ESCURO, 1] },
  { casou: [...BRANCO, 1], provavel: [...BRANCO, 1], semPar: [...MEDIO, 1], fora: [...ESCURO, 1] },
  { casou: [...BRANCO, 0.32], provavel: [...BRANCO, 0.32], semPar: [...BRASA, 1], fora: [...ESCURO, 0.7] },
  { casou: [...BRANCO, 1], provavel: [...BRANCO, 1], semPar: [...BRASA, 1], fora: [...ESCURO, 1] },
];
const ULTIMO = PALETA.length - 1;

function suave(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function limitar(valor, minimo, maximo) {
  return Math.min(maximo, Math.max(minimo, valor));
}

function prepararHistoria() {
  const figura = document.getElementById("historia");
  const tela = document.getElementById("extratos");
  const caixa = tela.parentElement;
  const ficha = document.getElementById("ficha");
  const pincel = tela.getContext("2d");
  const passos = [...figura.querySelectorAll(".passo")];
  const marcas = [...figura.querySelectorAll(".marcas li")];
  const cidades = CIDADES.map(([nome, ...quantidades], indice) => ({ nome, indice, quantidades, total: quantidades.reduce((a, b) => a + b, 0) }));
  const porSemPar = [...cidades].sort((a, b) => b.quantidades[2] - a.quantidades[2]);

  let semente = 7;
  const sortear = () => {
    semente = (semente * 16807) % 2147483647;
    return semente / 2147483647;
  };
  const quadrados = [];
  cidades.forEach((cidade) => {
    TIPOS.forEach((tipo, i) => {
      for (let k = 0; k < cidade.quantidades[i]; k += 1) quadrados.push({ tipo, cidade: cidade.indice, sorte: sortear() });
    });
  });

  const medida = { largura: 0, altura: 0, passo: 10, lado: 8, linhas: 1, base: 0, faixas: [] };
  let alvo = 0;
  let atual = 0;
  let ativo = -1;
  let animando = false;
  let emFoco = null;

  function colunasDaCidade(linhas) {
    return cidades.reduce((soma, cidade) => soma + Math.ceil(cidade.total / linhas), 0) + cidades.length - 1;
  }

  function medir() {
    const largura = caixa.clientWidth;
    const altura = caixa.clientHeight;
    if (!largura || !altura) return;
    const rotulo = largura < 600 ? 34 : 42;
    const util = altura - rotulo;
    let passo = largura < 600 ? 6 : 13;
    let linhas = 1;
    while (passo > 3) {
      const colunas = Math.floor(largura / passo);
      linhas = Math.floor(util / passo);
      let minimas = linhas;
      while (minimas > 8 && colunasDaCidade(minimas - 1) <= colunas) minimas -= 1;
      if (colunasDaCidade(linhas) <= colunas) {
        linhas = Math.max(minimas, Math.min(linhas, Math.ceil(minimas * 1.15)));
        break;
      }
      passo -= 1;
    }
    medida.largura = largura;
    medida.altura = altura;
    medida.passo = passo;
    medida.lado = passo - (passo > 7 ? 2 : 1);
    medida.linhas = linhas;
    medida.base = util;
    posicionar();
    const densidade = window.devicePixelRatio || 1;
    tela.width = Math.round(largura * densidade);
    tela.height = Math.round(altura * densidade);
    pincel.setTransform(densidade, 0, 0, densidade, 0, 0);
    desenhar();
  }

  function posicionar() {
    const { passo, linhas, base } = medida;
    const topo = base - linhas * passo;
    const colunasA = Math.ceil(quadrados.length / linhas);
    const margemA = Math.max(0, (medida.largura - colunasA * passo) / 2);
    [...quadrados]
      .sort((a, b) => a.sorte - b.sorte)
      .forEach((quadrado, k) => {
        quadrado.a = { x: margemA + (k % colunasA) * passo, y: topo + Math.floor(k / colunasA) * passo };
      });

    const comparaveis = quadrados.filter((q) => q.tipo !== "fora").sort((a, b) => TIPOS.indexOf(a.tipo) - TIPOS.indexOf(b.tipo));
    const fora = quadrados.filter((q) => q.tipo === "fora");
    const largo = Math.ceil(comparaveis.length / linhas);
    const margemB = Math.max(0, (medida.largura - (largo + 3 + Math.ceil(fora.length / linhas)) * passo) / 2);
    comparaveis.forEach((quadrado, k) => {
      quadrado.b = { x: margemB + Math.floor(k / linhas) * passo, y: topo + (k % linhas) * passo };
    });
    fora.forEach((quadrado, k) => {
      quadrado.b = { x: margemB + (largo + 3 + Math.floor(k / linhas)) * passo, y: topo + (k % linhas) * passo };
    });

    medida.faixas = [];
    let coluna = 0;
    const ordem = ["semPar", "casou", "provavel", "fora"];
    porSemPar.forEach((cidade) => {
      const largura = Math.ceil(cidade.total / linhas);
      quadrados
        .filter((q) => q.cidade === cidade.indice)
        .sort((a, b) => ordem.indexOf(a.tipo) - ordem.indexOf(b.tipo))
        .forEach((quadrado, k) => {
          quadrado.c = { x: (coluna + (k % largura)) * passo, y: base - passo - Math.floor(k / largura) * passo };
        });
      medida.faixas.push({ cidade, x0: coluna * passo, x1: (coluna + largura) * passo - (passo - medida.lado) });
      coluna += largura + 1;
    });
    quadrados.forEach((quadrado) => {
      quadrado.atraso = quadrado.b.x / Math.max(medida.largura, 1);
    });
  }

  function fase(trecho) {
    return limitar((atual - trecho - 0.2) / 0.6, 0, 1);
  }

  function desenhar() {
    const { lado, largura, altura } = medida;
    if (!largura) return;
    pincel.clearRect(0, 0, largura, altura);
    const trecho = Math.min(Math.floor(atual), ULTIMO - 1);
    const u = fase(trecho);
    const de = trecho === 0 ? "a" : "b";
    const para = trecho === ULTIMO - 1 ? "c" : "b";
    quadrados.forEach((quadrado) => {
      const atraso = trecho === 0 ? quadrado.sorte : quadrado.atraso;
      const t = suave(limitar((u - atraso * 0.45) / 0.55, 0, 1));
      const origem = quadrado[de];
      const destino = quadrado[para];
      const x = origem.x + (destino.x - origem.x) * t;
      const y = origem.y + (destino.y - origem.y) * t;
      const c0 = PALETA[trecho][quadrado.tipo];
      const c1 = PALETA[trecho + 1][quadrado.tipo];
      const r = Math.round(c0[0] + (c1[0] - c0[0]) * t);
      const g = Math.round(c0[1] + (c1[1] - c0[1]) * t);
      const b = Math.round(c0[2] + (c1[2] - c0[2]) * t);
      let alfa = c0[3] + (c1[3] - c0[3]) * t;
      if (emFoco !== null && quadrado.cidade !== emFoco) alfa *= 0.2;
      const cor = `rgba(${r},${g},${b},${alfa})`;
      if (quadrado.tipo === "provavel" && atual > 1.6) {
        pincel.strokeStyle = cor;
        pincel.lineWidth = 1;
        pincel.strokeRect(x + 0.5, y + 0.5, lado - 1, lado - 1);
      } else {
        pincel.fillStyle = cor;
        pincel.fillRect(x, y, lado, lado);
      }
    });
    if (atual > ULTIMO - 0.8) desenharRotulos(fase(ULTIMO - 1));
  }

  function desenharRotulos(opacidade) {
    const pequeno = medida.largura < 600;
    pincel.globalAlpha = opacidade;
    pincel.textBaseline = "top";
    medida.faixas.forEach(({ cidade, x0, x1 }) => {
      const focada = emFoco === cidade.indice;
      const espaco = x1 - x0;
      pincel.font = `${pequeno ? 10 : 12}px "Bricolage Grotesque", Arial, sans-serif`;
      const cabeNome = pincel.measureText(cidade.nome).width <= espaco;
      pincel.font = `600 ${pequeno ? 10 : 13}px "Bricolage Grotesque", Arial, sans-serif`;
      const quantidade = numero(cidade.quantidades[2]);
      const cabeNumero = pincel.measureText(quantidade).width <= espaco + 2;
      if (!cabeNumero && !focada) return;
      pincel.fillStyle = "#ff5b2e";
      pincel.fillText(quantidade, x0, medida.base + 6);
      if (!cabeNome && !focada) return;
      pincel.font = `${pequeno ? 10 : 12}px "Bricolage Grotesque", Arial, sans-serif`;
      pincel.fillStyle = focada ? "#f5f3ee" : "#8f8a80";
      const x = Math.min(x0, medida.largura - pincel.measureText(cidade.nome).width);
      pincel.fillText(cidade.nome, x, medida.base + (pequeno ? 19 : 24));
    });
    pincel.globalAlpha = 1;
  }

  function contar(elemento, de, ate) {
    if (movimentoReduzido || de === ate) {
      elemento.textContent = numero(ate);
      return;
    }
    const inicio = performance.now();
    const passoQuadro = (agora) => {
      const t = Math.min(1, (agora - inicio) / 750);
      elemento.textContent = numero(Math.round(de + (ate - de) * (1 - Math.pow(1 - t, 3))));
      if (t < 1) requestAnimationFrame(passoQuadro);
    };
    requestAnimationFrame(passoQuadro);
  }

  function ativar(indice) {
    if (indice === ativo) return;
    const anterior = ativo >= 0 ? Number(passos[ativo].querySelector(".passo-numero").dataset.valor) : 0;
    ativo = indice;
    passos.forEach((passo, i) => passo.classList.toggle("ativo", i === indice));
    marcas.forEach((marca, i) => marca.classList.toggle("feita", i <= indice));
    const elemento = passos[indice].querySelector(".passo-numero");
    contar(elemento, anterior, Number(elemento.dataset.valor));
    if (indice < ULTIMO) mostrarFicha(null);
  }

  function lerRolagem() {
    const caixaFigura = figura.getBoundingClientRect();
    const percurso = caixaFigura.height - window.innerHeight;
    const fracao = limitar(-caixaFigura.top / Math.max(percurso, 1), 0, 1);
    alvo = limitar(fracao * (ULTIMO + 0.5) - 0.15, 0, ULTIMO);
    if (movimentoReduzido) alvo = Math.round(alvo);
    ativar(Math.round(limitar(alvo, 0, ULTIMO)));
    if (!animando) {
      animando = true;
      requestAnimationFrame(quadro);
    }
  }

  function quadro() {
    const diferenca = alvo - atual;
    atual = movimentoReduzido || Math.abs(diferenca) < 0.002 ? alvo : atual + diferenca * 0.11;
    desenhar();
    if (atual !== alvo) requestAnimationFrame(quadro);
    else animando = false;
  }

  function cidadeNoPonto(evento) {
    const limites = tela.getBoundingClientRect();
    const x = evento.clientX - limites.left;
    const y = evento.clientY - limites.top;
    const faixa = medida.faixas.find((f) => x >= f.x0 - 2 && x <= f.x1 + 2);
    return faixa ? { cidade: faixa.cidade.indice, x, y } : null;
  }

  function mostrarFicha(alvoFicha) {
    if (!alvoFicha || atual < ULTIMO - 0.05) {
      ficha.hidden = true;
      if (emFoco !== null) {
        emFoco = null;
        desenhar();
      }
      return;
    }
    const [nome, casou, provavel, semPar, fora] = CIDADES[alvoFicha.cidade];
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
    ficha.style.left = `${limitar(alvoFicha.x, metade, tela.clientWidth - metade)}px`;
    ficha.style.top = `${Math.max(alvoFicha.y, 150)}px`;
    ficha.hidden = false;
    if (emFoco !== alvoFicha.cidade) {
      emFoco = alvoFicha.cidade;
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

  new ResizeObserver(medir).observe(caixa);
  document.fonts.ready.then(desenhar);
  window.addEventListener("scroll", lerRolagem, { passive: true });
  window.addEventListener("resize", lerRolagem);
  lerRolagem();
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
prepararHistoria();
prepararRespostas();
prepararPlacar();
prepararNavegacao();
