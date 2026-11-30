// ==========================================================================
// PROJETO NIC — LÓGICA DO PAINEL DO RESPONSÁVEL
// Integra as rotas: /usuario, /crianca, /progresso, /questionario,
// /recompensa, /atividade e /educacional.
// ==========================================================================

const API_BASE = "http://127.0.0.1:8000";

const estadoPainel = {
    usuarioLogado: JSON.parse(localStorage.getItem("usuarioLogado") || "null"),
    usuarios: [],
    criancas: [],
    progressos: [],
    questionarios: [],
    recompensas: [],
    educacionais: []
};

// --------------------------------------------------------------------------
// UTILITÁRIOS DE REDE E INTERFACE
// --------------------------------------------------------------------------
async function apiRequest(caminho, opcoes = {}) {
    const token = sessionStorage.getItem("tokenResp");
    const config = {
        ...opcoes,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(opcoes.headers || {})
        }
    };

    const resposta = await fetch(`${API_BASE}${caminho}`, config);

    // Modo responsável vencido ou ausente: pede a senha de novo
    if (resposta.status === 401 || resposta.status === 403) {
        sessionStorage.removeItem("tokenResp");
        mostrarPortaoSenha("Por segurança, digite a senha do responsável novamente.");
        throw new Error("Modo responsável bloqueado.");
    }

    const texto = await resposta.text();
    let dados = null;
    if (texto) {
        try {
            dados = JSON.parse(texto);
        } catch {
            dados = { detail: texto };
        }
    }

    if (!resposta.ok) {
        const mensagemErro = dados?.detail || `Erro na requisição (${resposta.status}).`;
        throw new Error(typeof mensagemErro === "string" ? mensagemErro : JSON.stringify(mensagemErro));
    }

    return dados;
}

function mostrarStatusApi(online, mensagem = "") {
    const banner = document.getElementById("banner-status-api");
    const textoEl = document.getElementById("texto-status-api");
    if (!banner || !textoEl) return;

    if (online) {
        banner.style.display = "none";
    } else {
        textoEl.textContent = mensagem || "Servidor offline. Inicie o backend FastAPI na porta 8000 para salvar e carregar dados.";
        banner.style.display = "flex";
    }
}

function escaparHtml(valor) {
    return String(valor ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function valorOuNull(valor) {
    const limpo = typeof valor === "string" ? valor.trim() : valor;
    return limpo === "" || limpo === undefined ? null : limpo;
}

function nomeCriancaPorId(id) {
    const c = estadoPainel.criancas.find((item) => item.id === id);
    return c ? c.nome : `Criança #${id}`;
}

function nomeResponsavelPorId(id) {
    const u = estadoPainel.usuarios.find((item) => item.id === id);
    return u ? u.nome : `Responsável #${id}`;
}

function nomeRecompensaPorId(id) {
    const r = estadoPainel.recompensas.find((item) => item.id === id);
    return r ? r.nome : `Recompensa #${id}`;
}

function criarElemento(tag, classe, html = "") {
    const el = document.createElement(tag);
    if (classe) el.className = classe;
    if (html) el.innerHTML = html;
    return el;
}

function popularSelect(selectId, itens, textoVazio, rotuloFn, valorSelecionado = "") {
    const select = document.getElementById(selectId);
    if (!select) return;

    const valorAtual = valorSelecionado !== "" ? String(valorSelecionado) : select.value;
    select.innerHTML = `<option value="">${escaparHtml(textoVazio)}</option>`;

    itens.forEach((item) => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = rotuloFn(item);
        select.appendChild(option);
    });

    if (valorAtual && itens.some((i) => String(i.id) === valorAtual)) {
        select.value = valorAtual;
    } else if (itens.length > 0 && select.required) {
        select.value = String(itens[0].id);
    }
}

// --------------------------------------------------------------------------
// CARREGAMENTO GLOBAL DE TODAS AS ROTAS
// --------------------------------------------------------------------------
async function carregarTodosOsDados() {
    try {
        const [
            usuarios,
            criancas,
            progressos,
            questionarios,
            recompensas,
            educacionais
        ] = await Promise.all([
            apiRequest("/usuario/listar"),
            apiRequest("/crianca/"),
            apiRequest("/progresso/listar"),
            apiRequest("/questionario/listar"),
            apiRequest("/recompensa/listar"),
            apiRequest("/educacional/")
        ]);

        estadoPainel.usuarios = usuarios || [];
        estadoPainel.criancas = criancas || [];
        estadoPainel.progressos = progressos || [];
        estadoPainel.questionarios = questionarios || [];
        estadoPainel.recompensas = recompensas || [];
        estadoPainel.educacionais = educacionais || [];

        mostrarStatusApi(true);
        atualizarInterfaceCompleta();
    } catch (erro){
    // Painel bloqueado: não é problema de conexão, a tela de senha já está aberta
        if (!sessionStorage.getItem("tokenResp")) return;
        mostrarStatusApi(false, "Não foi possível conectar ao servidor backend (http://127.0.0.1:8000).");
        atualizarInterfaceCompleta();
    }
}

function atualizarInterfaceCompleta() {
    atualizarCabecalhoEKpis();
    atualizarSelects();
    renderizarCriancas();
    renderizarProgressos();
    carregarNiveisDaCrianca();
    renderizarQuestionarios();
    renderizarRecompensas();
    renderizarEducacionais();
    preencherContaAtiva();

    if (window.lucide) {
        lucide.createIcons();
    }
}

function atualizarCabecalhoEKpis() {
    const saudacao = document.getElementById("saudacao-responsavel");
    if (saudacao && estadoPainel.usuarioLogado?.nome) {
        saudacao.textContent = `Olá, ${estadoPainel.usuarioLogado.nome} — Acompanhamento pedagógico e sensorial`;
    }

    const totalAtividades = estadoPainel.progressos.reduce((acc, p) => acc + (p.atividadesRealizadas || 0), 0);
    const totalPontos = estadoPainel.progressos.reduce((acc, p) => acc + (p.totalPontos || 0), 0);

    document.getElementById("kpi-criancas").textContent = estadoPainel.criancas.length;
    document.getElementById("kpi-atividades").textContent = totalAtividades;
    document.getElementById("kpi-pontos").textContent = totalPontos;
    document.getElementById("kpi-questionarios").textContent = estadoPainel.questionarios.length;
}

function atualizarSelects() {
    const respPadrao = estadoPainel.usuarioLogado?.id || "";
    popularSelect("crianca-responsavel", estadoPainel.usuarios, "Selecione um responsável...", (u) => `${u.nome} (${u.email})`, respPadrao);
    popularSelect("progresso-crianca", estadoPainel.criancas, "Selecione uma criança...", (c) => `${c.nome} (${c.idade} anos)`);
    popularSelect("niveis-crianca", estadoPainel.criancas, "Selecione uma criança...", (c) => c.nome);
    popularSelect("recompensa-crianca", estadoPainel.criancas, "Selecione uma criança...", (c) => c.nome);
    popularSelect("educ-crianca", estadoPainel.criancas, "Selecione uma criança...", (c) => c.nome);
    popularSelect("quest-crianca", estadoPainel.criancas, "Selecione uma criança...", (c) => c.nome);
    popularSelect("conta-selecionar", estadoPainel.usuarios, "Selecione uma conta...", (u) => `${u.nome} (${u.email})`, respPadrao);
}

// --------------------------------------------------------------------------
// 1. CRIANÇAS (/crianca)
// --------------------------------------------------------------------------
function renderizarCriancas() {
    const container = document.getElementById("lista-criancas");
    container.innerHTML = "";

    if (estadoPainel.criancas.length === 0) {
        container.innerHTML = '<div class="estado-vazio">Nenhuma criança cadastrada ainda.</div>';
        return;
    }

    estadoPainel.criancas.forEach((c) => {
        const card = criarElemento("div", "item-registro", `
            <div class="item-registro-topo">
                <div>
                    <h3>${escaparHtml(c.nome)}</h3>
                    <p>${c.idade} anos${c.genero ? " • " + escaparHtml(c.genero) : ""} • Resp.: ${escaparHtml(nomeResponsavelPorId(c.responsavel_id))}</p>
                </div>
                <div class="acoes-item">
                    <button type="button" class="btn-acao-mini" data-editar-crianca="${c.id}">
                        <i data-lucide="pencil" aria-hidden="true"></i> Editar
                    </button>
                    <button type="button" class="btn-acao-mini excluir" data-deletar-crianca="${c.id}">
                        <i data-lucide="trash-2" aria-hidden="true"></i> Excluir
                    </button>
                </div>
            </div>
        `);
        container.appendChild(card);
    });

    container.querySelectorAll("[data-editar-crianca]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const c = estadoPainel.criancas.find((item) => item.id === Number(btn.dataset.editarCrianca));
            if (!c) return;
            document.getElementById("crianca-id-edit").value = c.id;
            document.getElementById("crianca-nome").value = c.nome;
            document.getElementById("crianca-idade").value = c.idade;
            document.getElementById("crianca-genero").value = c.genero || "";
            document.getElementById("crianca-nascimento").value = c.data_nascimento || "";
            document.getElementById("crianca-responsavel").value = c.responsavel_id || "";
            document.getElementById("titulo-form-crianca").textContent = `Editando ${c.nome}`;
            document.getElementById("btn-cancelar-crianca").style.display = "inline-flex";
        });
    });

    container.querySelectorAll("[data-deletar-crianca]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiRequest(`/crianca/deletar/${btn.dataset.deletarCrianca}`, { method: "DELETE" });
                exibirMensagem("Criança removida com sucesso.", "sucesso");
                await carregarTodosOsDados();
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
            }
        });
    });
}

