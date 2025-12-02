// VARIÁVEIS GLOBAIS E CONSTANTES
let usuarioAtual = null;
const RANKING_KEY = 'betSimRankingGeral'; 
const MIN_DEPOSIT = 10.00;
const WELCOME_BONUS = 25.00;
const MIN_WITHDRAW = 100; // Mínimo para saque
const MAX_ADDITIONAL_DEPOSIT = 1000; 

// SÍMBOLOS PARA O SLOT (Visual mais elegante)
const simbolos = ["7️⃣", "💎", "💰", "❌", "🤑"];

// --- FUNÇÕES DE PERSISTÊNCIA E RANKING ---

function carregarRankingGeral() {
    const dados = localStorage.getItem(RANKING_KEY);
    return dados ? JSON.parse(dados) : {}; 
}

function salvarRankingGeral(ranking) {
    localStorage.setItem(RANKING_KEY, JSON.stringify(ranking));
}

function salvarDados() {
    if (usuarioAtual) {
        let rankingGeral = carregarRankingGeral();
        rankingGeral[usuarioAtual.nome] = usuarioAtual;
        salvarRankingGeral(rankingGeral);
        exibirRanking(); 
    }
}

function exibirRanking() {
    const rankingDiv = document.getElementById('ranking-list');
    if (!rankingDiv) return; 
    
    rankingDiv.innerHTML = ''; 
    const rankingGeral = carregarRankingGeral();
    const jogadoresArray = Object.values(rankingGeral);
    jogadoresArray.sort((a, b) => b.saldo - a.saldo);

    jogadoresArray.slice(0, 10).forEach((jogador, index) => { 
        const item = document.createElement('div');
        item.classList.add('ranking-item');
        const isCurrent = jogador.nome === usuarioAtual.nome ? ' **(VOCÊ)**' : '';
        const position = index + 1;
        
        item.innerHTML = `
            <span>#${position}</span>
            <span class="ranking-nome">${jogador.nome}${isCurrent}</span>
            <span class="ranking-saldo">R$ ${jogador.saldo.toFixed(2)}</span>
        `;
        
        if (position <= 3) { item.classList.add('top-3'); }
        rankingDiv.appendChild(item);
    });
}

// --- FUNÇÕES DE INTERFACE E FLUXO ---

function alternarTelas(targetId) {
    ['login-screen', 'deposit-screen', 'game-screen'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.classList.add('hidden');
        }
    });
    const targetElement = document.getElementById(targetId);
    if (targetElement) {
        targetElement.classList.remove('hidden');
    }
}

function atualizarInterface() {
    if (document.getElementById('display-name')) {
        document.getElementById('display-name').innerText = usuarioAtual.nome;
    }
    if (document.getElementById('display-saldo')) {
        document.getElementById('display-saldo').innerText = usuarioAtual.saldo.toFixed(2);
    }
}

function fazerLogin() {
    const nomeInput = document.getElementById('username').value.trim();
    if (!nomeInput) {
        alert("Por favor, digite um nome.");
        return;
    }

    let rankingGeral = carregarRankingGeral();
    if (rankingGeral[nomeInput]) {
        usuarioAtual = rankingGeral[nomeInput];
    } else {
        usuarioAtual = {
            nome: nomeInput,
            saldo: 0.00, 
            rodadas: 0,
            depositou: false 
        };
        rankingGeral[nomeInput] = usuarioAtual;
        salvarRankingGeral(rankingGeral);
    }
    
    // REDIRECIONA PARA DEPÓSITO OBRIGATÓRIO OU JOGO
    if (usuarioAtual.depositou === false) {
        if (document.getElementById('deposit-user-name')) {
            document.getElementById('deposit-user-name').innerText = usuarioAtual.nome;
        }
        if (document.getElementById('deposit-future-saldo')) {
             document.getElementById('deposit-future-saldo').innerText = (MIN_DEPOSIT + WELCOME_BONUS).toFixed(2);
        }
        alternarTelas('deposit-screen');
    } else {
        atualizarInterface();
        alternarTelas('game-screen');
        exibirRanking();
    }
}

// --- LÓGICA DE DEPÓSITO ---

function processarDeposito(valor, isInitial = false) {
    let mensagem = `Depósito de R$ ${valor.toFixed(2)} creditado.`;
    
    if (isInitial) {
        usuarioAtual.saldo += WELCOME_BONUS; 
        usuarioAtual.depositou = true;
        mensagem = `Depósito de R$ ${valor.toFixed(2)} creditado (Obrigatório) e Bônus de R$ ${WELCOME_BONUS.toFixed(2)} adicionado. Saldo total: R$ ${(valor + WELCOME_BONUS).toFixed(2)}.`;
    }
    
    usuarioAtual.saldo += valor;
    
    alert(mensagem);
    
    salvarDados();
    atualizarInterface();
}

function realizarPrimeiroDeposito(valor) {
    if (valor >= MIN_DEPOSIT) {
        processarDeposito(valor, true);
        alternarTelas('game-screen');
        exibirRanking();
    } else {
        alert(`O depósito mínimo é de R$ ${MIN_DEPOSIT.toFixed(2)}.`);
    }
}

function promptForAdditionalDeposit() {
    const input = prompt(`Quanto você deseja depositar? (Mínimo R$ 1,00, Máximo R$ ${MAX_ADDITIONAL_DEPOSIT.toFixed(2)})`);
    
    if (input === null) return; 
    
    const valor = parseFloat(input);
    
    if (isNaN(valor) || valor < 1) {
        alert("Por favor, digite um valor numérico positivo maior ou igual a R$ 1,00.");
        return;
    }
    
    if (valor > MAX_ADDITIONAL_DEPOSIT) {
        alert(`O depósito máximo é de R$ ${MAX_ADDITIONAL_DEPOSIT.toFixed(2)}.`);
        return;
    }
    
    processarDeposito(valor, false);
}


