const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const toque = window.matchMedia("(pointer: coarse)").matches;
const celular = window.matchMedia("(max-width: 900px)");
let rolagem = null;

function prepararCampo() {
  const tela = document.getElementById("campo");
  const abertura = document.querySelector(".abertura");
  const pincel = tela.getContext("2d", { alpha: true });
  const base = document.createElement("canvas");
  const inicio = performance.now();
  const mouse = { x: -9999, y: -9999, forca: 0, alvo: 0 };
  const grade = { passo: 19, lado: 15, colunas: 0, linhas: 0, largura: 0, altura: 0, densidade: 1 };
  const intervalo = toque ? 1000 / 30 : 0;
  let ultimo = 0;
  let visivel = true;
  let rodando = false;

  function medir() {
    grade.largura = tela.clientWidth;
    grade.altura = tela.clientHeight;
    grade.passo = grade.largura < 600 ? 16 : 19;
    grade.lado = grade.passo - 4;
    grade.colunas = Math.ceil(grade.largura / grade.passo);
    grade.linhas = Math.ceil(grade.altura / grade.passo);
    grade.densidade = Math.min(window.devicePixelRatio || 1, toque ? 1.5 : 2);
    for (const alvo of [tela, base]) {
      alvo.width = Math.round(grade.largura * grade.densidade);
      alvo.height = Math.round(grade.altura * grade.densidade);
    }
    const fundo = base.getContext("2d");
    fundo.setTransform(grade.densidade, 0, 0, grade.densidade, 0, 0);
    fundo.fillStyle = "rgba(232, 228, 218, 0.035)";
    for (let linha = 0; linha < grade.linhas; linha += 1) {
      for (let coluna = 0; coluna < grade.colunas; coluna += 1) {
        fundo.fillRect(coluna * grade.passo, linha * grade.passo, grade.lado, grade.lado);
      }
    }
    pincel.setTransform(grade.densidade, 0, 0, grade.densidade, 0, 0);
    desenhar(performance.now());
  }

  function desenhar(agora) {
    const decorrido = (agora - inicio) / 1000;
    const frente = decorrido * 0.75 - 0.15;
    const raio = grade.largura < 600 ? 90 : 150;
    const alcance = raio * 2.6;
    if (toque && !reduzir) {
      mouse.x = grade.largura * (0.5 + 0.32 * Math.sin(decorrido * 0.45));
      mouse.y = grade.altura * (0.42 + 0.22 * Math.sin(decorrido * 0.7 + 1));
      mouse.alvo = 0.75;
    }
    mouse.forca += (mouse.alvo - mouse.forca) * 0.08;
    pincel.clearRect(0, 0, grade.largura, grade.altura);
    pincel.drawImage(base, 0, 0, grade.largura, grade.altura);
    const ondaViva = !reduzir && frente < 1.3;
    if (!ondaViva && mouse.forca < 0.03) return;
    for (let linha = 0; linha < grade.linhas; linha += 1) {
      const y = linha * grade.passo;
      const dy = y - mouse.y;
      const linhaPerto = Math.abs(dy) < alcance;
      if (!ondaViva && !linhaPerto) continue;
      for (let coluna = 0; coluna < grade.colunas; coluna += 1) {
        const x = coluna * grade.passo;
        const dx = x - mouse.x;
        let brasa = 0;
        if (ondaViva) {
          const diagonal = (coluna / grade.colunas + 1 - linha / grade.linhas) / 2;
          brasa = Math.max(0, 1 - Math.abs(frente - diagonal) * 7) * 0.85;
        }
        if (linhaPerto && Math.abs(dx) < alcance) {
          brasa = Math.max(brasa, Math.exp(-(dx * dx + dy * dy) / (2 * raio * raio)) * mouse.forca);
        }
        if (brasa > 0.03) {
          const forca = Math.min(brasa, 1);
          const tamanho = grade.lado * (0.35 + 0.65 * forca);
          const recuo = (grade.lado - tamanho) / 2;
          pincel.fillStyle = `rgba(255, 91, 46, ${forca * 0.9})`;
          pincel.fillRect(x + recuo, y + recuo, tamanho, tamanho);
        }
      }
    }
  }

  function quadro(agora) {
    if (!visivel || document.hidden) {
      rodando = false;
      return;
    }
    if (agora - ultimo >= intervalo) {
      ultimo = agora;
      desenhar(agora);
    }
    requestAnimationFrame(quadro);
  }

  function rodar() {
    if (reduzir || rodando || !visivel) return;
    rodando = true;
    requestAnimationFrame(quadro);
  }

  if (!toque) {
    window.addEventListener(
      "pointermove",
      (evento) => {
        const caixa = tela.getBoundingClientRect();
        mouse.x = evento.clientX - caixa.left;
        mouse.y = evento.clientY - caixa.top;
        mouse.alvo = mouse.y >= 0 && mouse.y <= caixa.height ? 1 : 0;
      },
      { passive: true },
    );
    document.addEventListener("pointerleave", () => {
      mouse.alvo = 0;
    });
  }
  document.addEventListener("visibilitychange", rodar);

  new ResizeObserver(medir).observe(tela);
  new IntersectionObserver((entradas) => {
    visivel = entradas[0].isIntersecting;
    rodar();
  }).observe(abertura);
}