function resetarFormCrianca() {
    document.getElementById("form-crianca").reset();
    document.getElementById("crianca-id-edit").value = "";
    document.getElementById("titulo-form-crianca").textContent = "Cadastrar Criança";
    document.getElementById("btn-cancelar-crianca").style.display = "none";
    atualizarSelects();
}

document.getElementById("btn-cancelar-crianca")?.addEventListener("click", resetarFormCrianca);

document.getElementById("form-crianca")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById("crianca-id-edit").value;
    const payload = {
        nome: document.getElementById("crianca-nome").value.trim(),
        idade: Number(document.getElementById("crianca-idade").value),
        genero: valorOuNull(document.getElementById("crianca-genero").value),
        data_nascimento: valorOuNull(document.getElementById("crianca-nascimento").value),
        responsavel_id: Number(document.getElementById("crianca-responsavel").value)
    };

    try {
        if (idEdit) {
            await apiRequest(`/crianca/atualizar/${idEdit}`, { method: "PUT", body: JSON.stringify(payload) });
            exibirMensagem("Dados da criança atualizados!", "sucesso");
        } else {
            await apiRequest("/crianca/", { method: "POST", body: JSON.stringify(payload) });
            exibirMensagem("Criança cadastrada com sucesso!", "sucesso");
        }
        resetarFormCrianca();
        await carregarTodosOsDados();
    } catch (erro) {
        exibirMensagem(erro.message, "erro");
    }
});

