// ==== Todo.js ====
import { useCallback, useEffect, useState } from "react";
import { FaPlus } from "react-icons/fa";
import Swal from "sweetalert2";
import "./Todo.css";
import Kanban from "./components/Kanban";
import SearchBar from "./components/SearchBar";
import TodoForm from "./components/TodoForm";
import { formatarTelefone } from "./utils/telefone";

// Usa REACT_APP_API_URL se definida; caso contrário, aponta para o host que abriu a página.
const API_BASE_URL = process.env.REACT_APP_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

// Data 'YYYY-MM-DD' -> 'DD/MM/YYYY' (usada nas mensagens)
function formatarDataCurta(iso) {
    const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return match ? `${match[3]}/${match[2]}/${match[1]}` : '';
}

// Texto de cada etapa do quadro (chave = id da coluna).
// Cada função recebe os dados do card e devolve a frase completa, sem a saudação.
// É apenas uma sugestão: o cliente da mensagem pode editar antes de enviar.
const MENSAGENS_ETAPA = {
    aguardando: ({ referencia }) =>
        `${referencia} está na oficina aguardando as peças necessárias para o reparo. Avisaremos assim que o serviço começar.`,
    'aguardando_peça_-_rodando': ({ referencia }) =>
        `${referencia} está aguardando a chegada das peças para o reparo. Avisaremos assim que o serviço começar.`,
    liberado: ({ possessivo }) =>
        `As peças ${possessivo} chegaram e em breve entraremos em contato para agendar o serviço.`,
    agendado: ({ referencia, item }) => {
        const data = formatarDataCurta(item.previsao);
        return data
            ? `${referencia} está agendado para o dia ${data}.`
            : `${referencia} está com o serviço agendado. Em breve confirmaremos a data com você.`;
    },
    finalizado: ({ referencia }) =>
        `${referencia} está em reparo aqui na oficina. Avisaremos assim que estiver pronto.`,
    concluido: ({ referencia }) =>
        `${referencia} está pronto para ser retirado. Pode passar na oficina para buscar — estamos à disposição!`
};

// Monta a mensagem enviada ao cliente, de acordo com a etapa do card.
function montarMensagem(item, etapa, nomeColuna) {
    const primeiroNome = String(item.cliente || '').trim().split(/\s+/)[0] || 'cliente';
    const veiculo = String(item.carro || '').trim();
    const placa = String(item.placa || '').trim();

    const identificacao = veiculo && placa ? `${veiculo}, placa ${placa}` : (veiculo || placa);
    const referencia = identificacao ? `Seu veículo ${identificacao}` : 'Seu veículo';
    const possessivo = identificacao ? `do seu veículo ${identificacao}` : 'do seu veículo';

    const gerar = MENSAGENS_ETAPA[etapa];
    const corpo = gerar
        ? gerar({ referencia, possessivo, item })
        : `${referencia} está na etapa "${nomeColuna}". Avisaremos assim que houver novidades.`;

    return `Olá, ${primeiroNome}! ${corpo}`;
}

