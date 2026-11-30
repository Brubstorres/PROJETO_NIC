// ==========================================================================
// PROJETO NIC - JAVASCRIPT PRINCIPAL
// ==========================================================================

// --------------------------------------------------------------------------
// 1. ACESSIBILIDADE (Aumentar fonte e Modo Conforto com persistência)
// --------------------------------------------------------------------------
let tamanhoAtual = 16;
const html = document.documentElement;

// Recupera e aplica o Modo Conforto imediatamente ao carregar qualquer página
const modoConfortoSalvo = localStorage.getItem("modoConforto");
if (modoConfortoSalvo === "true") {
    document.body.classList.add("modo-conforto");
}

// Recupera e aplica o tamanho de fonte salvo
const tamanhoSalvo = localStorage.getItem("tamanhoFonte");
if (tamanhoSalvo) {
    const tamanhoNum = parseInt(tamanhoSalvo, 10);
    if (!isNaN(tamanhoNum) && tamanhoNum >= 14 && tamanhoNum <= 22) {
        tamanhoAtual = tamanhoNum;
        html.style.fontSize = tamanhoAtual + "px";
    }
}

const btnAumentar = document.getElementById("btn-aumentar-fonte");
const btnDiminuir = document.getElementById("btn-diminuir-fonte");
const btnModoLeitura = document.getElementById("btn-modo-leitura");

if (btnAumentar) {
    btnAumentar.addEventListener("click", () => {
        if (tamanhoAtual < 22) {
            tamanhoAtual += 2;
            html.style.fontSize = tamanhoAtual + "px";
            localStorage.setItem("tamanhoFonte", String(tamanhoAtual));
        }
    });
}

if (btnDiminuir) {
    btnDiminuir.addEventListener("click", () => {
        if (tamanhoAtual > 14) {
            tamanhoAtual -= 2;
            html.style.fontSize = tamanhoAtual + "px";
            localStorage.setItem("tamanhoFonte", String(tamanhoAtual));
        }
    });
}

if (btnModoLeitura) {
    btnModoLeitura.addEventListener("click", () => {
        const ativado = document.body.classList.toggle("modo-conforto");
        localStorage.setItem("modoConforto", ativado ? "true" : "false");
    });
}

// --------------------------------------------------------------------------
// 2. FUNÇÃO AUXILIAR PARA EXIBIR MENSAGENS NA TELA (Verde ou Vermelho)
// --------------------------------------------------------------------------
function exibirMensagem(texto, tipo = "erro") {
    const caixaAlerta = document.getElementById("mensagem-alerta");
    if (!caixaAlerta) return;

    caixaAlerta.textContent = texto;
    caixaAlerta.className = "mensagem-alerta " + (tipo === "sucesso" ? "msg-sucesso" : "msg-erro");
    caixaAlerta.style.display = "block";

    // Rola suavemente até a mensagem para o usuário visualizar
    caixaAlerta.scrollIntoView({ behavior: "smooth", block: "center" });
}

// --------------------------------------------------------------------------
// 3. ENVIO DO FORMULÁRIO DE LOGIN
// --------------------------------------------------------------------------
const formLogin = document.getElementById("form-login");
if (formLogin) {
    formLogin.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const email = document.getElementById("email").value.trim();
        const senha = document.getElementById("senha").value.trim();

        try {
            const resposta = await fetch("http://127.0.0.1:8000/usuario/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, senha })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(dados.detail || "E-mail ou senha incorretos.");
            }

            // Salva dados básicos do usuário autenticado para o painel do responsável
            if (dados && dados.usuario) {
                localStorage.setItem("usuarioLogado", JSON.stringify(dados.usuario));
                localStorage.setItem("token", dados.token);
            }

            // Exibe mensagem em verde na tela e redireciona para a escolha de perfil
            exibirMensagem("Login realizado com sucesso! Entrando...", "sucesso");

            setTimeout(() => {
                window.location.href = "selecao_perfil.html";
            }, 1800);

        } catch (erro) {
            let msg = erro.message;
            if (msg.includes("fetch") || msg.includes("Failed")) {
                msg = "Não foi possível conectar ao servidor. Verifique se o backend está ligado no terminal.";
            }
            exibirMensagem(msg, "erro");
        }
    });
}

// --------------------------------------------------------------------------
// 4. ENVIO DO FORMULÁRIO DE CADASTRO
// --------------------------------------------------------------------------
const formCadastro = document.getElementById("form-cadastro");
if (formCadastro) {
    formCadastro.addEventListener("submit", async (evento) => {
        evento.preventDefault();

        const nome = document.getElementById("nome").value.trim();
        const email = document.getElementById("email").value.trim();
        const senha = document.getElementById("senha").value.trim();
        const telefone = document.getElementById("telefone") ? document.getElementById("telefone").value.trim() : null;

        try {
            const resposta = await fetch("http://127.0.0.1:8000/usuario/", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome, email, senha, telefone })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                throw new Error(dados.detail || "Erro ao realizar cadastro.");
            }

            // Exibe a mensagem em verde diretamente na tela
            exibirMensagem("Cadastro realizado com sucesso! Redirecionando para o login...", "sucesso");

            // Aguarda 2 segundos para o usuário ler com calma a mensagem verde e redireciona
            setTimeout(() => {
                window.location.href = "login.html";
            }, 2000);

        } catch (erro) {
            let msg = erro.message;
            if (msg.includes("fetch") || msg.includes("Failed")) {
                msg = "Usuário ou senha incorretos ou não encontrados";
            }
            exibirMensagem(msg, "erro");
        }
    });
}