// --------------------------------------------------------------------------
// 2. PROGRESSO (/progresso)
// --------------------------------------------------------------------------
function renderizarProgressos() {
    const container = document.getElementById("lista-progresso");
    container.innerHTML = "";

    if (estadoPainel.progressos.length === 0) {
        container.innerHTML = '<div class="estado-vazio">Nenhum progresso registrado ainda.</div>';
        return;
    }

    estadoPainel.progressos.forEach((p) => {
        const card = criarElemento("div", "item-registro", `
            <div class="item-registro-topo">
                <div>
                    <h3>${escaparHtml(nomeCriancaPorId(p.crianca_id))}</h3>
                    <div class="badges-lista" style="margin-top: 0.35rem;">
                        <span class="badge-info badge-verde">${p.atividadesRealizadas} atividades</span>
                        <span class="badge-info badge-ambar">${p.totalPontos} pontos</span>
                        <span class="badge-info">${p.recompensasResgatadas} recompensas</span>
                    </div>
                </div>
                <div class="acoes-item">
                    <button type="button" class="btn-acao-mini" data-editar-progresso="${p.id}">
                        <i data-lucide="pencil" aria-hidden="true"></i> Editar
                    </button>
                    <button type="button" class="btn-acao-mini excluir" data-deletar-progresso="${p.id}">
                        <i data-lucide="trash-2" aria-hidden="true"></i> Excluir
                    </button>
                </div>
            </div>
        `);
        container.appendChild(card);
    });

    container.querySelectorAll("[data-editar-progresso]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const p = estadoPainel.progressos.find((item) => item.id === Number(btn.dataset.editarProgresso));
            if (!p) return;
            document.getElementById("progresso-id-edit").value = p.id;
            document.getElementById("progresso-crianca").value = p.crianca_id;
            document.getElementById("progresso-atividades").value = p.atividadesRealizadas;
            document.getElementById("progresso-pontos").value = p.totalPontos;
            document.getElementById("progresso-recompensas").value = p.recompensasResgatadas;
            document.getElementById("titulo-form-progresso").textContent = "Editando Progresso";
            document.getElementById("btn-cancelar-progresso").style.display = "inline-flex";
        });
    });

    container.querySelectorAll("[data-deletar-progresso]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiRequest(`/progresso/deletar/${btn.dataset.deletarProgresso}`, { method: "DELETE" });
                exibirMensagem("Registro de progresso excluído.", "sucesso");
                await carregarTodosOsDados();
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
            }
        });
    });
}

function resetarFormProgresso() {
    document.getElementById("form-progresso").reset();
    document.getElementById("progresso-id-edit").value = "";
    document.getElementById("titulo-form-progresso").textContent = "Registrar Progresso";
    document.getElementById("btn-cancelar-progresso").style.display = "none";
    atualizarSelects();
}

document.getElementById("btn-cancelar-progresso")?.addEventListener("click", resetarFormProgresso);

document.getElementById("form-progresso")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById("progresso-id-edit").value;
    const payload = {
        crianca_id: Number(document.getElementById("progresso-crianca").value),
        atividadesRealizadas: Number(document.getElementById("progresso-atividades").value),
        totalPontos: Number(document.getElementById("progresso-pontos").value),
        recompensasResgatadas: Number(document.getElementById("progresso-recompensas").value)
    };

    try {
        if (idEdit) {
            await apiRequest(`/progresso/atualizar/${idEdit}`, { method: "PUT", body: JSON.stringify(payload) });
            exibirMensagem("Progresso atualizado com sucesso!", "sucesso");
        } else {
            await apiRequest("/progresso/", { method: "POST", body: JSON.stringify(payload) });
            exibirMensagem("Progresso registrado com sucesso!", "sucesso");
        }
        resetarFormProgresso();
        await carregarTodosOsDados();
    } catch (erro) {
        exibirMensagem(erro.message, "erro");
    }
});

// --------------------------------------------------------------------------
// 2B. CONTROLE DE NÍVEIS (/crianca/{id}/estado e /crianca/{id}/niveis/{nivel})
// --------------------------------------------------------------------------
async function carregarNiveisDaCrianca() {
    const select = document.getElementById("niveis-crianca");
    const container = document.getElementById("lista-niveis");
    if (!select || !container) return;

    const criancaId = select.value;
    if (!criancaId) {
        container.innerHTML = '<div class="estado-vazio">Cadastre uma criança para controlar os níveis.</div>';
        document.getElementById("sugestoes-bonus").innerHTML = "";
        document.getElementById("registro-pontos").innerHTML = "";
        return;
    }

    try {
        const estado = await apiRequest(`/crianca/${criancaId}/estado`);
        // Se o responsável trocou de criança enquanto carregava, ignora esta resposta
        if (criancaId !== select.value) return;
        renderizarNiveis(estado);
    } catch (erro) {
        container.innerHTML = '<div class="estado-vazio">Não foi possível carregar os níveis.</div>';
    }

    carregarRegistroDePontos(criancaId);
}

// Últimos acertos da criança: pontos base, bônus e pontos finais
async function carregarRegistroDePontos(criancaId) {
    const container = document.getElementById("registro-pontos");
    if (!container) return;

    try {
        const registros = await apiRequest(`/crianca/${criancaId}/registro-pontos`);
        if (criancaId !== document.getElementById("niveis-crianca").value) return;

        container.innerHTML = "";
        if (registros.length === 0) {
            container.innerHTML = '<div class="estado-vazio">Ainda não há acertos registrados.</div>';
            return;
        }

        registros.forEach((r) => {
            const data = new Date(r.data).toLocaleString("pt-BR", {
                day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit"
            });
            const detalhe = r.bonus_percentual > 0
                ? `${r.pontos_base} pts + ${r.bonus_percentual}% de bônus = ${r.pontos_finais} pts`
                : `${r.pontos_finais} pts`;
            container.appendChild(criarElemento("div", "item-registro", `
                <p style="margin: 0;"><strong>${data} — Nível ${r.nivel}:</strong> ${detalhe}</p>
            `));
        });
    } catch (erro) {
        container.innerHTML = '<div class="estado-vazio">Não foi possível carregar o registro.</div>';
    }
}

// Sugestões do questionário: o sistema só SUGERE, o responsável decide.
const sugestoesDispensadas = new Set();

