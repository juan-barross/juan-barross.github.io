const reduzir = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const toque = window.matchMedia("(pointer: coarse)").matches;
const celular = window.matchMedia("(max-width: 900px)");
let rolagem = null;

function prepararParticulas() {
  if (reduzir) return;
  const tela = document.getElementById("campo");
  const abertura = document.querySelector(".abertura");
  const linhas = [...document.querySelectorAll(".nome-linha")];
  const pincel = tela.getContext("2d");
  const ponteiro = { x: -9999, y: -9999, ativo: false };
  const cores = ["#f5f3ee", "#ffb49c", "#ff8a63", "#ff5b2e"];
  const grupos = cores.map(() => []);
  let pontos = [];
  let largura = 0;
  let altura = 0;
  let passo = 5;
  let visivel = true;
  let rodando = false;
  let dispersao = 0;
  let calmo = 0;
  let nascimento = performance.now();

  function amostrar() {
    largura = tela.clientWidth;
    altura = tela.clientHeight;
    const densidade = Math.min(window.devicePixelRatio || 1, toque ? 1.5 : 2);
    tela.width = Math.round(largura * densidade);
    tela.height = Math.round(altura * densidade);
    pincel.setTransform(densidade, 0, 0, densidade, 0, 0);
    passo = largura < 600 ? 3 : 4;
    const rascunho = document.createElement("canvas");
    rascunho.width = largura;
    rascunho.height = altura;
    const lapis = rascunho.getContext("2d", { willReadFrequently: true });
    const caixaTela = tela.getBoundingClientRect();
    linhas.forEach((linha, n) => {
      const estilo = getComputedStyle(linha);
      const trecho = document.createRange();
      trecho.selectNodeContents(linha);
      const caixa = trecho.getBoundingClientRect();
      lapis.font = `${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
      lapis.letterSpacing = estilo.letterSpacing;
      lapis.textBaseline = "alphabetic";
      lapis.fillStyle = n === 1 ? "#f00" : "#fff";
      const medida = lapis.measureText(linha.textContent);
      const escala = caixa.width / (medida.actualBoundingBoxRight + medida.actualBoundingBoxLeft || medida.width);
      const proporcao = medida.fontBoundingBoxAscent / (medida.fontBoundingBoxAscent + medida.fontBoundingBoxDescent);
      lapis.save();
      lapis.translate(caixa.left - caixaTela.left, caixa.top - caixaTela.top + caixa.height * proporcao);
      lapis.scale(escala, escala);
      lapis.fillText(linha.textContent, medida.actualBoundingBoxLeft, 0);
      lapis.restore();
    });
    const dados = lapis.getImageData(0, 0, largura, altura).data;
    const antigos = pontos;
    pontos = [];
    for (let y = 0; y < altura; y += passo) {
      for (let x = 0; x < largura; x += passo) {
        const indice = (y * largura + x) * 4;
        if (dados[indice + 3] < 128) continue;
        const anterior = antigos[pontos.length];
        const angulo = Math.random() * Math.PI * 2;
        pontos.push({
          casaX: x,
          casaY: y,
          x: anterior ? anterior.x : Math.random() * largura,
          y: anterior ? anterior.y : Math.random() * altura,
          vx: 0,
          vy: 0,
          calor: 0,
          brasa: dados[indice + 1] < 128,
          fugaX: Math.cos(angulo) * (0.4 + Math.random()),
          fugaY: Math.sin(angulo) * (0.4 + Math.random()) - 1.2,
        });
      }
    }
    if (!antigos.length) nascimento = performance.now();
    document.documentElement.classList.add("particulas-ok");
    acordar();
  }

  function quadro() {
    if (!visivel || document.hidden) {
      rodando = false;
      return;
    }
    const raio = largura < 600 ? 70 : 120;
    const raio2 = raio * raio;
    const alcance = dispersao * Math.min(largura, 900) * 0.55;
    const mola = 0.012 + 0.043 * Math.min(1, (performance.now() - nascimento) / 1800);
    let movimento = 0;
    grupos.forEach((grupo) => (grupo.length = 0));
    for (const ponto of pontos) {
      const alvoX = ponto.casaX + ponto.fugaX * alcance;
      const alvoY = ponto.casaY + ponto.fugaY * alcance;
      ponto.vx += (alvoX - ponto.x) * mola;
      ponto.vy += (alvoY - ponto.y) * mola;
      if (ponteiro.ativo) {
        const dx = ponto.x - ponteiro.x;
        const dy = ponto.y - ponteiro.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < raio2) {
          const d = Math.sqrt(d2) || 1;
          const forca = (1 - d / raio) * 7;
          ponto.vx += (dx / d) * forca;
          ponto.vy += (dy / d) * forca;
          ponto.calor = Math.min(1, ponto.calor + (1 - d / raio) * 0.5);
        }
      }
      ponto.vx *= 0.8;
      ponto.vy *= 0.8;
      ponto.x += ponto.vx;
      ponto.y += ponto.vy;
      ponto.calor *= 0.965;
      movimento += Math.abs(ponto.vx) + Math.abs(ponto.vy);
      const nivel = ponto.brasa ? 3 : Math.min(3, Math.floor(ponto.calor * 4));
      grupos[nivel].push(ponto);
    }
    pincel.clearRect(0, 0, largura, altura);
    const lado = passo - (passo > 3 ? 1 : 0.6);
    grupos.forEach((grupo, n) => {
      pincel.fillStyle = cores[n];
      for (const ponto of grupo) pincel.fillRect(ponto.x, ponto.y, lado, lado);
    });
    calmo = movimento / (pontos.length || 1) < 0.02 && !ponteiro.ativo ? calmo + 1 : 0;
    if (calmo > 30) {
      rodando = false;
      return;
    }
    requestAnimationFrame(quadro);
  }

  function acordar() {
    calmo = 0;
    if (rodando || !visivel) return;
    rodando = true;
    requestAnimationFrame(quadro);
  }

  function apontar(x, y) {
    const caixa = tela.getBoundingClientRect();
    ponteiro.x = x - caixa.left;
    ponteiro.y = y - caixa.top;
    ponteiro.ativo = ponteiro.y > -50 && ponteiro.y < caixa.height + 50;
    if (ponteiro.ativo) acordar();
  }

  window.addEventListener("pointermove", (evento) => {
    if (evento.pointerType === "mouse") apontar(evento.clientX, evento.clientY);
  }, { passive: true });
  document.addEventListener("pointerleave", () => {
    ponteiro.ativo = false;
  });
  window.addEventListener("touchstart", (evento) => apontar(evento.touches[0].clientX, evento.touches[0].clientY), { passive: true });
  window.addEventListener("touchmove", (evento) => apontar(evento.touches[0].clientX, evento.touches[0].clientY), { passive: true });
  window.addEventListener("touchend", () => {
    ponteiro.ativo = false;
  }, { passive: true });
  window.addEventListener("scroll", () => {
    dispersao = Math.min(1, window.scrollY / abertura.offsetHeight);
    acordar();
  }, { passive: true });
  document.addEventListener("visibilitychange", acordar);

  let espera = 0;
  const observador = new ResizeObserver(() => {
    clearTimeout(espera);
    espera = setTimeout(amostrar, 120);
  });
  new IntersectionObserver((entradas) => {
    visivel = entradas[0].isIntersecting;
    acordar();
  }).observe(abertura);
  document.fonts.load('700 100px "Bricolage Grotesque"').then(() => document.fonts.ready).then(() => {
    amostrar();
    observador.observe(tela);
  });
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

  const entrada = gsap.timeline({ delay: 0.6 });
  entrada
    .from(".abertura-texto p, .dica", { y: 28, opacity: 0, duration: 1, stagger: 0.1 }, 0.75)
    .from(".abertura-texto .contatos li", { y: 18, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.95)
    .from(".assinatura, .trilho-papel, .trilho-nav, .trilho-base, .menu-botao", { opacity: 0, x: -12, duration: 1.2, stagger: 0.06 }, 0.4);

  ScrollTrigger.create({
    trigger: ".sobre",
    start: "top 55%",
    end: "bottom 75%",
    toggleClass: { targets: document.documentElement, className: "claro" },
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

  gsap.fromTo(
    ".trajetoria",
    { "--progresso": 0 },
    { "--progresso": 1, ease: "none", scrollTrigger: { trigger: ".trajetoria", start: "top 60%", end: "bottom 60%", scrub: 0.5 } },
  );

  document.querySelectorAll(".etapa").forEach((etapa) => {
    ScrollTrigger.create({
      trigger: etapa,
      start: "top 60%",
      onEnter: () => etapa.classList.add("chegou"),
      onLeaveBack: () => etapa.classList.remove("chegou"),
    });
    gsap
      .timeline({ scrollTrigger: { trigger: etapa, start: "top 85%", once: true } })
      .from(dividirEmPalavras(etapa.querySelector(".etapa-titulo")), { yPercent: 110, duration: 1.1, stagger: 0.05 }, 0)
      .from(etapa.querySelectorAll(".etapa-quando, .etapa-onde, .etapa-texto"), { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 0.15);
  });

  gsap.from(".sobre-cv", { y: 20, opacity: 0, duration: 1, scrollTrigger: { trigger: ".sobre-cv", start: "top 92%", once: true } });

  const voltas = [...document.querySelectorAll(".faixa")].map((faixa) => {
    faixa.classList.add("faixa-js");
    const trilhos = faixa.querySelectorAll(".faixa-trilho");
    const direcao = Number(faixa.dataset.direcao);
    return gsap.fromTo(
      trilhos,
      { xPercent: direcao > 0 ? 0 : -100 },
      { xPercent: direcao > 0 ? -100 : 0, duration: toque ? 28 : 40, ease: "none", repeat: -1 },
    );
  });
  const inclinar = [...document.querySelectorAll(".faixa-trilho")].map((trilho) =>
    gsap.quickTo(trilho, "skewX", { duration: 0.5, ease: "power3.out" }),
  );
  document.querySelectorAll(".fita").forEach((fita) => {
    const direcao = Number(fita.dataset.direcao);
    gsap.fromTo(
      fita.querySelector(".fita-trilho"),
      { xPercent: direcao > 0 ? 0 : -33.333 },
      {
        xPercent: direcao > 0 ? -33.333 : 0,
        ease: "none",
        scrollTrigger: { trigger: fita, start: "top bottom", end: "bottom top", scrub: 0.7 },
      },
    );
  });

  ScrollTrigger.create({
    start: 0,
    end: "max",
    onUpdate: (gatilho) => {
      const velocidade = gatilho.getVelocity();
      const forca = Math.min(Math.abs(velocidade) / 300, 5);
      voltas.forEach((volta) => gsap.to(volta, { timeScale: 1 + forca, duration: 0.25, overwrite: true }));
      voltas.forEach((volta) => gsap.to(volta, { timeScale: 1, duration: 1.2, delay: 0.25 }));
      inclinar.forEach((ir) => ir(gsap.utils.clamp(-8, 8, velocidade / -150)));
      clearTimeout(gatilho.repouso);
      gatilho.repouso = setTimeout(() => inclinar.forEach((ir) => ir(0)), 120);
    },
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
    const porcento = cifra.textContent.trim().match(/^(\d+)%$/);
    const contar = () => {
      if (!porcento) return embaralharPartes(cifra, 1.2);
      const valor = { n: 0 };
      gsap.to(valor, { n: Number(porcento[1]), duration: 1.8, ease: "power3.out", onUpdate: () => (cifra.textContent = `${Math.round(valor.n)}%`) });
    };
    gsap.from(cifra, {
      yPercent: 18,
      opacity: 0,
      duration: 1.4,
      scrollTrigger: { trigger: cifra, start: "top 85%", once: true, onEnter: contar },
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

  ScrollTrigger.batch(".texto > p, .ficha-tecnica, .regra", {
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
    scrollTrigger: {
      trigger: ".efeito",
      start: "top 85%",
      once: true,
      onEnter: () =>
        document.querySelectorAll(".efeito-linha b").forEach((rotulo, i) => {
          const final = rotulo.textContent;
          const alvo = Number(rotulo.closest(".efeito-linha").style.getPropertyValue("--valor"));
          const valor = { n: 0 };
          gsap.to(valor, {
            n: alvo,
            duration: 1.6,
            delay: i * 0.18,
            ease: "expo.out",
            onUpdate: () => (rotulo.textContent = `${valor.n.toFixed(1).replace(".", ",")} p.p.`),
            onComplete: () => (rotulo.textContent = final),
          });
        }),
    },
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

prepararParticulas();
prepararRelogio();
prepararMarca();
if (window.gsap && window.ScrollTrigger && !reduzir) prepararRolagem();
prepararMenu();
prepararCursor();