// --------------------------------------------------------------------------
// 5. SISTEMA DE ABAS (Atividades / Vídeos / Meu Perfil)
// --------------------------------------------------------------------------
const botoesAbas = document.querySelectorAll(".btn-aba");
const conteudosAbas = document.querySelectorAll(".conteudo-aba");

if (botoesAbas.length > 0) {
    botoesAbas.forEach((botao) => {
        botao.addEventListener("click", () => {
            // Remove a classe "ativa" de todos os botões
            botoesAbas.forEach((b) => b.classList.remove("ativa"));
            // Esconde todos os conteúdos
            conteudosAbas.forEach((c) => {
                c.style.display = "none";
                c.classList.remove("aba-visivel");
            });

            // Ativa o botão clicado
            botao.classList.add("ativa");

            // Mostra o conteúdo correspondente usando o data-aba
            const abaAlvo = document.getElementById(botao.dataset.aba);
            if (abaAlvo) {
                abaAlvo.style.display = "block";
                abaAlvo.classList.add("aba-visivel");
            }
        });
    });
}

// --------------------------------------------------------------------------
// 6. MINI-JOGO INTERATIVO (Aba de Atividades)
// --------------------------------------------------------------------------

// Banco de perguntas organizado por tipo de atividade
const bancoPerguntasEmocoes = [
    {
        imagem: "../images/Alegria.png",
        pergunta: "Qual emoção esta carinha representa?",
        opcoes: ["Alegria", "Tristeza", "Raiva", "Medo"],
        correta: 0
    },
    {
        imagem: "../images/Tristeza.png",
        pergunta: "Qual emoção esta carinha representa?",
        opcoes: ["Surpresa", "Alegria", "Tristeza", "Raiva"],
        correta: 2
    },
    {
        imagem: "../images/Raiva.png",
        pergunta: "Qual emoção esta carinha representa?",
        opcoes: ["Medo", "Raiva", "Tristeza", "Alegria"],
        correta: 1
    },
    {
        imagem: "../images/Medo.png",
        pergunta: "Qual emoção esta carinha representa?",
        opcoes: ["Alegria", "Tristeza", "Raiva", "Medo"],
        correta: 3
    }
];

const bancoPerguntasCores = [
    {
        imagem: "../images/Vermelho.png",
        pergunta: "Qual é a cor deste círculo?",
        opcoes: ["Azul", "Verde", "Vermelho", "Amarelo"],
        correta: 2
    },
    {
        imagem: "../images/Amarelo.png",
        pergunta: "Qual é a cor deste círculo?",
        opcoes: ["Amarelo", "Roxo", "Verde", "Laranja"],
        correta: 0
    },
    {
        imagem: "../images/Losango.png",
        pergunta: "Qual é a forma geométrica?",
        opcoes: ["Círculo", "Triângulo", "Quadrado", "Losango"],
        correta: 3
    },
    {
        imagem: "../images/Verde.png",
        pergunta: "Qual é a cor deste círculo?",
        opcoes: ["Azul", "Vermelho", "Verde", "Rosa"],
        correta: 2
    }
];

// Nível 3: Sons e Animais
const bancoPerguntasAnimais = [
    {
        imagem: "../images/Cachorro.png",
        pergunta: "Qual animal late e faz 'Au Au'?",
        opcoes: ["Gato", "Cachorro", "Pato", "Cavalo"],
        correta: 1
    },
    {
        imagem: "../images/Gato.png",
        pergunta: "Quem faz 'Miau' e adora um carinho suave?",
        opcoes: ["Gato", "Leão", "Passarinho", "Sapo"],
        correta: 0
    },
    {
        imagem: "../images/Peixe.png",
        pergunta: "Qual animal vive na água e sabe nadar muito bem?",
        opcoes: ["Coelho", "Cavalo", "Peixe", "Galo"],
        correta: 2
    },
    {
        imagem: "../images/Vaca.png",
        pergunta: "Qual animal produz o leite e faz 'Muuu'?",
        opcoes: ["Ovelha", "Girafa", "Elefante", "Vaca"],
        correta: 3
    }
];