function renderizarSugestoesBonus(estado) {
    const area = document.getElementById("sugestoes-bonus");
    if (!area) return;
    area.innerHTML = "";

    const criancaId = estado.crianca.id;
    if (sugestoesDispensadas.has(criancaId)) return;

    const questionario = estadoPainel.questionarios.find((q) => q.crianca_id === criancaId);
    if (!questionario || questionario.sabe_ler) return;

    // Níveis 4 e 5 (letras e palavras) ainda sem o bônus sugerido
    const niveisLeitura = estado.niveis.filter((n) => (n.nivel === 4 || n.nivel === 5) && n.bonus < 50);
    if (niveisLeitura.length === 0) return;

    const caixa = criarElemento("div", "item-registro", `
        <p style="margin: 0 0 0.6rem;">
            <strong>Sugestão:</strong> no questionário, "Sabe ler" não está marcado.
            Que tal dar <strong>+50% de pontos</strong> nos níveis de letras e palavras
            (${niveisLeitura.map((n) => "Nível " + n.nivel).join(" e ")})?
            Você decide: nada muda sem a sua confirmação.
        </p>
        <div style="display: flex; flex-wrap: wrap; gap: 0.6rem;">
            <button type="button" class="btn btn-resp-primario" id="btn-aplicar-sugestao">Aplicar sugestão</button>
            <button type="button" class="btn btn-resp-secundario" id="btn-dispensar-sugestao">Agora não</button>
        </div>
    `);
    caixa.style.marginTop = "1rem";
    area.appendChild(caixa);

    document.getElementById("btn-dispensar-sugestao").addEventListener("click", () => {
        sugestoesDispensadas.add(criancaId);
        area.innerHTML = "";
    });

    document.getElementById("btn-aplicar-sugestao").addEventListener("click", async () => {
        try {
            let novoEstado = estado;
            for (const n of niveisLeitura) {
                novoEstado = await apiRequest(`/crianca/${criancaId}/bonus/${n.nivel}`, {
                    method: "PUT",
                    body: JSON.stringify({ bonus: 50 })
                });
            }
            renderizarNiveis(novoEstado);
            exibirMensagem("Bônus de 50% aplicado nos níveis de leitura.", "sucesso");
        } catch (erro) {
            exibirMensagem(erro.message, "erro");
        }
    });
}

function criarCampoComRotulo(rotulo, select) {
    const bloco = document.createElement("div");
    const texto = document.createElement("span");
    texto.textContent = rotulo;
    texto.style.display = "block";
    texto.style.fontSize = "0.8rem";
    texto.style.fontWeight = "700";
    bloco.appendChild(texto);
    bloco.appendChild(select);
    return bloco;
}

function renderizarNiveis(estado) {
    const container = document.getElementById("lista-niveis");
    if (!container) return;
    container.innerHTML = "";

    renderizarSugestoesBonus(estado);

    estado.niveis.forEach((n) => {
        let situacao = "";
        let corBadge = "badge-verde";

        if (n.modo === "liberado") {
            situacao = "Liberado pelo responsável";
        } else if (n.modo === "bloqueado") {
            situacao = "Bloqueado pelo responsável";
            corBadge = "badge-ambar";
        } else if (n.liberado) {
            situacao = "Liberado por pontos";
        } else {
            situacao = "Faltam " + (n.pontos_minimos - estado.pontos) + " pontos";
            corBadge = "badge-ambar";
        }

        const valorAcerto = n.bonus > 0
            ? `Acerto vale ${n.pontos_acerto_final} pts (base ${n.pontos_acerto} + ${n.bonus}%)`
            : `Acerto vale ${n.pontos_acerto} pts`;

        const linha = criarElemento("div", "item-registro", `
            <div class="item-registro-topo">
                <div>
                    <h3>Nível ${n.nivel} — ${escaparHtml(n.titulo)}</h3>
                    <div class="badges-lista" style="margin-top: 0.35rem;">
                        <span class="badge-info ${corBadge}">${escaparHtml(situacao)}</span>
                        <span class="badge-info">${n.pontos_minimos} pts para liberar</span>
                        <span class="badge-info">Atenção exigida: ${escaparHtml(n.atencao)}</span>
                        <span class="badge-info">${escaparHtml(valorAcerto)}</span>
                    </div>
                </div>
                <div class="acoes-item"></div>
            </div>
        `);

        // Controle do nível: automático, liberado ou bloqueado
        const select = document.createElement("select");
        select.className = "campo-texto";
        select.style.minWidth = "14rem";
        select.setAttribute("aria-label", "Controle do nível " + n.nivel);

        [
            ["automatico", "Automático (por pontos)"],
            ["liberado", "Liberar mesmo sem pontos"],
            ["bloqueado", "Bloquear"]
        ].forEach(([valor, texto]) => {
            const opcao = document.createElement("option");
            opcao.value = valor;
            opcao.textContent = texto;
            select.appendChild(opcao);
        });
        select.value = n.modo;

        select.addEventListener("change", async () => {
            try {
                const novoEstado = await apiRequest(`/crianca/${estado.crianca.id}/niveis/${n.nivel}`, {
                    method: "PUT",
                    body: JSON.stringify({ modo: select.value })
                });
                renderizarNiveis(novoEstado);
                exibirMensagem(`Nível ${n.nivel}: configuração salva.`, "sucesso");
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
                carregarNiveisDaCrianca();
            }
        });

        // Bônus de pontos: 0, +25%, +50% ou +100% (só soma, nunca tira)
        const selectBonus = document.createElement("select");
        selectBonus.className = "campo-texto";
        selectBonus.style.minWidth = "10rem";
        selectBonus.setAttribute("aria-label", "Bônus de pontos do nível " + n.nivel);

        [
            [0, "Sem bônus"],
            [25, "+25% de pontos"],
            [50, "+50% de pontos"],
            [100, "+100% (dobro)"]
        ].forEach(([valor, texto]) => {
            const opcao = document.createElement("option");
            opcao.value = valor;
            opcao.textContent = texto;
            selectBonus.appendChild(opcao);
        });
        selectBonus.value = String(n.bonus);

        selectBonus.addEventListener("change", async () => {
            try {
                const novoEstado = await apiRequest(`/crianca/${estado.crianca.id}/bonus/${n.nivel}`, {
                    method: "PUT",
                    body: JSON.stringify({ bonus: Number(selectBonus.value) })
                });
                renderizarNiveis(novoEstado);
                exibirMensagem(`Nível ${n.nivel}: bônus salvo.`, "sucesso");
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
                carregarNiveisDaCrianca();
            }
        });

        const acoes = linha.querySelector(".acoes-item");
        acoes.appendChild(criarCampoComRotulo("Acesso", select));
        acoes.appendChild(criarCampoComRotulo("Bônus de pontos", selectBonus));
        container.appendChild(linha);
    });
}

document.getElementById("niveis-crianca")?.addEventListener("change", carregarNiveisDaCrianca);

// --------------------------------------------------------------------------
// REINICIAR PONTOS/ATIVIDADES OU NÍVEIS (tela própria, sem janelinha do navegador)
// --------------------------------------------------------------------------
function abrirModalReinicio() {
    document.getElementById("modal-reinicio").style.display = "flex";
}

function fecharModalReinicio() {
    document.getElementById("modal-reinicio").style.display = "none";
}