function prepararMenu() {
  const botao = document.querySelector(".menu-botao");
  const menu = document.getElementById("menu");
  const cabeca = document.querySelector(".trilho");
  menu.hidden = false;
  menu.inert = true;

  function alternar(abrir) {
    botao.setAttribute("aria-expanded", String(abrir));
    menu.classList.toggle("aberto", abrir);
    menu.inert = !abrir;
    document.body.classList.toggle("menu-aberto", abrir);
    cabeca.classList.remove("escondido");
    if (rolagem) abrir ? rolagem.stop() : rolagem.start();
  }

  botao.addEventListener("click", () => alternar(botao.getAttribute("aria-expanded") !== "true"));
  document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape" && menu.classList.contains("aberto")) {
      alternar(false);
      botao.focus();
    }
  });
  menu.querySelectorAll(".menu-lista a").forEach((link) => {
    link.addEventListener("click", (evento) => {
      evento.preventDefault();
      const destino = document.querySelector(link.getAttribute("href"));
      alternar(false);
      if (rolagem) rolagem.scrollTo(destino, { offset: -8, duration: 1.4 });
      else destino.scrollIntoView();
    });
  });
  celular.addEventListener("change", () => alternar(false));

  let anterior = window.scrollY;
  window.addEventListener(
    "scroll",
    () => {
      const atual = window.scrollY;
      if (celular.matches && !menu.classList.contains("aberto")) {
        cabeca.classList.toggle("escondido", atual > anterior && atual > 120);
      }
      anterior = atual;
    },
    { passive: true },
  );
}

function prepararMarca() {
  const marca = document.querySelector(".nav-marca");
  const links = [...document.querySelectorAll(".trilho-nav a")];
  function posicionar() {
    const ativo = links.find((link) => link.getAttribute("aria-current") === "true");
    marca.style.opacity = ativo ? 1 : 0;
    if (!ativo) return;
    marca.style.height = `${ativo.offsetHeight}px`;
    marca.style.transform = `translateY(${ativo.offsetTop}px)`;
  }
  const observador = new MutationObserver(posicionar);
  links.forEach((link) => observador.observe(link, { attributes: true, attributeFilter: ["aria-current"] }));
  window.addEventListener("resize", posicionar);
  posicionar();
}

function prepararRelogio() {
  const relogio = document.getElementById("relogio");
  const formato = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
  function atualizar() {
    relogio.textContent = formato.format(new Date());
  }
  atualizar();
  setInterval(atualizar, 15000);
}

function dividirEmPalavras(elemento) {
  const caminhante = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  const textos = [];
  while (caminhante.nextNode()) textos.push(caminhante.currentNode);
  textos.forEach((texto) => {
    if (!texto.textContent.trim()) return;
    const fragmento = document.createDocumentFragment();
    texto.textContent.split(/(\s+)/).forEach((pedaco) => {
      if (!pedaco) return;
      if (/^\s+$/.test(pedaco)) {
        fragmento.append(document.createTextNode(pedaco));
        return;
      }
      const mascara = document.createElement("span");
      mascara.className = "palavra-mascara";
      const palavra = document.createElement("span");
      palavra.className = "palavra";
      palavra.textContent = pedaco;
      mascara.append(palavra);
      fragmento.append(mascara);
    });
    texto.replaceWith(fragmento);
  });
  return elemento.querySelectorAll(".palavra");
}