async function enviarMensagemWhatsapp(item, mensagem) {
    const response = await fetch(`${API_BASE_URL}/fluxos/${item.id}/whatsapp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mensagem })
    });

    if (!response.ok) {
        const texto = await response.text();
        throw new Error(texto || 'Não foi possível enviar a mensagem.');
    }

    return response.json();
}

// Pergunta se o cliente deve ser avisado. A ação (mover/concluir) já foi feita
// antes desta chamada: "Enviar" manda a mensagem, "Não enviar" só fecha o aviso.
async function oferecerEnvioWhatsapp(item, mensagemSugerida, opcoes = {}) {
    const {
        titulo = 'Avisar o cliente?',
        avisoSemTelefone = 'Card movido. Cliente sem telefone cadastrado.'
    } = opcoes;

    if (!item.telefone) {
        if (avisoSemTelefone) {
            Swal.fire({
                toast: true,
                position: 'bottom-end',
                icon: 'info',
                title: avisoSemTelefone,
                showConfirmButton: false,
                timer: 3000,
                timerProgressBar: true
            });
        }
        return;
    }

    const resultado = await Swal.fire({
        title: titulo,
        html: `<p class="whatsapp-para">Enviar para <strong>${formatarTelefone(item.telefone)}</strong></p>`,
        input: 'textarea',
        inputValue: mensagemSugerida,
        inputAttributes: {
            'aria-label': 'Mensagem que será enviada ao cliente',
            rows: 5
        },
        showDenyButton: true,
        showCancelButton: false,
        confirmButtonText: 'Enviar',
        denyButtonText: 'Não enviar',
        denyButtonColor: '#6b7280',
        allowOutsideClick: false,
        allowEscapeKey: false,
        preConfirm: (texto) => {
            if (!texto || !texto.trim()) {
                Swal.showValidationMessage('A mensagem não pode ficar vazia.');
                return false;
            }
            return texto.trim();
        }
    });

    if (!resultado.isConfirmed) {
        return; // "Não enviar": o card permanece movido
    }

    try {
        await enviarMensagemWhatsapp(item, resultado.value);
        Swal.fire({
            toast: true,
            position: 'bottom-end',
            icon: 'success',
            title: 'Mensagem enviada!',
            showConfirmButton: false,
            timer: 3000,
            timerProgressBar: true
        });
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error);
        Swal.fire('Não enviado', error.message, 'error');
    }
}

function Todo() {
    const [columns, setColumns] = useState({});
    const [busca, setBusca] = useState('');
    const [loading, setLoading] = useState(true);


    const fetchData = useCallback(async () => {
        try {
            console.log("Buscando dados...");
            const [colunasRes, fluxosRes] = await Promise.all([
                fetch(`${API_BASE_URL}/colunas`),
                fetch(`${API_BASE_URL}/fluxos`)
            ]);

            if (!colunasRes.ok) throw new Error('Falha ao buscar colunas');

            const colunasData = await colunasRes.json();
            const fluxosData = await fluxosRes.json();

            const stateInicial = {};
            colunasData.forEach(coluna => {
                stateInicial[coluna.id] = {
                    name: coluna.nome,
                    items: fluxosData.filter(item => item.status === coluna.id)
                };
            });

            setColumns(stateInicial);
        } catch (error) {
            console.error("Erro ao buscar dados:", error);
            Swal.fire("Erro de Rede", "Não foi possível carregar os dados do quadro.", "error");
        } finally {
            setLoading(false);
        }
    }, []);

    // 3. O useEffect agora apenas chama a função fetchData
    useEffect(() => {
        fetchData();
    }, [fetchData]);


    async function buscarFluxos() {
        const res = await fetch(`${API_BASE_URL}/fluxos`);
        const data = await res.json();
        setColumns(prevColumns => {
            const newState = { ...prevColumns };
            Object.keys(newState).forEach(colId => {
                newState[colId].items = data.filter(i => i.status === colId);
            });
            return newState;
        });
    }

    const onDragEnd = async (result) => {
        const { source, destination } = result;

        // 1. Sai da função se o usuário soltar fora de uma coluna válida
        if (!destination) {
            return;
        }

        // Se o item foi movido para a mesma coluna (apenas reordenado)
        if (source.droppableId === destination.droppableId) {
            return;
        }

        const movedItem = colunasFiltradas[source.droppableId].items[source.index];
        const nomeColuna = columns[destination.droppableId]?.name || destination.droppableId;

        // Se o item foi movido para uma coluna DIFERENTE
        try {
            // 3. Atualiza o status do item CORRETO que foi identificado
            const updatedItem = {
                ...movedItem,
                status: destination.droppableId,
            };

            // 4. Envia a atualização para a API
            const response = await fetch(`${API_BASE_URL}/fluxos/${updatedItem.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(updatedItem)
            });

            if (!response.ok) {
                const mensagem = await response.text();
                throw new Error(mensagem || 'Falha ao atualizar o status no servidor');
            }

            // 5. Após a API confirmar a mudança, recarrega todos os dados do zero.
            // Esta é a forma mais segura de garantir que a tela reflita o estado real do banco de dados.
            await fetchData();

            // 6. Com o card já movido, pergunta se o cliente deve ser avisado.
            await oferecerEnvioWhatsapp(
                updatedItem,
                montarMensagem(updatedItem, destination.droppableId, nomeColuna)
            );

        } catch (error) {
            console.error("Erro ao mover o item:", error);
            Swal.fire('Erro!', error.message || 'Não foi possível mover o item.', 'error');
            // Se der erro, recarregue os dados para reverter visualmente a mudança
            fetchData();
        }
    };

    async function onAddItem(dados) {
        try {
            const response = await fetch(`${API_BASE_URL}/fluxos`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dados)
            });

            if (!response.ok) {
                const mensagem = await response.text();
                throw new Error(mensagem || "Não foi possível adicionar o item.");
            }

            const criado = await response.json();
            await fetchData();

            // O card já foi criado: oferece o aviso com a mensagem da seção escolhida.
            const nomeColuna = columns[dados.status]?.name || dados.status;
            const itemCriado = { ...dados, id: criado.id };

            await oferecerEnvioWhatsapp(
                itemCriado,
                montarMensagem(itemCriado, dados.status, nomeColuna),
                { avisoSemTelefone: 'Card criado. Cliente sem telefone cadastrado.' }
            );

        } catch (err) {
            console.error(err);
            Swal.fire("Erro", err.message || "Não foi possível adicionar o item.", "error");
        }
    }

    async function onItemEdited(id, dadosAtualizados) {
        // Guarda o estado anterior para saber se o card mudou de coluna pela edição
        const anterior = Object.values(columns)
            .flatMap(coluna => coluna.items)
            .find(item => item.id === id);

        try {
            const response = await fetch(`${API_BASE_URL}/fluxos/${id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(dadosAtualizados)
            });

            if (!response.ok) {
                const mensagem = await response.text();
                throw new Error(mensagem || "Erro ao editar");
            }

            await buscarFluxos();

            // Se o status mudou pelo modal de edição, oferece o mesmo aviso do arrastar
            if (anterior && anterior.status !== dadosAtualizados.status) {
                const nomeColuna = columns[dadosAtualizados.status]?.name || dadosAtualizados.status;
                const atualizado = { ...anterior, ...dadosAtualizados };

                await oferecerEnvioWhatsapp(
                    atualizado,
                    montarMensagem(atualizado, dadosAtualizados.status, nomeColuna)
                );
            }

        } catch (error) {
            console.error("Erro ao editar item:", error);
            Swal.fire("Erro", error.message || "Não foi possível editar o item.", "error");
        }
    }

    async function onItemDeleted(item) {
        try {
            const confirm = await Swal.fire({
                title: 'Tem certeza?',
                text: 'Você quer excluir este item?',
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sim, excluir',
                cancelButtonText: 'Cancelar'
            });

            if (!confirm.isConfirmed) return;

            const response = await fetch(`${API_BASE_URL}/fluxos/${item.id}`, {
                method: 'DELETE'
            });

            if (!response.ok) throw new Error('Erro ao excluir');

            setColumns(prev => {
                const col = prev[item.status];
                const novosItems = col.items.filter(i => i.id !== item.id);
                return {
                    ...prev,
                    [item.status]: {
                        ...col,
                        items: novosItems
                    }
                };
            });

        } catch (error) {
            console.error('Erro ao excluir item:', error);
            Swal.fire('Erro!', 'Não foi possível excluir o item.', 'error');
        }
    }

    async function handleAddColumn() {
        const { value: nome } = await Swal.fire({
            title: 'Nova Coluna',
            input: 'text',
            inputLabel: 'Nome da nova coluna',
            inputPlaceholder: 'Ex: Em Pintura',
            showCancelButton: true,
            confirmButtonText: 'Criar',
            cancelButtonText: 'Cancelar',
            inputValidator: (value) => {
                if (!value) {
                    return 'Você precisa digitar um nome!';
                }
            }
        });

        if (nome) {
            try {
                const response = await fetch(`${API_BASE_URL}/colunas`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ nome })
                });
                if (!response.ok) throw new Error("Erro ao criar coluna");
                fetchData(); // Recarrega todos os dados
            } catch (err) {
                Swal.fire("Erro", "Não foi possível criar a coluna.", "error");
            }
        }
    }

    async function handleEditColumn(columnId, currentName) {
        const { value: nome } = await Swal.fire({
            title: 'Editar Nome da Coluna',
            input: 'text',
            inputValue: currentName,
            showCancelButton: true,
        });

        if (nome && nome !== currentName) {
            await fetch(`${API_BASE_URL}/colunas/${columnId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ nome })
            });

            fetchData()
        }
    }

    async function handleDeleteColumn(columnId) {
        const result = await Swal.fire({
            title: 'Tem certeza?',
            text: "Você não poderá reverter isso! Apagar uma coluna só é permitido se ela estiver vazia.",
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, apagar!',
            cancelButtonText: 'Cancelar'
        });

        if (result.isConfirmed) {
            try {
                const response = await fetch(`${API_BASE_URL}/colunas/${columnId}`, {
                    method: 'DELETE'
                });
                const message = await response.text();
                if (!response.ok) throw new Error(message);
                Swal.fire('Apagada!', message, 'success');
                fetchData();
            } catch (error) {
                Swal.fire('Erro!', error.message, 'error');
            }
        }
    }

    async function handleReorderColumn(columnId, direction) {
        try {
            const response = await fetch(`${API_BASE_URL}/colunas/reorder`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ columnId, direction }),
            });

            if (!response.ok) {
                throw new Error('Falha ao reordenar no servidor.');
            }

            // Recarrega todos os dados para exibir a nova ordem
            fetchData();

        } catch (error) {
            console.error("Erro ao reordenar coluna:", error);
            Swal.fire('Erro!', 'Não foi possível reordenar a coluna.', 'error');
        }
    }

    // ======= FILTRO APLICADO AO KANBAN =======
    const termoBusca = busca.trim().toLowerCase();
    const termoBuscaDigitos = busca.replace(/\D/g, '');

    const colunasFiltradas = {};
    for (const key in columns) {
        colunasFiltradas[key] = {
            ...columns[key],
            items: columns[key].items.filter(item => {
                if (termoBusca === '') return true;

                return (
                    item.cliente.toLowerCase().includes(termoBusca) ||
                    item.carro.toLowerCase().includes(termoBusca) ||
                    item.placa.toLowerCase().includes(termoBusca) ||
                    (item.corretor || '').toLowerCase().includes(termoBusca) ||
                    (item.seguradora || '').toLowerCase().includes(termoBusca) ||
                    // Telefone: compara os dígitos digitados ou o número formatado
                    (termoBuscaDigitos !== '' && (item.telefone || '').includes(termoBuscaDigitos)) ||
                    formatarTelefone(item.telefone).toLowerCase().includes(termoBusca)
                );
            })
        };
    }

    async function handleConcludeItem(item, deliveryDate) {
        try {

            const response = await fetch(`${API_BASE_URL}/fluxos/${item.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                // Atualiza o status e a data de entrega
                body: JSON.stringify({
                    status: 'concluido',
                    data_entrega: deliveryDate
                })
            });

            if (!response.ok) {
                const mensagem = await response.text();
                throw new Error(mensagem || 'Falha ao concluir no servidor');
            }

            await fetchData(); // Recarrega o quadro, fazendo o item desaparecer

            // Oferece o aviso de "veículo pronto" para o cliente
            await oferecerEnvioWhatsapp(
                item,
                montarMensagem(item, 'concluido', 'Concluído'),
                {
                    titulo: 'Veículo concluído! Avisar o cliente?',
                    avisoSemTelefone: 'Veículo concluído. Cliente sem telefone cadastrado.'
                }
            );
        } catch (error) {
            console.error("Erro ao concluir veículo:", error);
            Swal.fire('Erro!', error.message || 'Não foi possível concluir o veículo.', 'error');
        }
    }

    if (loading) {
        return (
            <div className="container">
                <p className="loading">Carregando quadro...</p>
            </div>
        );
    }

    return (
        <div className="container">
            <header className="board-header">
                <div className="board-heading">
                    <h1 className="title">Fluxo</h1>
                    <p className="subTitle">Arraste os cards entre as colunas para atualizar o status.</p>
                </div>

                <div className="board-toolbar">
                    <SearchBar busca={busca} setBusca={setBusca} />

                    <TodoForm onAddItem={onAddItem} columns={columns} />

                    <button type="button" onClick={handleAddColumn} className="add-column-btn">
                        <FaPlus /> Coluna
                    </button>
                </div>
            </header>

            <Kanban
                columns={colunasFiltradas}
                onDragEnd={onDragEnd}
                onItemCompleted={() => { }}
                onItemDeleted={onItemDeleted}
                onItemEdited={onItemEdited}
                onEditColumn={handleEditColumn}
                onDeleteColumn={handleDeleteColumn}
                onItemConcluded={handleConcludeItem}
                onReorderColumn={handleReorderColumn}
            />
        </div>
    );
}

export default Todo;