function reiniciarDaCrianca(acao, titulo, textoConfirmacao, textoSucesso) {
    const select = document.getElementById("niveis-crianca");
    const criancaId = select?.value;
    if (!criancaId) {
        exibirMensagem("Escolha uma criança primeiro.", "erro");
        return;
    }

    const nomeCrianca = select.options[select.selectedIndex].text;
    const botaoConfirmar = document.getElementById("reinicio-confirmar");

    // Mostra a pergunta
    document.getElementById("reinicio-titulo").textContent = titulo;
    document.getElementById("reinicio-texto").textContent = textoConfirmacao;
    document.getElementById("reinicio-crianca").textContent = "Criança: " + nomeCrianca;
    document.getElementById("reinicio-pergunta").style.display = "flex";
    document.getElementById("reinicio-sucesso").style.display = "none";
    botaoConfirmar.disabled = false;
    abrirModalReinicio();
    botaoConfirmar.focus();

    // O que acontece ao confirmar
    botaoConfirmar.onclick = async () => {
        botaoConfirmar.disabled = true;
        try {
            const novoEstado = await apiRequest(`/crianca/${criancaId}/${acao}`, { method: "POST" });
            renderizarNiveis(novoEstado);

            // Troca a pergunta pela tela de "Reiniciado!"
            document.getElementById("reinicio-sucesso-texto").textContent = textoSucesso;
            document.getElementById("reinicio-pergunta").style.display = "none";
            document.getElementById("reinicio-sucesso").style.display = "flex";
            document.getElementById("reinicio-ok").focus();

            await carregarTodosOsDados();
        } catch (erro) {
            fecharModalReinicio();
            exibirMensagem(erro.message, "erro");
        }
    };
}

document.getElementById("reinicio-cancelar")?.addEventListener("click", fecharModalReinicio);
document.getElementById("reinicio-ok")?.addEventListener("click", fecharModalReinicio);

// Tecla Esc fecha a tela
document.addEventListener("keydown", (evento) => {
    if (evento.key === "Escape") fecharModalReinicio();
});

document.getElementById("btn-reiniciar-atividades")?.addEventListener("click", () => {
    reiniciarDaCrianca(
        "reiniciar-atividades",
        "Reiniciar pontos e atividades?",
        "Os pontos e as atividades realizadas voltarão a zero. Os bloqueios e liberações de nível serão mantidos.",
        "Os pontos e as atividades realizadas voltaram a zero."
    );
});

document.getElementById("btn-reiniciar-niveis")?.addEventListener("click", () => {
    reiniciarDaCrianca(
        "reiniciar-niveis",
        "Reiniciar os níveis?",
        "Todos os níveis voltarão ao modo Automático (por pontos). Os pontos da criança serão mantidos.",
        "Todos os níveis voltaram ao modo automático."
    );
});
// --------------------------------------------------------------------------
// 3. QUESTIONÁRIO SENSORIAL (/questionario)
// --------------------------------------------------------------------------
function renderizarQuestionarios() {
    const container = document.getElementById("lista-questionarios");
    container.innerHTML = "";

    if (estadoPainel.questionarios.length === 0) {
        container.innerHTML = '<div class="estado-vazio">Nenhum questionário sensorial preenchido ainda.</div>';
        return;
    }

    estadoPainel.questionarios.forEach((q) => {
        const tags = [
            q.nivel_suporte ? `<span class="badge-info">${escaparHtml(q.nivel_suporte)}</span>` : "",
            q.fala ? '<span class="badge-info badge-verde">Fala</span>' : "",
            q.escreve ? '<span class="badge-info badge-verde">Escreve</span>' : "",
            q.sabe_ler ? '<span class="badge-info badge-verde">Sabe ler</span>' : "",
            q.reativo ? '<span class="badge-info badge-coral">Reativo</span>' : ""
        ].filter(Boolean).join("");

        const card = criarElemento("div", "item-registro", `
            <div class="item-registro-topo">
                <div>
                    <h3>${escaparHtml(nomeCriancaPorId(q.crianca_id))}</h3>
                    <div class="badges-lista" style="margin: 0.35rem 0;">${tags}</div>
                </div>
                <div class="acoes-item">
                    <button type="button" class="btn-acao-mini" data-editar-quest="${q.id}">
                        <i data-lucide="pencil" aria-hidden="true"></i> Editar
                    </button>
                    <button type="button" class="btn-acao-mini excluir" data-deletar-quest="${q.id}">
                        <i data-lucide="trash-2" aria-hidden="true"></i> Excluir
                    </button>
                </div>
            </div>
            ${q.preferencias ? `<p><strong>Preferências:</strong> ${escaparHtml(q.preferencias)}</p>` : ""}
            ${q.hipersensibilidade ? `<p><strong>Hipersensibilidade:</strong> ${escaparHtml(q.hipersensibilidade)}</p>` : ""}
            ${q.hiposensibilidade ? `<p><strong>Hiposensibilidade:</strong> ${escaparHtml(q.hiposensibilidade)}</p>` : ""}
        `);
        container.appendChild(card);
    });

    container.querySelectorAll("[data-editar-quest]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const q = estadoPainel.questionarios.find((item) => item.id === Number(btn.dataset.editarQuest));
            if (!q) return;
            document.getElementById("quest-id-edit").value = q.id;
            document.getElementById("quest-crianca").value = q.crianca_id || "";
            document.getElementById("quest-nivel").value = q.nivel_suporte || "";
            document.getElementById("quest-fala").checked = Boolean(q.fala);
            document.getElementById("quest-escreve").checked = Boolean(q.escreve);
            document.getElementById("quest-ler").checked = Boolean(q.sabe_ler);
            document.getElementById("quest-reativo").checked = Boolean(q.reativo);
            document.getElementById("quest-preferencias").value = q.preferencias || "";
            document.getElementById("quest-hiper").value = q.hipersensibilidade || "";
            document.getElementById("quest-hipo").value = q.hiposensibilidade || "";
            document.getElementById("titulo-form-questionario").textContent = `Editando: ${nomeCriancaPorId(q.crianca_id)}`;
            document.getElementById("btn-cancelar-quest").style.display = "inline-flex";
        });
    });

    container.querySelectorAll("[data-deletar-quest]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiRequest(`/questionario/deletar/${btn.dataset.deletarQuest}`, { method: "DELETE" });
                exibirMensagem("Questionário excluído.", "sucesso");
                await carregarTodosOsDados();
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
            }
        });
    });
}