function dividirEmLetras(elemento) {
  const letras = [...elemento.textContent];
  elemento.textContent = "";
  return letras.map((caractere) => {
    const mascara = document.createElement("span");
    mascara.className = "letra-mascara";
    const letra = document.createElement("span");
    letra.className = "letra";
    letra.textContent = caractere;
    mascara.append(letra);
    elemento.append(mascara);
    return letra;
  });
}

function embaralhar(elemento, duracao = 1.1) {
  const final = elemento.textContent;
  const posicoes = [...final].map((caractere, i) => (/\d/.test(caractere) ? i : -1)).filter((i) => i >= 0);
  if (!posicoes.length) return;
  const estado = { t: 0 };
  gsap.to(estado, {
    t: 1,
    duration: duracao,
    ease: "power2.out",
    onUpdate() {
      const caracteres = [...final];
      posicoes.forEach((posicao, ordem) => {
        if (estado.t < (ordem + 1) / (posicoes.length + 1) + 0.25) {
          caracteres[posicao] = String(Math.floor(Math.random() * 10));
        }
      });
      elemento.textContent = caracteres.join("");
    },
    onComplete() {
      elemento.textContent = final;
    },
  });
}

function embaralharPartes(elemento, duracao) {
  const partes = elemento.querySelectorAll(":scope > span");
  (partes.length ? [...partes] : [elemento]).forEach((parte) => embaralhar(parte, duracao));
}