// Nível 4: Letras e Alfabeto
const bancoPerguntasAlfabeto = [
    {
        imagem: "../images/A.png",
        pergunta: "Qual é a PRIMEIRA letra do nosso alfabeto?",
        opcoes: ["Letra B", "Letra A", "Letra C", "Letra E"],
        correta: 1
    },
    {
        imagem: "../images/Bola.png",
        pergunta: "A palavra 'BOLA' começa com qual letrinha?",
        opcoes: ["Letra B", "Letra M", "Letra P", "Letra T"],
        correta: 0
    },
    {
        imagem: "../images/Casa.png",
        pergunta: "A palavra 'CASA' começa com qual letrinha?",
        opcoes: ["Letra F", "Letra L", "Letra C", "Letra S"],
        correta: 2
    },
    {
        imagem: "../images/B.png",
        pergunta: "Qual letra vem logo depois da letra A no alfabeto?",
        opcoes: ["Letra C", "Letra D", "Letra B", "Letra O"],
        correta: 2
    }
];

// Nível 5: Palavrinhas Mágicas
const bancoPerguntasPalavras = [
    {
        imagem: "../images/Presente.png",
        pergunta: "Quando alguém nos ajuda ou dá um presente, o que dizemos?",
        opcoes: ["Tchau", "Obrigado(a)", "Não quero", "Desculpa"],
        correta: 1
    },
    {
        imagem: "../images/Respeito.png",
        pergunta: "Quando precisamos pedir algo com carinho e respeito, falamos:",
        opcoes: ["Por favor", "Me dá logo", "Agora", "Sai daqui"],
        correta: 0
    },
    {
        imagem: "../images/Desculpa.png",
        pergunta: "Quando esbarramos em alguém sem querer, o que falamos?",
        opcoes: ["De nada", "Oi", "Desculpe", "Parabéns"],
        correta: 2
    },
    {
        imagem: "../images/BomDia.png",
        pergunta: "Ao acordar pela manhã e encontrar as pessoas, nós dizemos:",
        opcoes: ["Boa noite!", "Até logo!", "Adeus!", "Bom dia!"],
        correta: 3
    }
];

// Nível 6: Números e Contagem
const bancoPerguntasNumeros = [
    {
        imagem: "../images/Estrelas.png",
        pergunta: "Quantas estrelinhas temos aqui?",
        opcoes: ["2", "3", "4", "5"],
        correta: 1
    },
    {
        imagem: "../images/Dois.png",
        pergunta: "Qual número vem logo depois do número 1?",
        opcoes: ["0", "2", "3", "4"],
        correta: 1
    },
    {
        imagem: "../images/Mao.png",
        pergunta: "Quantos dedinhos temos em UMA mão inteira?",
        opcoes: ["4 dedinhos", "5 dedinhos", "6 dedinhos", "10 dedinhos"],
        correta: 1
    },
    {
        imagem: "../images/Coracoes.png",
        pergunta: "Quantos coraçõezinhos temos aqui?",
        opcoes: ["2 corações", "1 coração", "3 corações", "4 corações"],
        correta: 0
    }
];

// Nível 7: Minha Rotina Diária
const bancoPerguntasRotina = [
    {
        imagem: "../images/Escova.png",
        pergunta: "O que é muito importante fazer após as refeições para cuidar dos dentes?",
        opcoes: ["Dormir sujo", "Escovar os dentes", "Pular na cama", "Gritar"],
        correta: 1
    },
    {
        imagem: "../images/Sabao.png",
        pergunta: "O que devemos sempre lavar com água e sabão antes das refeições?",
        opcoes: ["Os sapatos", "Os brinquedos", "As mãos", "A mochila"],
        correta: 2
    },
    {
        imagem: "../images/Lua.png",
        pergunta: "Quando a noite chega e o céu fica escuro, é hora de:",
        opcoes: ["Descansar e dormir", "Correr na rua", "Ligar o sol", "Comer doces"],
        correta: 0
    },
    {
        imagem: "../images/brincar.png",
        pergunta: "Depois de brincar muito com os brinquedos, o que é legal fazer?",
        opcoes: ["Jogar no chão", "Quebrar tudo", "Guardar e organizar", "Esconder"],
        correta: 2
    }
];

// Configuração progressiva dos níveis por pontuação
const NIVEIS_CONFIG = [
    { nivel: 1, tipo: "emocoes", pontosMinimos: 0, pontosAcerto: 10, titulo: "Reconhecendo Emoções", banco: bancoPerguntasEmocoes },
    { nivel: 2, tipo: "cores", pontosMinimos: 20, pontosAcerto: 15, titulo: "Cores e Formas", banco: bancoPerguntasCores },
    { nivel: 3, tipo: "animais", pontosMinimos: 50, pontosAcerto: 15, titulo: "Sons e Animais", banco: bancoPerguntasAnimais },
    { nivel: 4, tipo: "alfabeto", pontosMinimos: 80, pontosAcerto: 20, titulo: "Letras e Alfabeto", banco: bancoPerguntasAlfabeto },
    { nivel: 5, tipo: "palavras", pontosMinimos: 120, pontosAcerto: 20, titulo: "Palavrinhas Mágicas", banco: bancoPerguntasPalavras },
    { nivel: 6, tipo: "numeros", pontosMinimos: 160, pontosAcerto: 20, titulo: "Números e Contagem", banco: bancoPerguntasNumeros },
    { nivel: 7, tipo: "rotina", pontosMinimos: 200, pontosAcerto: 25, titulo: "Minha Rotina Diária", banco: bancoPerguntasRotina }
];

