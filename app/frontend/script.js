// ==========================================================================
// PROJETO NIC - JAVASCRIPT PRINCIPAL
// ==========================================================================

// --------------------------------------------------------------------------
// 1. ACESSIBILIDADE (Aumentar fonte e Modo Conforto)
// --------------------------------------------------------------------------
let tamanhoAtual = 16;
const html = document.documentElement;

const btnAumentar = document.getElementById("btn-aumentar-fonte");
const btnDiminuir = document.getElementById("btn-diminuir-fonte");
const btnModoLeitura = document.getElementById("btn-modo-leitura");

if (btnAumentar && btnDiminuir && btnModoLeitura) {
    btnAumentar.addEventListener("click", () => {
        if (tamanhoAtual < 22) {
            tamanhoAtual += 2;
            html.style.fontSize = tamanhoAtual + "px";
        }
    });

    btnDiminuir.addEventListener("click", () => {
        if (tamanhoAtual > 14) {
            tamanhoAtual -= 2;
            html.style.fontSize = tamanhoAtual + "px";
        }
    });

    btnModoLeitura.addEventListener("click", () => {
        document.body.classList.toggle("modo-conforto");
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

// Variável para controlar a pontuação
let pontuacaoAtual = 0;

function iniciarAtividade(tipo) {
    const painel = document.getElementById("painel-jogo");
    const titulo = document.getElementById("jogo-titulo");
    const imagemEl = document.getElementById("imagem-jogo");
    const perguntaEl = document.getElementById("jogo-pergunta");
    const opcoesEl = document.getElementById("jogo-opcoes");
    const feedbackEl = document.getElementById("jogo-feedback");

    // Escolhe o banco de perguntas com base no tipo
    let banco;
    if (tipo === "emocoes") {
        banco = bancoPerguntasEmocoes;
        titulo.textContent = "Reconhecendo Emoções";
    } else if (tipo === "cores") {
        banco = bancoPerguntasCores;
        titulo.textContent = "Cores e Formas";
    } else {
        return;
    }

    // Sorteia uma pergunta aleatória do banco
    const indice = Math.floor(Math.random() * banco.length);
    const questao = banco[indice];

    // Exibe a imagem da pergunta acima do enunciado
    if (imagemEl) {
        imagemEl.innerHTML = "";
        if (questao.imagem) {
            const img = document.createElement("img");
            img.src = questao.imagem;
            img.alt = "Imagem ilustrativa da atividade";
            imagemEl.appendChild(img);
            imagemEl.style.display = "flex";
        } else {
            imagemEl.style.display = "none";
        }
    }

    // Preenche a pergunta
    perguntaEl.textContent = questao.pergunta;

    // Limpa as opções anteriores e o feedback
    opcoesEl.innerHTML = "";
    feedbackEl.style.display = "none";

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

function verificarResposta(botaoClicado, escolha, correta, tipo) {
    const opcoesEl = document.getElementById("jogo-opcoes");
    const feedbackEl = document.getElementById("jogo-feedback");
    const todosOsBotoes = opcoesEl.querySelectorAll(".btn-opcao");

    // Desabilita todos os botões para evitar cliques repetidos
    todosOsBotoes.forEach((b) => (b.style.pointerEvents = "none"));

    if (escolha === correta) {
        // ACERTOU!
        botaoClicado.classList.add("correta");

        // Calcula pontos com base no tipo
        const pontos = tipo === "emocoes" ? 10 : 15;
        pontuacaoAtual += pontos;

        // Atualiza o placar no cabeçalho
        const pontosExibidos = document.getElementById("pontos-exibidos");
        if (pontosExibidos) {
            pontosExibidos.textContent = pontuacaoAtual;
        }

        feedbackEl.textContent = "Parabéns! Você acertou! +" + pontos + " pontos";
        feedbackEl.className = "jogo-feedback msg-sucesso";
    } else {
        // ERROU
        botaoClicado.classList.add("errada");
        // Mostra qual era a correta
        todosOsBotoes[correta].classList.add("correta");

        feedbackEl.textContent = "Quase lá! A resposta certa era: " + todosOsBotoes[correta].textContent;
        feedbackEl.className = "jogo-feedback msg-erro";
    }

    feedbackEl.style.display = "block";
}

function fecharAtividade() {
    const painel = document.getElementById("painel-jogo");
    if (painel) {
        painel.style.display = "none";
    }
}

// --------------------------------------------------------------------------
// 7. VÍDEOS — Placeholder (mostra mensagem na tela)
// --------------------------------------------------------------------------
function abrirVideo(nome) {
    const msgEl = document.getElementById("mensagem-video");
    if (!msgEl) return;

    const nomes = {
        relaxar: "Música para Relaxar",
        cores: "Aprendendo as Cores",
        animais: "Conhecendo os Animais"
    };

    msgEl.textContent = "O vídeo \"" + (nomes[nome] || nome) + "\" será adicionado em breve! Fique ligado(a)!";
    msgEl.style.display = "block";
    msgEl.scrollIntoView({ behavior: "smooth", block: "center" });
}

// --------------------------------------------------------------------------
// 8. PERFIL DA CRIANÇA — Salvar dados localmente
// --------------------------------------------------------------------------
const formPerfil = document.getElementById("form-perfil-crianca");
if (formPerfil) {
    // Ao carregar a página, recupera os dados salvos anteriormente
    const perfilSalvo = localStorage.getItem("perfilCrianca");
    if (perfilSalvo) {
        const dados = JSON.parse(perfilSalvo);

        // Preenche os campos com os dados salvos
        const campoNome = document.getElementById("perfil-nome");
        const campoIdade = document.getElementById("perfil-idade");
        const campoInteresses = document.getElementById("perfil-interesses");

        if (campoNome && dados.nome) campoNome.value = dados.nome;
        if (campoIdade && dados.idade) campoIdade.value = dados.idade;
        if (campoInteresses && dados.interesses) campoInteresses.value = dados.interesses;

        // Marca o avatar salvo
        if (dados.avatar) {
            const radios = document.querySelectorAll('input[name="avatar"]');
            radios.forEach((radio) => {
                if (radio.value === dados.avatar) radio.checked = true;
            });
        }

        // Atualiza o cabeçalho com o nome e avatar salvos
        const nomeExibido = document.getElementById("nome-exibido");
        const avatarExibido = document.getElementById("avatar-exibido");
        if (nomeExibido && dados.nome) nomeExibido.textContent = dados.nome;
        if (avatarExibido && dados.avatar) avatarExibido.textContent = dados.avatar;
    }

    // Ao enviar o formulário, salva os dados no navegador
    formPerfil.addEventListener("submit", (evento) => {
        evento.preventDefault();

        const nome = document.getElementById("perfil-nome").value.trim();
        const idade = document.getElementById("perfil-idade").value.trim();
        const interesses = document.getElementById("perfil-interesses").value.trim();
        const avatar = document.querySelector('input[name="avatar"]:checked').value;

        // Salva no localStorage (memória do navegador)
        const dadosPerfil = { nome, idade, interesses, avatar };
        localStorage.setItem("perfilCrianca", JSON.stringify(dadosPerfil));

        // Atualiza o cabeçalho imediatamente
        const nomeExibido = document.getElementById("nome-exibido");
        const avatarExibido = document.getElementById("avatar-exibido");
        if (nomeExibido && nome) nomeExibido.textContent = nome;
        if (avatarExibido) avatarExibido.textContent = avatar;

        // Mostra mensagem verde de sucesso
        const msgEl = document.getElementById("mensagem-perfil");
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
