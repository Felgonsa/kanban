import { FaCalendarAlt, FaCheck, FaEdit, FaFileSignature, FaTrashAlt, FaWhatsapp } from 'react-icons/fa'; // Ícones dos botões do card
import Swal from 'sweetalert2';
import { formatarTelefone } from '../utils/telefone';
import { formatarPlaca } from '../utils/placa';
import { abrirEdicaoCard } from './editarCard';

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
          <button type="button" className="button" onClick={() => abrirEdicaoCard(item, onItemEdited, columns, corretores)} title="Editar card">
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