function resetarFormQuest() {
    document.getElementById("form-questionario").reset();
    document.getElementById("quest-id-edit").value = "";
    document.getElementById("titulo-form-questionario").textContent = "Mapeamento Sensorial";
    document.getElementById("btn-cancelar-quest").style.display = "none";
}

document.getElementById("btn-cancelar-quest")?.addEventListener("click", resetarFormQuest);

document.getElementById("form-questionario")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById("quest-id-edit").value;
    const payload = {
        crianca_id: Number(document.getElementById("quest-crianca").value),
        nivel_suporte: valorOuNull(document.getElementById("quest-nivel").value),
        fala: document.getElementById("quest-fala").checked,
        escreve: document.getElementById("quest-escreve").checked,
        sabe_ler: document.getElementById("quest-ler").checked,
        reativo: document.getElementById("quest-reativo").checked,
        preferencias: valorOuNull(document.getElementById("quest-preferencias").value),
        hipersensibilidade: valorOuNull(document.getElementById("quest-hiper").value),
        hiposensibilidade: valorOuNull(document.getElementById("quest-hipo").value)
    };

    try {
        if (idEdit) {
            await apiRequest(`/questionario/atualizar/${idEdit}`, { method: "PUT", body: JSON.stringify(payload) });
            exibirMensagem("Questionário atualizado com sucesso!", "sucesso");
        } else {
            await apiRequest("/questionario/", { method: "POST", body: JSON.stringify(payload) });
            exibirMensagem("Questionário salvo com sucesso!", "sucesso");
        }
        resetarFormQuest();
        await carregarTodosOsDados();
    } catch (erro) {
        exibirMensagem(erro.message, "erro");
    }
});

// --------------------------------------------------------------------------
// 4. RECOMPENSAS (/recompensa)
// Três situações: disponível (acumulando pontos), conquistada (pontos atingidos)
// e entregue (o responsável confirmou a entrega).
// --------------------------------------------------------------------------
function renderizarRecompensas() {
    const container = document.getElementById("lista-recompensas");
    container.innerHTML = "";

    if (estadoPainel.recompensas.length === 0) {
        container.innerHTML = '<div class="estado-vazio">Nenhuma recompensa cadastrada ainda.</div>';
        return;
    }

    estadoPainel.recompensas.forEach((r) => {
        const progresso = estadoPainel.progressos.find((p) => p.crianca_id === r.crianca_id);
        const pontosAtuais = progresso ? (progresso.totalPontos || 0) : 0;

        let badgeSituacao = "";
        let botaoEntrega = "";
        if (r.status === "entregue") {
            badgeSituacao = '<span class="badge-info badge-verde">Entregue</span>';
        } else if (r.status === "conquistada") {
            badgeSituacao = '<span class="badge-info badge-ambar">Conquistada — aguardando entrega</span>';
            botaoEntrega = `
                <button type="button" class="btn-acao-mini" data-entregar-recompensa="${r.id}">
                    <i data-lucide="gift" aria-hidden="true"></i> Confirmar entrega
                </button>`;
        } else {
            const faltam = Math.max(r.pontos - pontosAtuais, 0);
            badgeSituacao = `<span class="badge-info">Disponível — faltam ${faltam} pts</span>`;
        }

        const descricao = r.descricao
            ? `<p style="margin: 0.4rem 0 0;">${escaparHtml(r.descricao)}</p>`
            : "";

        const card = criarElemento("div", "item-registro", `
            <div class="item-registro-topo">
                <div>
                    <h3>${escaparHtml(r.nome)}</h3>
                    ${descricao}
                    <div class="badges-lista" style="margin-top: 0.35rem;">
                        <span class="badge-info">${r.pontos} pts</span>
                        <span class="badge-info">${escaparHtml(nomeCriancaPorId(r.crianca_id))}</span>
                        ${badgeSituacao}
                    </div>
                </div>
                <div class="acoes-item">
                    ${botaoEntrega}
                    <button type="button" class="btn-acao-mini" data-editar-recompensa="${r.id}">
                        <i data-lucide="pencil" aria-hidden="true"></i> Editar
                    </button>
                    <button type="button" class="btn-acao-mini excluir" data-deletar-recompensa="${r.id}">
                        <i data-lucide="trash-2" aria-hidden="true"></i> Excluir
                    </button>
                </div>
            </div>
        `);
        container.appendChild(card);
    });

    container.querySelectorAll("[data-entregar-recompensa]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            btn.disabled = true;
            try {
                await apiRequest(`/recompensa/${btn.dataset.entregarRecompensa}/entregar`, { method: "POST" });
                exibirMensagem("Entrega confirmada!", "sucesso");
                await carregarTodosOsDados();
            } catch (erro) {
                btn.disabled = false;
                exibirMensagem(erro.message, "erro");
            }
        });
    });

    container.querySelectorAll("[data-editar-recompensa]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const r = estadoPainel.recompensas.find((item) => item.id === Number(btn.dataset.editarRecompensa));
            if (!r) return;
            document.getElementById("recompensa-id-edit").value = r.id;
            document.getElementById("recompensa-nome").value = r.nome;
            document.getElementById("recompensa-descricao").value = r.descricao || "";
            document.getElementById("recompensa-pontos").value = r.pontos;
            document.getElementById("recompensa-crianca").value = r.crianca_id || "";
            document.getElementById("titulo-form-recompensa").textContent = "Editando Recompensa";
            document.getElementById("btn-cancelar-recompensa").style.display = "inline-flex";
        });
    });

    container.querySelectorAll("[data-deletar-recompensa]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiRequest(`/recompensa/deletar/${btn.dataset.deletarRecompensa}`, { method: "DELETE" });
                exibirMensagem("Recompensa removida.", "sucesso");
                await carregarTodosOsDados();
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
            }
        });
    });
}