// Recupera pontuação salva localmente no navegador
// Os pontos e os níveis liberados agora vêm do servidor (banco de dados)
const API_URL = "http://127.0.0.1:8000";

let pontuacaoAtual = 0;
let criancaAtivaId = null;
let estadoCrianca = null;
let versaoEstado = 0;

// Fala com o servidor enviando o "crachá" (token) do login
async function chamarApi(caminho, opcoes = {}) {
    const token = localStorage.getItem("token");
    const resposta = await fetch(API_URL + caminho, {
        ...opcoes,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: "Bearer " + token } : {}),
            ...(opcoes.headers || {})
        }
    });

    if (resposta.status === 401) {
        localStorage.removeItem("token");
        window.location.href = "login.html";
        throw new Error("Sessão expirada.");
    }

    const dados = await resposta.json().catch(() => ({}));
    if (!resposta.ok) {
        throw new Error(dados.detail || "Erro na requisição.");
    }
    return dados;
}

// Pergunta ao servidor (já carregado) se o nível está liberado
function nivelLiberado(numeroNivel) {
    if (!estadoCrianca) return false;
    const n = estadoCrianca.niveis.find((item) => item.nivel === numeroNivel);
    return Boolean(n && n.liberado);
}

let atividadeAtualTipo = null;
const ultimoIndicePorTipo = {};

// Retorna o objeto do nível correspondente à pontuação atual
function obterNivelPorPontos(pontos) {
    let nivelEncontrado = NIVEIS_CONFIG[0];
    for (const item of NIVEIS_CONFIG) {
        if (pontos >= item.pontosMinimos) {
            nivelEncontrado = item;
        }
    }
    return nivelEncontrado;
}

// Atualiza cabeçalho, barra de progresso e bloqueio/desbloqueio dos cards
function atualizarSistemaNiveis() {
    const infoNivel = obterNivelPorPontos(pontuacaoAtual);
    const nivelAtual = estadoCrianca ? estadoCrianca.nivel_atual : infoNivel.nivel;
    const proximoNivel = NIVEIS_CONFIG.find((n) => n.nivel === nivelAtual + 1);

    // Atualiza placar e nível no cabeçalho
    const pontosExibidos = document.getElementById("pontos-exibidos");
    const nivelExibido = document.getElementById("nivel-exibido");
    if (pontosExibidos) pontosExibidos.textContent = pontuacaoAtual;
    if (nivelExibido) nivelExibido.textContent = "Nível " + nivelAtual;

    // Atualiza barra de progresso
    const progressoNivelAtual = document.getElementById("progresso-nivel-atual");
    const progressoMeta = document.getElementById("progresso-meta");
    const barraPreenchimento = document.getElementById("barra-progresso-preenchimento");

    if (progressoNivelAtual) {
        progressoNivelAtual.textContent = "Nível " + nivelAtual + " (" + pontuacaoAtual + " pts)";
    }

    if (proximoNivel) {
        const faltam = proximoNivel.pontosMinimos - pontuacaoAtual;
        const baseNivel = infoNivel.pontosMinimos;
        const faixa = proximoNivel.pontosMinimos - baseNivel;
        const porcentagem = Math.min(100, Math.max(0, Math.round(((pontuacaoAtual - baseNivel) / faixa) * 100)));

        if (progressoMeta) {
            progressoMeta.textContent = "Faltam " + faltam + " pts para o Nível " + proximoNivel.nivel;
        }
        if (barraPreenchimento) {
            barraPreenchimento.style.width = porcentagem + "%";
        }
    } else {
        if (progressoMeta) {
            progressoMeta.textContent = "Todos os níveis desbloqueados! 🏆";
        }
        if (barraPreenchimento) {
            barraPreenchimento.style.width = "100%";
        }
    }

    // Atualiza cada card de atividade conforme o nível da criança
    const cardsNivel = document.querySelectorAll(".card-nivel[data-nivel]");
    cardsNivel.forEach((card) => {
        const nivelCard = parseInt(card.dataset.nivel, 10);
        const configCard = NIVEIS_CONFIG.find((n) => n.nivel === nivelCard);
        const btnJogar = card.querySelector(".btn-jogar");
        const statusBloqueio = card.querySelector(".nivel-status-bloqueio");

        if (nivelLiberado(nivelCard)) {
            card.classList.remove("nivel-bloqueado");
            if (statusBloqueio) {
                statusBloqueio.style.display = "none";
            }
            if (btnJogar) {
                btnJogar.disabled = false;
                btnJogar.textContent = "Jogar Agora";
            }
        } else {
            card.classList.add("nivel-bloqueado");
            if (statusBloqueio && configCard) {
                const infoServidor = estadoCrianca ? estadoCrianca.niveis.find((n) => n.nivel === nivelCard) : null;
            if (infoServidor && infoServidor.modo === "bloqueado") {
                statusBloqueio.textContent = "🔒 Peça ao responsável para liberar";
            } else {
                statusBloqueio.textContent = "🔒 Desbloqueia no Nível " + configCard.nivel + " (" + configCard.pontosMinimos + " pts)";
            }
                statusBloqueio.style.display = "block";
            }
            if (btnJogar) {
                btnJogar.disabled = true;
                btnJogar.textContent = "🔒 Bloqueado";
            }
        }
    });
}