// --- LÓGICA DO JOGO ---
function apostar() {
    const valorApostaInput = document.getElementById('valor-aposta');
    const valorAposta = parseFloat(valorApostaInput.value);
    const msgStatus = document.getElementById('msg-status');
    const slots = [
        document.getElementById('slot-1'),
        document.getElementById('slot-2'),
        document.getElementById('slot-3')
    ];
    const roletaBox = document.querySelector('.roleta-box');

    // Validações
    if (isNaN(valorAposta) || valorAposta <= 0) {
        alert("Digite um valor válido para apostar!");
        return;
    }
    if (usuarioAtual.saldo === 0) {
        alert("Seu saldo é R$ 0,00! Faça um depósito para continuar jogando.");
        return;
    }
    if (valorAposta > usuarioAtual.saldo) {
        alert("Saldo insuficiente!");
        return;
    }

    // 1. INICIA A ANIMAÇÃO E DEDUÇÃO
    roletaBox.classList.add('spinning');
    document.getElementById('btn-apostar').disabled = true;
    usuarioAtual.saldo -= valorAposta; 
    salvarDados();
    atualizarInterface();
    msgStatus.innerText = "Calculando a sorte...";
    
    // 2. TEMPO DE GIRO E CÁLCULO
    setTimeout(() => {
        roletaBox.classList.remove('spinning');
        
        let resultadoSimbolos = [];
        let ganhou = false;

        if (usuarioAtual.rodadas < 3) {
            // FASE 1: GANHO GARANTIDO (100% nas 3 primeiras rodadas)
            ganhou = true;
            resultadoSimbolos = [simbolos[0], simbolos[0], simbolos[0]]; 
            console.log(`Rodada ${usuarioAtual.rodadas + 1}: VITÓRIA GARANTIDA (100%)`);
        } else {
            // FASE 2: A CASA VENCE (10% de chance de vitória)
            const sorteio = Math.random();
            const chanceDeGanhar = 0.1; 
            
            if (sorteio < chanceDeGanhar) {
                ganhou = true;
                const simboloVencedor = simbolos[Math.floor(Math.random() * 3)]; 
                resultadoSimbolos = [simboloVencedor, simboloVencedor, simboloVencedor];
            } else {
                ganhou = false;
                resultadoSimbolos = [simbolos[3], simbolos[4], simbolos[3]];
            }
            console.log(`Rodada ${usuarioAtual.rodadas + 1}: CHANCE DE SUCESSO (10%)`);
        }
        
        // Exibe os símbolos no slot
        slots.forEach((slot, index) => {
            slot.innerText = resultadoSimbolos[index];
        });

        // ATUALIZAÇÃO DO SALDO FINAL
        if (ganhou) {
            const ganhoLiquido = valorAposta * 2;
            usuarioAtual.saldo += ganhoLiquido; 
            msgStatus.style.color = "#00ff88";
            msgStatus.innerText = `GANHOU! R$ ${ganhoLiquido.toFixed(2)} foi o prêmio!`;
        } else {
            msgStatus.style.color = "red";
            msgStatus.innerText = `PERDEU... Tente novamente.`;
        }

        // 3. ATUALIZA ESTADO
        usuarioAtual.rodadas++;
        salvarDados(); 
        atualizarInterface();
        document.getElementById('btn-apostar').disabled = false;
        
    }, 2000); 
}

// --- FUNÇÕES DE SAQUE FLEXÍVEL ---

function promptForWithdrawal() {
    if (usuarioAtual.saldo < MIN_WITHDRAW) {
        alert(`Saldo insuficiente. O saque mínimo é de R$ ${MIN_WITHDRAW.toFixed(2)}. Saldo atual: R$ ${usuarioAtual.saldo.toFixed(2)}`);
        return;
    }
    
    const input = prompt(`Quanto você deseja sacar? (Mínimo R$ ${MIN_WITHDRAW.toFixed(2)}, Máximo R$ ${usuarioAtual.saldo.toFixed(2)})`);
    
    if (input === null) return; 
    
    const valor = parseFloat(input);
    
    // Validação do valor
    if (isNaN(valor) || valor < MIN_WITHDRAW || valor > usuarioAtual.saldo) {
        alert(`Valor inválido. O saque deve ser no mínimo R$ ${MIN_WITHDRAW.toFixed(2)} e no máximo seu saldo atual.`);
        return;
    }

    // Processa o saque
    usuarioAtual.saldo -= valor; 
    usuarioAtual.depositou = false; // Política: Saque completo ou parcial reseta o bônus/depósito obrigatório
    
    alert(`Saque de R$ ${valor.toFixed(2)} realizado com sucesso!`);
    
    salvarDados();
    atualizarInterface();
    // Opcional: Se o saldo for 0, redirecionar para depósito
    if (usuarioAtual.saldo === 0) {
        setTimeout(() => alert("Seu saldo zerou, será necessário um novo depósito mínimo para continuar."), 500);
    }
}

function sair() {
    usuarioAtual = null;
    location.reload(); 
}

// Inicializa o Ranking
window.onload = function() {
    if (document.getElementById('game-screen') && !document.getElementById('game-screen').classList.contains('hidden')) {
        exibirRanking();
    }
};