function resetarFormRecompensa() {
    document.getElementById("form-recompensa").reset();
    document.getElementById("recompensa-id-edit").value = "";
    document.getElementById("titulo-form-recompensa").textContent = "Nova Recompensa";
    document.getElementById("btn-cancelar-recompensa").style.display = "none";
}

document.getElementById("btn-cancelar-recompensa")?.addEventListener("click", resetarFormRecompensa);

document.getElementById("form-recompensa")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById("recompensa-id-edit").value;
    const criancaId = document.getElementById("recompensa-crianca").value;
    const payload = {
        nome: document.getElementById("recompensa-nome").value.trim(),
        descricao: valorOuNull(document.getElementById("recompensa-descricao").value),
        pontos: Number(document.getElementById("recompensa-pontos").value),
        crianca_id: Number(criancaId)
    };

    try {
        if (idEdit) {
            await apiRequest(`/recompensa/atualizar/${idEdit}`, { method: "PUT", body: JSON.stringify(payload) });
            exibirMensagem("Recompensa atualizada!", "sucesso");
        } else {
            await apiRequest("/recompensa/", { method: "POST", body: JSON.stringify(payload) });
            exibirMensagem("Recompensa cadastrada!", "sucesso");
        }
        resetarFormRecompensa();
        await carregarTodosOsDados();
    } catch (erro) {
        exibirMensagem(erro.message, "erro");
    }
});

// --------------------------------------------------------------------------
// 5. SUPORTE ESCOLAR (/educacional)
// --------------------------------------------------------------------------
function renderizarEducacionais() {
    const container = document.getElementById("lista-educacionais");
    container.innerHTML = "";

    if (estadoPainel.educacionais.length === 0) {
        container.innerHTML = '<div class="estado-vazio">Nenhum educador ou escola vinculado ainda.</div>';
        return;
    }

    estadoPainel.educacionais.forEach((ed) => {
        const card = criarElemento("div", "item-registro", `
            <div class="item-registro-topo">
                <div>
                    <h3>${escaparHtml(ed.nome)}</h3>
                    <p>${escaparHtml(ed.escola || "Escola não informada")}${ed.nomeEscola ? " • " + escaparHtml(ed.nomeEscola) : ""}${ed.serie ? " • " + ed.serie + "º ano" : ""}</p>
                    <div class="badges-lista" style="margin-top: 0.35rem;">
                        <span class="badge-info badge-verde">${escaparHtml(nomeCriancaPorId(ed.crianca_id))}</span>
                        <span class="badge-info">${escaparHtml(ed.email)}</span>
                    </div>
                </div>
                <div class="acoes-item">
                    <button type="button" class="btn-acao-mini" data-editar-educ="${ed.id}">
                        <i data-lucide="pencil" aria-hidden="true"></i> Editar
                    </button>
                    <button type="button" class="btn-acao-mini excluir" data-deletar-educ="${ed.id}">
                        <i data-lucide="trash-2" aria-hidden="true"></i> Excluir
                    </button>
                </div>
            </div>
        `);
        container.appendChild(card);
    });

    container.querySelectorAll("[data-editar-educ]").forEach((btn) => {
        btn.addEventListener("click", () => {
            const ed = estadoPainel.educacionais.find((item) => item.id === Number(btn.dataset.editarEduc));
            if (!ed) return;
            document.getElementById("educ-id-edit").value = ed.id;
            document.getElementById("educ-nome").value = ed.nome;
            document.getElementById("educ-crianca").value = ed.crianca_id;
            document.getElementById("educ-escola").value = ed.escola || "";
            document.getElementById("educ-nome-escola").value = ed.nomeEscola || "";
            document.getElementById("educ-serie").value = ed.serie || "";
            document.getElementById("educ-email").value = ed.email;
            document.getElementById("educ-senha").value = ed.senha || "";
            document.getElementById("titulo-form-educacional").textContent = `Editando: ${ed.nome}`;
            document.getElementById("btn-cancelar-educ").style.display = "inline-flex";
        });
    });

    container.querySelectorAll("[data-deletar-educ]").forEach((btn) => {
        btn.addEventListener("click", async () => {
            try {
                await apiRequest(`/educacional/deletar/${btn.dataset.deletarEduc}`, { method: "DELETE" });
                exibirMensagem("Vínculo educacional removido.", "sucesso");
                await carregarTodosOsDados();
            } catch (erro) {
                exibirMensagem(erro.message, "erro");
            }
        });
    });
}

function resetarFormEduc() {
    document.getElementById("form-educacional").reset();
    document.getElementById("educ-id-edit").value = "";
    document.getElementById("titulo-form-educacional").textContent = "Vincular Educador / Escola";
    document.getElementById("btn-cancelar-educ").style.display = "none";
    atualizarSelects();
}

document.getElementById("btn-cancelar-educ")?.addEventListener("click", resetarFormEduc);

document.getElementById("form-educacional")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idEdit = document.getElementById("educ-id-edit").value;
    const serieVal = document.getElementById("educ-serie").value;
    const payload = {
        nome: document.getElementById("educ-nome").value.trim(),
        escola: valorOuNull(document.getElementById("educ-escola").value),
        serie: serieVal ? Number(serieVal) : null,
        email: document.getElementById("educ-email").value.trim(),
        senha: document.getElementById("educ-senha").value,
        nomeEscola: valorOuNull(document.getElementById("educ-nome-escola").value),
        crianca_id: Number(document.getElementById("educ-crianca").value)
    };

    try {
        if (idEdit) {
            await apiRequest(`/educacional/atualizar/${idEdit}`, { method: "PUT", body: JSON.stringify(payload) });
            exibirMensagem("Vínculo educacional atualizado!", "sucesso");
        } else {
            await apiRequest("/educacional/", { method: "POST", body: JSON.stringify(payload) });
            exibirMensagem("Educador vinculado com sucesso!", "sucesso");
        }
        resetarFormEduc();
        await carregarTodosOsDados();
    } catch (erro) {
        exibirMensagem(erro.message, "erro");
    }
});

// --------------------------------------------------------------------------
// 6. MINHA CONTA (/usuario)
// --------------------------------------------------------------------------
let senhaAtualConta = "";