function mostrarAvisoCrianca(texto) {
    const aviso = document.getElementById("aviso-crianca");
    if (!aviso) return;
    aviso.textContent = texto;
    aviso.className = "mensagem-alerta msg-erro";
    aviso.style.display = "block";
}

// Mostra um botão para cada criança do responsável (só quando há mais de uma)
function mostrarSeletorCrianca(criancas) {
    const caixa = document.getElementById("seletor-crianca");
    if (!caixa) return;
    caixa.innerHTML = "";

    criancas.forEach((c) => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "btn btn-secundario";
        botao.dataset.criancaId = c.id;
        botao.textContent = c.nome;
        botao.addEventListener("click", async () => {
            try {
                await ativarCrianca(c.id);
            } catch (erro) {
                mostrarAvisoCrianca("Não foi possível carregar esta criança.");
            }
        });
        caixa.appendChild(botao);
    });

    caixa.style.display = "flex";
}

// Carrega do servidor os pontos e os níveis liberados da criança escolhida
async function ativarCrianca(id) {
    estadoCrianca = await chamarApi("/crianca/" + id + "/estado");
    criancaAtivaId = id;
    pontuacaoAtual = estadoCrianca.pontos;
    localStorage.setItem("criancaAtivaId", String(id));

    const aviso = document.getElementById("aviso-crianca");
    if (aviso) aviso.style.display = "none";

    carregarPerfilDaCrianca();

    const caixa = document.getElementById("seletor-crianca");
    if (caixa) {
        caixa.querySelectorAll("button").forEach((b) => {
            const ativo = Number(b.dataset.criancaId) === id;
            b.className = "btn " + (ativo ? "btn-primario" : "btn-secundario");
        });
    }

    atualizarSistemaNiveis();
    carregarRecompensas();
    fecharAtividade();
}

async function carregarCriancaAtiva() {
    try {
        const criancas = await chamarApi("/crianca/");

        if (criancas.length === 0) {
            mostrarAvisoCrianca("Ainda não há nenhuma criança cadastrada. Peça ao responsável para cadastrar no painel.");
            return;
        }

        if (criancas.length > 1) {
            mostrarSeletorCrianca(criancas);
        }

        const idSalvo = Number(localStorage.getItem("criancaAtivaId"));
        let escolhida = criancas.find((c) => c.id === idSalvo);
        if (!escolhida && criancas.length === 1) {
            escolhida = criancas[0];
        }

        if (!escolhida) {
            mostrarAvisoCrianca("Escolha quem vai brincar agora.");
            return;
        }

        await ativarCrianca(escolhida.id);
    } catch (erro) {
        mostrarAvisoCrianca("Não foi possível conectar ao servidor. Verifique se o backend está ligado.");
    }
}

// Atualiza pontos e níveis sem interromper a atividade (pega mudanças do responsável)
async function recarregarEstado() {
    if (!criancaAtivaId) return;

    const id = criancaAtivaId;
    const versao = versaoEstado;

    try {
        const novoEstado = await chamarApi("/crianca/" + id + "/estado");
        // Descarta se, enquanto esperava, trocou de criança ou houve um acerto novo
        if (id !== criancaAtivaId || versao !== versaoEstado) return;

        estadoCrianca = novoEstado;
        pontuacaoAtual = novoEstado.pontos;
        atualizarSistemaNiveis();
        carregarRecompensas();
    } catch (erro) {
        // Sem conexão agora: tenta de novo no próximo ciclo
    }
}

// --------------------------------------------------------------------------
// MINHAS RECOMPENSAS (aba só de leitura: quem cadastra e entrega é o responsável)
// --------------------------------------------------------------------------
function criarCartaoRecompensa(r) {
    const cartao = document.createElement("article");
    cartao.className = "card-recompensa recompensa-" + r.status;

    const nome = document.createElement("h3");
    nome.textContent = r.nome;
    cartao.appendChild(nome);

    if (r.descricao) {
        const descricao = document.createElement("p");
        descricao.className = "recompensa-descricao";
        descricao.textContent = r.descricao;
        cartao.appendChild(descricao);
    }

    const pontosExigidos = document.createElement("span");
    pontosExigidos.className = "recompensa-pontos-exigidos";
    pontosExigidos.textContent = r.pontos + " pontos";
    cartao.appendChild(pontosExigidos);

    const situacao = document.createElement("p");
    situacao.className = "recompensa-situacao";
    if (r.status === "entregue") {
        situacao.textContent = "✔ Entregue";
    } else if (r.status === "conquistada") {
        situacao.textContent = "★ Você conquistou! Peça ao seu responsável.";
    } else {
        situacao.textContent = r.faltam === 1 ? "Falta 1 ponto" : "Faltam " + r.faltam + " pontos";
    }
    cartao.appendChild(situacao);

    return cartao;
}