function prepararRolagem() {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "expo.out", duration: 1.1 });
  document.documentElement.style.scrollBehavior = "auto";
  ScrollTrigger.config({ ignoreMobileResize: true });

  if (window.Lenis) {
    rolagem = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, anchors: { offset: -8 } });
    rolagem.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((tempo) => rolagem.raf(tempo * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const linhasDoNome = [...document.querySelectorAll(".nome-linha")].map(dividirEmLetras);
  const entrada = gsap.timeline({ delay: 0.15 });
  linhasDoNome.forEach((letras, i) => {
    entrada.from(letras, { yPercent: 118, rotate: 7, duration: 1.4, stagger: 0.045 }, i * 0.14);
  });
  entrada
    .from(".abertura-texto p", { y: 28, opacity: 0, duration: 1 }, 0.75)
    .from(".abertura-texto .contatos li", { y: 18, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.95)
    .from(".assinatura, .trilho-papel, .trilho-nav, .trilho-base, .menu-botao", { opacity: 0, x: -12, duration: 1.2, stagger: 0.06 }, 0.4);

  gsap.to(".nome", {
    yPercent: -22,
    opacity: 0.12,
    ease: "none",
    scrollTrigger: { trigger: ".abertura", start: "top top", end: "bottom top", scrub: 0.8 },
  });

  gsap.to(".progresso span", {
    scaleX: 1,
    ease: "none",
    scrollTrigger: { start: 0, end: "max", scrub: 0.4 },
  });

  document.querySelectorAll(".manifesto").forEach((manifesto) => {
    const palavras = dividirEmPalavras(manifesto);
    gsap.fromTo(
      palavras,
      { opacity: 0.14 },
      {
        opacity: 1,
        ease: "none",
        stagger: 0.08,
        scrollTrigger: { trigger: manifesto, start: "top 82%", end: "bottom 45%", scrub: 0.6 },
      },
    );
  });

  document.querySelectorAll(".etapa").forEach((etapa) => {
    const linha = { valor: 0 };
    etapa.style.setProperty("--linha", 0);
    gsap
      .timeline({ scrollTrigger: { trigger: etapa, start: "top 88%", once: true } })
      .to(linha, {
        valor: 1,
        duration: 1.4,
        ease: "expo.inOut",
        onUpdate: () => etapa.style.setProperty("--linha", linha.valor.toFixed(3)),
      })
      .from(dividirEmPalavras(etapa.querySelector(".etapa-titulo")), { yPercent: 110, duration: 1.1, stagger: 0.04 }, 0.2)
      .from(etapa.querySelectorAll(".etapa-quando, .etapa-onde, .etapa-texto"), { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 0.3);
  });

  gsap.from(".faixa", {
    opacity: 0,
    y: 40,
    duration: 1.4,
    scrollTrigger: { trigger: ".faixa", start: "top 92%", once: true },
  });

  document.querySelectorAll(".projeto-cabeca h2, .sobre-titulo, .pergunta, .cifra-legenda, .projeto-sub").forEach((elemento) => {
    gsap.from(dividirEmPalavras(elemento), {
      yPercent: 110,
      duration: 1.1,
      stagger: 0.025,
      scrollTrigger: { trigger: elemento, start: "top 88%", once: true },
    });
  });

  document.querySelectorAll(".cifra").forEach((cifra) => {
    gsap.from(cifra, {
      yPercent: 18,
      opacity: 0,
      duration: 1.4,
      scrollTrigger: { trigger: cifra, start: "top 85%", once: true, onEnter: () => embaralharPartes(cifra, 1.2) },
    });
  });

  gsap.from(".resposta", {
    y: 90,
    opacity: 0,
    duration: 1.3,
    stagger: 0.12,
    scrollTrigger: {
      trigger: ".respostas",
      start: "top 85%",
      once: true,
      onEnter: () => document.querySelectorAll(".resposta-numero").forEach((numero) => embaralhar(numero, 1.3)),
    },
  });

  ScrollTrigger.batch(".texto > p, .ficha-tecnica, .mapa-extratos figcaption, .regra", {
    start: "top 90%",
    once: true,
    onEnter: (elementos) => gsap.from(elementos, { y: 36, opacity: 0, duration: 1.1, stagger: 0.09 }),
  });

  document.querySelectorAll(".celulas").forEach((linha) => {
    gsap.from(linha.children, {
      scaleY: 0,
      transformOrigin: "bottom",
      duration: 0.7,
      stagger: 0.018,
      ease: "power3.out",
      scrollTrigger: { trigger: linha, start: "top 90%", once: true },
    });
  });
  document.querySelectorAll(".placar b").forEach((numero) => {
    ScrollTrigger.create({ trigger: numero, start: "top 90%", once: true, onEnter: () => embaralhar(numero, 1.2) });
  });

  gsap.from(".efeito-barra", {
    scaleX: 0,
    transformOrigin: "left",
    duration: 1.6,
    stagger: 0.18,
    scrollTrigger: { trigger: ".efeito", start: "top 85%", once: true },
  });

  const email = document.querySelector(".fim-email");
  gsap.from(dividirEmLetras(email), {
    yPercent: 115,
    duration: 1.2,
    stagger: 0.022,
    scrollTrigger: { trigger: email, start: "top 92%", once: true },
  });

  document.querySelectorAll("[data-escolher]").forEach((botao) => {
    botao.addEventListener("click", () => requestAnimationFrame(() => ScrollTrigger.refresh()));
  });
  document.fonts.ready.then(() => ScrollTrigger.refresh());
}

function prepararCursor() {
  if (toque || reduzir || !window.gsap) return;
  const cursor = document.querySelector(".cursor");
  const irX = gsap.quickTo(cursor, "x", { duration: 0.35, ease: "power3.out" });
  const irY = gsap.quickTo(cursor, "y", { duration: 0.35, ease: "power3.out" });
  window.addEventListener(
    "pointermove",
    (evento) => {
      cursor.classList.add("ativo");
      irX(evento.clientX);
      irY(evento.clientY);
      cursor.classList.toggle("grande", Boolean(evento.target.closest("a, button, #extratos")));
    },
    { passive: true },
  );
  document.addEventListener("pointerleave", () => cursor.classList.remove("ativo"));

  document.querySelectorAll(".contatos a, .saidas a").forEach((alvo) => {
    alvo.addEventListener("pointermove", (evento) => {
      const caixa = alvo.getBoundingClientRect();
      gsap.to(alvo, {
        x: (evento.clientX - caixa.left - caixa.width / 2) * 0.3,
        y: (evento.clientY - caixa.top - caixa.height / 2) * 0.3,
        duration: 0.5,
        ease: "power3.out",
      });
    });
    alvo.addEventListener("pointerleave", () => gsap.to(alvo, { x: 0, y: 0, duration: 0.8, ease: "power3.out" }));
  });
}

prepararCampo();
prepararRelogio();
prepararMarca();
if (window.gsap && window.ScrollTrigger && !reduzir) prepararRolagem();
prepararMenu();
prepararCursor();