function preencherContaAtiva() {
    const select = document.getElementById("conta-selecionar");
    if (!select || estadoPainel.usuarios.length === 0) return;

    const idAlvo = Number(select.value || estadoPainel.usuarioLogado?.id || estadoPainel.usuarios[0].id);
    const usuario = estadoPainel.usuarios.find((u) => u.id === idAlvo) || estadoPainel.usuarios[0];
    if (!usuario) return;

    select.value = String(usuario.id);
    senhaAtualConta = usuario.senha || "";
    document.getElementById("conta-nome").value = usuario.nome || "";
    document.getElementById("conta-email").value = usuario.email || "";
    document.getElementById("conta-telefone").value = usuario.telefone || "";
    document.getElementById("conta-idade").value = usuario.idade || "";
    document.getElementById("conta-cpf").value = usuario.cpf || "";
    document.getElementById("conta-cidade").value = usuario.cidade || "";
    document.getElementById("conta-estado").value = usuario.estado || "";
    document.getElementById("conta-cep").value = usuario.cep || "";
    document.getElementById("conta-pais").value = usuario.pais || "Brasil";
    document.getElementById("conta-senha").value = "";
}

document.getElementById("conta-selecionar")?.addEventListener("change", preencherContaAtiva);

document.getElementById("form-conta-resp")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const idUsuario = document.getElementById("conta-selecionar").value;
    if (!idUsuario) {
        exibirMensagem("Nenhum usuário encontrado no sistema.", "erro");
        return;
    }

    const novaSenha = document.getElementById("conta-senha").value.trim();
    const idadeVal = document.getElementById("conta-idade").value;
    const payload = {
        nome: document.getElementById("conta-nome").value.trim(),
        email: document.getElementById("conta-email").value.trim(),
        senha: novaSenha || senhaAtualConta,
        idade: idadeVal ? Number(idadeVal) : null,
        cidade: valorOuNull(document.getElementById("conta-cidade").value),
        estado: valorOuNull(document.getElementById("conta-estado").value),
        pais: valorOuNull(document.getElementById("conta-pais").value),
        cep: valorOuNull(document.getElementById("conta-cep").value),
        telefone: valorOuNull(document.getElementById("conta-telefone").value),
        cpf: valorOuNull(document.getElementById("conta-cpf").value)
    };

    try {
        const atualizado = await apiRequest(`/usuario/atualizar/${idUsuario}`, {
            method: "PUT",
            body: JSON.stringify(payload)
        });
        if (estadoPainel.usuarioLogado && Number(idUsuario) === estadoPainel.usuarioLogado.id) {
            estadoPainel.usuarioLogado = { id: atualizado.id, nome: atualizado.nome, email: atualizado.email };
            localStorage.setItem("usuarioLogado", JSON.stringify(estadoPainel.usuarioLogado));
        }
        exibirMensagem("Dados da conta atualizados com sucesso!", "sucesso");
        await carregarTodosOsDados();
    } catch (erro) {
        exibirMensagem(erro.message, "erro");
    }
});

// --------------------------------------------------------------------------
// AÇÕES DO TOPO E INICIALIZAÇÃO
// --------------------------------------------------------------------------
document.getElementById("btn-atualizar-tudo")?.addEventListener("click", carregarTodosOsDados);

document.getElementById("btn-sair-resp")?.addEventListener("click", () => {
    localStorage.removeItem("usuarioLogado");
    localStorage.removeItem("token");
    sessionStorage.removeItem("tokenResp");
    window.location.href = "login.html";
});

// --------------------------------------------------------------------------
// PORTÃO DE SENHA (modo responsável)
// --------------------------------------------------------------------------
function mostrarPortaoSenha(mensagem = "") {
    const portao = document.getElementById("portao-senha");
    if (!portao) return;
    document.body.classList.add("painel-bloqueado");
    portao.style.display = "flex";
    const aviso = document.getElementById("portao-mensagem");
    aviso.textContent = mensagem;
    aviso.style.display = mensagem ? "block" : "none";
    const campo = document.getElementById("portao-senha-campo");
    campo.value = "";
    campo.focus();
}

function esconderPortaoSenha() {
    document.body.classList.remove("painel-bloqueado");
    document.getElementById("portao-senha").style.display = "none";
}

function bloquearPainel() {
    sessionStorage.removeItem("tokenResp");
}

document.getElementById("form-portao-senha")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const botao = document.getElementById("portao-btn");
    const campo = document.getElementById("portao-senha-campo");
    const aviso = document.getElementById("portao-mensagem");
    botao.disabled = true;

    try {
        const resposta = await fetch(`${API_BASE}/usuario/modo-responsavel`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${localStorage.getItem("token") || ""}`
            },
            body: JSON.stringify({ senha: campo.value })
        });
        const dados = await resposta.json().catch(() => ({}));

        if (resposta.status === 401) {
            // O login em si venceu: volta para a tela de login
            localStorage.removeItem("token");
            localStorage.removeItem("usuarioLogado");
            window.location.href = "login.html";
            return;
        }
        if (!resposta.ok) {
            throw new Error(dados.detail || "Não foi possível entrar.");
        }

        sessionStorage.setItem("tokenResp", dados.token_responsavel);
        esconderPortaoSenha();
        await carregarTodosOsDados();
    } catch (erro) {
        const falhaRede = /fetch|Failed|Network/i.test(erro.message);
        aviso.textContent = falhaRede
            ? "Não foi possível conectar ao servidor. Verifique se o backend está ligado."
            : erro.message;
        aviso.style.display = "block";
        campo.value = "";
        campo.focus();
    } finally {
        botao.disabled = false;
    }
});

// Ao sair do painel (Perfis / Área da Criança) o modo responsável é trancado
document.querySelectorAll("a.btn-topo-resp").forEach((link) => {
    link.addEventListener("click", bloquearPainel);
});

// Botão "Voltar" do navegador não pode reabrir o painel sem senha
window.addEventListener("pageshow", (evento) => {
    if (evento.persisted && !sessionStorage.getItem("tokenResp")) {
        window.location.reload();
    }
});

// Início da página
if (!localStorage.getItem("token")) {
    window.location.href = "login.html";
} else if (sessionStorage.getItem("tokenResp")) {
    carregarTodosOsDados();
} else {
    mostrarPortaoSenha();
}