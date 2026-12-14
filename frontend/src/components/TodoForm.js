// components/TodoForm.js
import { FaPlus } from "react-icons/fa";
import Swal from "sweetalert2";
import { apenasDigitos, ligarMascaraTelefone, telefoneValido } from "../utils/telefone";
import { formatarPlaca, ligarMascaraPlaca, placaValida } from "../utils/placa";
import { SEGURADORAS } from "../utils/seguradora";
import {
  htmlCamposTermo,
  lerCamposTermo,
  ligarMascarasTermo,
  validarCamposTermo
} from "./camposTermo";

// Escapa texto para uso dentro de um atributo HTML (value="...").
function escaparAtributo(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function TodoForm({ onAddItem, columns, corretores = [] }) {


  const generateColumnOptions = () => {

    return Object.entries(columns).map(([columnId, columnData]) => {
      return `<option value="${columnId}">${columnData.name}</option>`;
    }).join(''); // .join('') transforma o array em uma string única de HTML
  };

  const opcoesSeguradora = SEGURADORAS
    .map(s => `<option value="${s}">${s}</option>`)
    .join('');

  const opcoesCorretor = (corretores || [])
    .map(c => `<option value="${escaparAtributo(c.nome)}">${escaparAtributo(c.nome)}</option>`)
    .join('');

  const handleAddClick = () => {
    Swal.fire({
      title: "Novo card",
      width: 640,
      html: `
        <div class="swal-form-grid">
          <input id="cliente" class="swal2-input" placeholder="Cliente" autocomplete="off">
          <select id="corretor" class="swal2-input" title="Corretor">
            <option value="">Sem corretor</option>
            ${opcoesCorretor}
          </select>
          <input id="placa" class="swal2-input" placeholder="Placa (ABC-1234)" autocomplete="off" spellcheck="false">
          <select id="seguradora" class="swal2-input">
            <option value="" disabled selected hidden>Seguradora</option>
            ${opcoesSeguradora}
          </select>
          <input id="carro" class="swal2-input" placeholder="Veículo" autocomplete="off">
          <input id="telefone" type="tel" class="swal2-input" placeholder="Telefone (opcional)" autocomplete="off">
          <input id="previsao" type="date" class="swal2-input" title="Previsão">
          <select id="status" class="swal2-input">
            ${generateColumnOptions()}
          </select>
        </div>
        ${htmlCamposTermo()}
      `,
      didOpen: () => {
        ligarMascaraPlaca(document.getElementById("placa"));
        ligarMascaraTelefone(document.getElementById("telefone"));
        ligarMascarasTermo();
      },
      focusConfirm: false,
      showCancelButton: true,
      confirmButtonText: "Adicionar",
      cancelButtonText: "Cancelar",
      preConfirm: () => {
        const cliente = document.getElementById("cliente").value.trim();
        const corretor = document.getElementById("corretor").value.trim();
        const placa = document.getElementById("placa").value;
        const seguradora = document.getElementById("seguradora").value;
        const carro = document.getElementById("carro").value.trim();
        const telefone = document.getElementById("telefone").value;
        const previsao = document.getElementById("previsao").value;
        const status = document.getElementById("status").value;

        if (!cliente || !carro || !placa || !seguradora || !previsao || !status) {
          Swal.showValidationMessage("Preencha cliente, veículo, placa, seguradora, previsão e seção");
          return false;
        }

        if (!placaValida(placa)) {
          Swal.showValidationMessage("Placa inválida. Informe 7 caracteres, como ABC-1234");
          return false;
        }

        if (!telefoneValido(telefone)) {
          Swal.showValidationMessage("Telefone inválido. Use DDD + número (10 ou 11 dígitos).");
          return false;
        }

        const dadosTermo = lerCamposTermo();
        const erroTermo = validarCamposTermo(dadosTermo);

        if (erroTermo) {
          Swal.showValidationMessage(erroTermo);
          return false;
        }

        return {
          cliente,
          corretor: corretor || null,
          placa: formatarPlaca(placa),
          seguradora,
          carro,
          telefone: apenasDigitos(telefone),
          previsao,
          status,
          ...dadosTermo
        };
      }
    }).then((result) => {
      if (result.isConfirmed && result.value) {
        onAddItem(result.value); // Envia os dados para o backend
      }
    });
  };

  return (
    <div className="form">
      <button type="button" className="btn btn-primary" onClick={handleAddClick}>
        <FaPlus /> Novo card
      </button>
    </div>
  );
}

export default TodoForm;