async function carregarRecompensas() {
    const lista = document.getElementById("lista-recompensas-crianca");
    if (!lista || !criancaAtivaId) return;

    const id = criancaAtivaId;
    try {
        const dados = await chamarApi("/crianca/" + id + "/recompensas");
        if (id !== criancaAtivaId) return; // trocou de criança enquanto esperava

        document.getElementById("recompensas-pontos").textContent = dados.pontos;
        lista.replaceChildren();

        if (dados.recompensas.length === 0) {
            const vazio = document.createElement("p");
            vazio.className = "recompensas-vazio";
            vazio.textContent = "Ainda não há recompensas. Peça ao seu responsável para criar!";
            lista.appendChild(vazio);
            return;
        }

        dados.recompensas.forEach((r) => lista.appendChild(criarCartaoRecompensa(r)));
    } catch (erro) {
        // Sem conexão agora: mantém o que já está na tela
    }
}


// Inicializa a página: começa tudo bloqueado e depois pergunta ao servidor
if (document.querySelector(".pagina-crianca")) {
    atualizarSistemaNiveis();
    carregarCriancaAtiva();

    setInterval(recarregarEstado, 15000);
    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) recarregarEstado();
    });
}

function iniciarAtividade(tipo) {
    const configAtividade = NIVEIS_CONFIG.find((n) => n.tipo === tipo);
    if (!configAtividade) return;

    // Impede iniciar atividades de níveis que o servidor não liberou
    if (!nivelLiberado(configAtividade.nivel)) {
        return;
    }

    atividadeAtualTipo = tipo;

    const painel = document.getElementById("painel-jogo");
    const titulo = document.getElementById("jogo-titulo");
    const imagemEl = document.getElementById("imagem-jogo");
    const perguntaEl = document.getElementById("jogo-pergunta");
    const opcoesEl = document.getElementById("jogo-opcoes");
    const feedbackEl = document.getElementById("jogo-feedback");
    const acoesEl = document.getElementById("jogo-acoes");

    const banco = configAtividade.banco;
    titulo.textContent = "Nível " + configAtividade.nivel + ": " + configAtividade.titulo;

    // Sorteia uma pergunta evitando repetir a última pergunta seguida
    let indice = Math.floor(Math.random() * banco.length);
    if (banco.length > 1 && indice === ultimoIndicePorTipo[tipo]) {
        indice = (indice + 1) % banco.length;
    }
    ultimoIndicePorTipo[tipo] = indice;
    const questao = banco[indice];

    // Exibe a imagem da pergunta acima do enunciado (com reserva caso o arquivo ainda não exista)
    if (imagemEl) {
        imagemEl.innerHTML = "";
        if (questao.imagem) {
            const img = document.createElement("img");
            img.src = questao.imagem;
            img.alt = "Imagem ilustrativa da atividade";
            img.onerror = () => {
                imagemEl.innerHTML = "";
                if (questao.fallbackEmoji) {
                    const span = document.createElement("span");
                    span.className = "imagem-fallback-emoji";
                    span.textContent = questao.fallbackEmoji;
                    imagemEl.appendChild(span);
                } else {
                    imagemEl.style.display = "none";
                }
            };
            imagemEl.appendChild(img);
            imagemEl.style.display = "flex";
        } else if (questao.fallbackEmoji) {
            const span = document.createElement("span");
            span.className = "imagem-fallback-emoji";
            span.textContent = questao.fallbackEmoji;
            imagemEl.appendChild(span);
            imagemEl.style.display = "flex";
        } else {
            imagemEl.style.display = "none";
        }
    }

    // Preenche a pergunta
    perguntaEl.textContent = questao.pergunta;

    // Limpa as opções anteriores, feedback e botão de próxima pergunta
    opcoesEl.innerHTML = "";
    feedbackEl.style.display = "none";
    if (acoesEl) acoesEl.style.display = "none";

    // Cria os botões de opção
    questao.opcoes.forEach((opcao, i) => {
        const botao = document.createElement("button");
        botao.className = "btn-opcao";
        botao.textContent = opcao;
        botao.addEventListener("click", () => {
            verificarResposta(botao, i, questao.correta, tipo);
        });
        opcoesEl.appendChild(botao);
    });

    // Mostra o painel e rola até ele suavemente
    painel.style.display = "block";
    painel.scrollIntoView({ behavior: "smooth", block: "center" });
}

