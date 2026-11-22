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
