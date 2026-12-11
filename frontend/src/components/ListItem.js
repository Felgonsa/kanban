import { FaCalendarAlt, FaCheck, FaEdit, FaFileSignature, FaTrashAlt, FaWhatsapp } from 'react-icons/fa'; // Ícones dos botões do card
import Swal from 'sweetalert2';
import { apenasDigitos, formatarTelefone, ligarMascaraTelefone, telefoneValido } from '../utils/telefone';
import { formatarPlaca, ligarMascaraPlaca, placaValida } from '../utils/placa';
import { opcoesSeguradora } from '../utils/seguradora';

// Escapa texto para uso dentro de um atributo HTML (value="...").
function escaparValor(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Converte 'YYYY-MM-DD' (ou 'YYYY-MM-DDTHH:mm:ss') em Date local
function parseData(iso) {
  if (!iso) return null;

  const match = String(iso).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return null;

  const ano = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  return new Date(ano, mes - 1, dia);
}

// Formata 'YYYY-MM-DD' para exibição 'DD/MM/YYYY'
function formatarData(iso) {
  const data = parseData(iso);
  if (!data) return '';

  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');

  return `${dia}/${mes}/${data.getFullYear()}`;
}

// Valor para <input type="date">, que exige 'YYYY-MM-DD'
function paraInputDate(iso) {
  const data = parseData(iso);
  if (!data) return '';

  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');

  return `${data.getFullYear()}-${mes}-${dia}`;
}

function getCorDaData(previsao) {
  const data = parseData(previsao);
  if (!data) return '';

  const hoje = new Date();

  // Zera as horas para comparar só a data
  data.setHours(0, 0, 0, 0);
  hoje.setHours(0, 0, 0, 0);

  if (data < hoje) return 'atrasado';
  if (data.getTime() === hoje.getTime()) return 'hoje';
  return 'noPrazo';
}




function handleEditClick(item, onItemEdited, columns, corretores = []) {

  const generateColumnOptions = () => {

  return Object.entries(columns).map(([columnId, columnData]) => {
    const selected = columnId === item.status ? ' selected' : '';
    return `<option value="${columnId}"${selected}>${columnData.name}</option>`;
  }).join(''); // .join('') transforma o array em uma string única de HTML
};

  const corretorAtual = String(item.corretor || '').trim();
  const corretorCadastrado = (corretores || []).some(
    c => String(c.nome || '').trim().toLowerCase() === corretorAtual.toLowerCase()
  );

  // Se o card antigo usa um nome que ainda não foi cadastrado, mantém o valor atual.
  const opcaoCorretorAtual = corretorAtual && !corretorCadastrado
    ? `<option value="${escaparValor(corretorAtual)}" selected>${escaparValor(corretorAtual)} (não cadastrado)</option>`
    : '';

  const opcoesCorretor = (corretores || [])
    .map(c => {
      const selecionado = String(c.nome || '').trim().toLowerCase() === corretorAtual.toLowerCase()
        ? ' selected'
        : '';
      return `<option value="${escaparValor(c.nome)}"${selecionado}>${escaparValor(c.nome)}</option>`;
    })
    .join('');
  Swal.fire({
    title: 'Editar card',
    html: `
      <div class="swal-form-grid">
        <input id="cliente" class="swal2-input" placeholder="Cliente" autocomplete="off" value="${escaparValor(item.cliente)}">
        <select id="corretor" class="swal2-input" title="Corretor">
          <option value=""${corretorAtual ? '' : ' selected'}>Sem corretor</option>
          ${opcaoCorretorAtual}
          ${opcoesCorretor}
        </select>
        <input id="placa" class="swal2-input" placeholder="Placa (ABC-1234)" autocomplete="off" spellcheck="false" value="${escaparValor(formatarPlaca(item.placa))}">
        <select id="seguradora" class="swal2-input">
          <option value="" disabled${item.seguradora ? '' : ' selected'} hidden>Seguradora</option>
          ${opcoesSeguradora(item.seguradora)}
        </select>
        <input id="carro" class="swal2-input" placeholder="Veículo" autocomplete="off" value="${escaparValor(item.carro)}">
        <input id="telefone" type="tel" class="swal2-input" placeholder="Telefone (opcional)" autocomplete="off" value="${escaparValor(formatarTelefone(item.telefone))}">
        <input id="previsao" type="date" class="swal2-input" title="Previsão" value="${paraInputDate(item.previsao)}">
        <select id="status" class="swal2-input">
          ${generateColumnOptions()}
        </select>
      </div>
    `,
    didOpen: () => {
      ligarMascaraPlaca(document.getElementById('placa'));
      ligarMascaraTelefone(document.getElementById('telefone'));
    },

    focusConfirm: false,
    showCancelButton: true,
    confirmButtonText: 'Salvar',
    cancelButtonText: 'Cancelar',
    preConfirm: () => {


      const cliente = document.getElementById('cliente').value.trim();
      const corretor = document.getElementById('corretor').value.trim();
      const placa = document.getElementById('placa').value;
      const seguradora = document.getElementById('seguradora').value;
      const carro = document.getElementById('carro').value.trim();
      const telefone = document.getElementById('telefone').value;
      const status = document.getElementById('status').value;
      const previsao = document.getElementById('previsao').value;




      if (!cliente || !carro || !placa || !status || !previsao) {
        Swal.showValidationMessage('Preencha cliente, veículo, placa, previsão e seção');
        return false;
      }

      // Formato livre: 3 caracteres + hífen + 4 caracteres (letras ou números).
      if (!placaValida(placa)) {
        Swal.showValidationMessage('Placa inválida. Informe 7 caracteres, como ABC-1234');
        return false;
      }

      if (!telefoneValido(telefone)) {
        Swal.showValidationMessage('Telefone inválido. Use DDD + número (10 ou 11 dígitos).');
        return false;
      }

      return {
        cliente,
        corretor: corretor || null,
        placa: formatarPlaca(placa),
        seguradora,
        carro,
        telefone: apenasDigitos(telefone),
        status,
        previsao
      };
    }
  }).then((result) => {
    if (result.isConfirmed && result.value) {
      onItemEdited(item.id, result.value);
    }
  });
}



function ListItem({ item, onItemConcluded, onItemDeleted, onItemEdited, columns, corretores = [], onGerarTermo }) {
  const corData = getCorDaData(item.previsao);

  const handleConcluirClick = () => {
    Swal.fire({
      title: 'Concluir Veículo',
      html: `
        <p>Por favor, informe a data de entrega do veículo <strong>${item.carro}</strong>.</p>
        <input type="date" id="data_entrega" class="swal2-input" value="${new Date().toISOString().split('T')[0]}">
      `,
      icon: 'question',
      showCancelButton: true,
      confirmButtonText: 'Sim, concluir!',
      cancelButtonText: 'Cancelar',
      // Validação antes de confirmar
      preConfirm: () => {
        const dataEntrega = document.getElementById('data_entrega').value;
        if (!dataEntrega) {
          Swal.showValidationMessage('Por favor, selecione uma data de entrega.');
          return false;
        }
        return dataEntrega;
      }
    }).then((result) => {
      // 2. Se o usuário confirmou e a data é válida, chame a função principal
      if (result.isConfirmed && result.value) {
        const deliveryDate = result.value;
        onItemConcluded(item, deliveryDate); // Passa o item E a data de entrega
      }
    });
  };
  return (
    <li className={`listItem ${corData}`}>
      <div className="item-top">
        <span className="item-client" title={item.cliente}>{item.cliente}</span>

        <div className="buttons">
          <button type="button" className="button button-conclude" onClick={handleConcluirClick} title="Entregar veículo">
            <FaCheck />
          </button>
          <button type="button" className="button button-termo" onClick={() => onGerarTermo && onGerarTermo(item)} title="Termo de quitação">
            <FaFileSignature />
          </button>
          <button type="button" className="button" onClick={() => handleEditClick(item, onItemEdited, columns, corretores)} title="Editar card">
            <FaEdit />
          </button>
          <button type="button" className="button" onClick={() => onItemDeleted(item)} title="Excluir card">
            <FaTrashAlt />
          </button>
        </div>
      </div>

      <div className="item-car" title={item.carro}>{item.carro}</div>

      {(item.seguradora || item.corretor) && (
        <div className="item-tags" title={[item.seguradora, item.corretor].filter(Boolean).join(' • ')}>
          {item.seguradora && <span className="item-insurer">{item.seguradora}</span>}
          {item.seguradora && item.corretor && <span className="item-sep">•</span>}
          {item.corretor && <span className="item-broker">{item.corretor}</span>}
        </div>
      )}

      {item.telefone && (
        <div className="item-phone" title="Telefone do cliente">
          <FaWhatsapp /> {formatarTelefone(item.telefone)}
        </div>
      )}

      <div className="item-bottom">
        <span className="item-plate">{formatarPlaca(item.placa)}</span>
        <span className="item-date">
          <FaCalendarAlt /> {formatarData(item.previsao)}
        </span>
      </div>
    </li>
  );
}

export default ListItem;