async function verificarResposta(botaoClicado, escolha, correta, tipo) {
    const opcoesEl = document.getElementById("jogo-opcoes");
    const feedbackEl = document.getElementById("jogo-feedback");
    const acoesEl = document.getElementById("jogo-acoes");
    const todosOsBotoes = opcoesEl.querySelectorAll(".btn-opcao");

    // Desabilita todos os botões para evitar cliques repetidos
    todosOsBotoes.forEach((b) => (b.style.pointerEvents = "none"));

    if (escolha === correta) {
        // ACERTOU! O servidor registra e decide quantos pontos valem
        botaoClicado.classList.add("correta");

        const nivelAntes = estadoCrianca ? estadoCrianca.nivel_atual : 1;
        const configAtividade = NIVEIS_CONFIG.find((n) => n.tipo === tipo);

        try {
            const resposta = await chamarApi("/crianca/" + criancaAtivaId + "/acerto", {
                method: "POST",
                body: JSON.stringify({ nivel: configAtividade.nivel })
            });

            estadoCrianca = resposta;
            versaoEstado++;
            pontuacaoAtual = resposta.pontos;
            atualizarSistemaNiveis();
            carregarRecompensas();

            const pontos = resposta.pontos_ganhos;
            if (resposta.nivel_atual > nivelAntes) {
                const nivelNovo = NIVEIS_CONFIG.find((n) => n.nivel === resposta.nivel_atual);
                feedbackEl.textContent =
                    "Parabéns! Você acertou! +" + pontos + " pontos 🎉 " +
                    "Você subiu para o Nível " + resposta.nivel_atual +
                    " e desbloqueou: " + (nivelNovo ? nivelNovo.titulo : "") + "!";
            } else {
                feedbackEl.textContent = "Parabéns! Você acertou! +" + pontos + " pontos";
            }
            feedbackEl.className = "jogo-feedback msg-sucesso";
        } catch (erro) {
            feedbackEl.textContent = "Você acertou! Mas não consegui salvar seus pontos agora. Avise o responsável.";
            feedbackEl.className = "jogo-feedback msg-erro";
        }
    } else {
        // ERROU
        botaoClicado.classList.add("errada");
        // Mostra qual era a correta
        todosOsBotoes[correta].classList.add("correta");

        feedbackEl.textContent = "Quase lá! A resposta certa era: " + todosOsBotoes[correta].textContent;
        feedbackEl.className = "jogo-feedback msg-erro";
    }

    feedbackEl.style.display = "block";
    if (acoesEl) acoesEl.style.display = "flex";
}

const btnProximaPergunta = document.getElementById("btn-proxima-pergunta");
if (btnProximaPergunta) {
    btnProximaPergunta.addEventListener("click", () => {
        if (atividadeAtualTipo) {
            iniciarAtividade(atividadeAtualTipo);
        }
    });
}


function fecharAtividade() {
    const painel = document.getElementById("painel-jogo");
    if (painel) {
        painel.style.display = "none";
    }
}

// --------------------------------------------------------------------------
// 7. VÍDEOS EDUCATIVOS COM REPRODUTOR INTERATIVO
// --------------------------------------------------------------------------
const bancoVideos = {
    relaxar: {
        titulo: "Música para Relaxar",
        id: "KyS3VZs5ERc",
        urlEmbed: "https://www.youtube.com/embed/KyS3VZs5ERc?autoplay=1",
        urlExterna: "https://www.youtube.com/watch?v=KyS3VZs5ERc"
    },
    animais: {
        titulo: "Conhecendo os Animais",
        id: "yFkpx-ICTPw",
        urlEmbed: "https://www.youtube.com/embed/yFkpx-ICTPw?autoplay=1",
        urlExterna: "https://www.youtube.com/watch?v=yFkpx-ICTPw"
    },
    cores: {
        titulo: "Conhecendo as Cores",
        id: "_Cz6-mjhiWo",
        urlEmbed: "https://www.youtube.com/embed/_Cz6-mjhiWo?autoplay=1",
        urlExterna: "https://www.youtube.com/watch?v=_Cz6-mjhiWo"
    },
    alfabeto: {
        titulo: "Aprendendo o Alfabeto",
        id: "0x44e4QS_z8",
        urlEmbed: "https://www.youtube.com/embed/0x44e4QS_z8?autoplay=1",
        urlExterna: "https://www.youtube.com/watch?v=0x44e4QS_z8"
    },
    palavras: {
        titulo: "Aprendendo Palavrinhas",
        id: "GweEsQzKs-g",
        urlEmbed: "https://www.youtube.com/embed/GweEsQzKs-g?autoplay=1",
        urlExterna: "https://www.youtube.com/watch?v=GweEsQzKs-g"
    },
    formas: {
        titulo: "Aprendendo as Formas Geométricas",
        id: "xT-Md-0e-p0",
        urlEmbed: "https://www.youtube.com/embed/xT-Md-0e-p0?autoplay=1",
        urlExterna: "https://www.youtube.com/watch?v=xT-Md-0e-p0"
    }
};

function abrirVideo(chave) {
    const painelPlayer = document.getElementById("painel-video-player");
    const tituloEl = document.getElementById("video-player-titulo");
    const iframeEl = document.getElementById("video-iframe");
    const linkExternoEl = document.getElementById("link-externo-video");

    const video = bancoVideos[chave];
    if (!video) return;

    if (tituloEl) tituloEl.textContent = video.titulo;
    if (iframeEl) iframeEl.src = video.urlEmbed;
    if (linkExternoEl) linkExternoEl.href = video.urlExterna;

    if (painelPlayer) {
        painelPlayer.style.display = "block";
        painelPlayer.scrollIntoView({ behavior: "smooth", block: "start" });
    }
}

function fecharVideo() {
    const painelPlayer = document.getElementById("painel-video-player");
    const iframeEl = document.getElementById("video-iframe");

    // Limpa a URL do iframe para pausar/interromper o áudio do vídeo
    if (iframeEl) {
        iframeEl.src = "";
    }

    if (painelPlayer) {
        painelPlayer.style.display = "none";
    }
}

// --------------------------------------------------------------------------
// 8. PERFIL DA CRIANÇA — cada criança tem o seu próprio perfil
// --------------------------------------------------------------------------
const AVATAR_PADRAO = "🦊";

function chavePerfil() {
    return "perfilCrianca_" + criancaAtivaId;
}

function lerPerfilDaCrianca() {
    try {
        return JSON.parse(localStorage.getItem(chavePerfil())) || {};
    } catch (erro) {
        return {};
    }
}

// Mostra o nome e o avatar no topo da página
function atualizarCabecalhoPerfil(perfil) {
    const nomeExibido = document.getElementById("nome-exibido");
    const avatarExibido = document.getElementById("avatar-exibido");
    const nomeCadastrado = estadoCrianca ? estadoCrianca.crianca.nome : "Explorador(a)";

    if (nomeExibido) nomeExibido.textContent = perfil.nome || nomeCadastrado;
    if (avatarExibido) avatarExibido.textContent = perfil.avatar || AVATAR_PADRAO;
}

// Chamada toda vez que uma criança é escolhida: mostra o perfil DELA
function carregarPerfilDaCrianca() {
    const formulario = document.getElementById("form-perfil-crianca");
    if (!formulario) return;

    const perfil = lerPerfilDaCrianca();

    // Limpa o formulário (volta ao avatar padrão) antes de preencher
    formulario.reset();

    const campoNome = document.getElementById("perfil-nome");
    const campoIdade = document.getElementById("perfil-idade");
    const campoInteresses = document.getElementById("perfil-interesses");

    if (campoNome && perfil.nome) campoNome.value = perfil.nome;
    if (campoIdade && perfil.idade) campoIdade.value = perfil.idade;
    if (campoInteresses && perfil.interesses) campoInteresses.value = perfil.interesses;

    if (perfil.avatar) {
        document.querySelectorAll('input[name="avatar"]').forEach((radio) => {
            radio.checked = radio.value === perfil.avatar;
        });
    }

    const msgEl = document.getElementById("mensagem-perfil");
    if (msgEl) msgEl.style.display = "none";

    atualizarCabecalhoPerfil(perfil);
}

const formPerfil = document.getElementById("form-perfil-crianca");
if (formPerfil) {
    formPerfil.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const msgEl = document.getElementById("mensagem-perfil");

        if (!criancaAtivaId) {
            if (msgEl) {
                msgEl.textContent = "Escolha quem vai brincar antes de salvar o perfil.";
                msgEl.className = "mensagem-alerta msg-erro";
                msgEl.style.display = "block";
            }
            return;
        }

        const nome = document.getElementById("perfil-nome").value.trim();
        const idade = document.getElementById("perfil-idade").value.trim();
        const interesses = document.getElementById("perfil-interesses").value.trim();
        const avatarMarcado = document.querySelector('input[name="avatar"]:checked');
        const avatar = avatarMarcado ? avatarMarcado.value : AVATAR_PADRAO;

        const dadosPerfil = { nome, idade, interesses, avatar };
        localStorage.setItem(chavePerfil(), JSON.stringify(dadosPerfil));

        // Atualiza o cabeçalho imediatamente
        atualizarCabecalhoPerfil(dadosPerfil);

        if (msgEl) {
            msgEl.textContent = "Perfil salvo com sucesso!";
            msgEl.className = "mensagem-alerta msg-sucesso";
            msgEl.style.display = "block";
            msgEl.scrollIntoView({ behavior: "smooth", block: "center" });
        }
    });
}
// --------------------------------------------------------------------------
// 9. AVATAR — Atualiza o cabeçalho ao selecionar um avatar
// --------------------------------------------------------------------------
const radiosAvatar = document.querySelectorAll('input[name="avatar"]');
if (radiosAvatar.length > 0) {
    radiosAvatar.forEach((radio) => {
        radio.addEventListener("change", () => {
            const avatarExibido = document.getElementById("avatar-exibido");
            if (avatarExibido) {
                avatarExibido.textContent = radio.value;
            }
        });
    });
}
// --------------------------------------------------------------------------
// 10. PROTEÇÃO DE PÁGINAS: sem login, volta para a tela de login
// --------------------------------------------------------------------------
if (
    (document.body.classList.contains("pagina-selecao-perfil") ||
        document.body.classList.contains("pagina-crianca")) &&
    !localStorage.getItem("token")
) {
    window.location.href = "login.html";
}