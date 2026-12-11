// src/components/dadosTermo.js
// Modal com os dados que faltam para gerar o termo de quitação.
import Swal from 'sweetalert2';
import { formatarCpf, formatarMoeda, ligarMascaraCpf } from '../utils/documento';
import { formatarPlaca } from '../utils/placa';

const API_BASE_URL = process.env.REACT_APP_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

// Escapa texto para uso dentro de atributos HTML (value="...").
function escapar(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Valor para <input type="date"> ('YYYY-MM-DD').
function paraInputDate(iso) {
  const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}

// Abre o modal, salva no card e devolve true quando o usuário salvou.
export async function abrirDadosTermo(item) {
  const segurado = item.segurado || item.cliente || '';

  const resultado = await Swal.fire({
    title: 'Dados do termo',
    html: `
      <p class="termo-form-aviso">
        Confira os dados que sairão no termo. O que já existe no card vem preenchido.
      </p>
      <p class="termo-form-contexto">
        ${escapar(item.carro || '')} • ${escapar(formatarPlaca(item.placa) || '')} • ${escapar(item.seguradora || '')}
      </p>

      <div class="termo-form-grid">
        <label class="termo-campo termo-campo-full">
          <span>Segurado</span>
          <input id="termo-segurado" class="swal2-input" autocomplete="off"
                 value="${escapar(segurado)}">
        </label>

        <label class="termo-campo">
          <span>Marca</span>
          <input id="termo-marca" class="swal2-input" autocomplete="off"
                 value="${escapar(item.marca)}">
        </label>

        <label class="termo-campo">
          <span>Ano</span>
          <input id="termo-ano" class="swal2-input" inputmode="numeric" autocomplete="off"
                 value="${escapar(item.ano)}">
        </label>

        <label class="termo-campo">
          <span>Cor</span>
          <input id="termo-cor" class="swal2-input" autocomplete="off"
                 value="${escapar(item.cor)}">
        </label>

        <label class="termo-campo">
          <span>Franquia</span>
          <input id="termo-franquia" class="swal2-input" autocomplete="off"
                 placeholder="R$ 2.257,20" value="${escapar(formatarMoeda(item.franquia))}">
        </label>

        <label class="termo-campo">
          <span>Chassi</span>
          <input id="termo-chassi" class="swal2-input" autocomplete="off" spellcheck="false"
                 value="${escapar(item.chassi)}">
        </label>

        <label class="termo-campo">
          <span>Nº do sinistro</span>
          <input id="termo-sinistro" class="swal2-input" autocomplete="off"
                 value="${escapar(item.sinistro)}">
        </label>

        <label class="termo-campo">
          <span>Data da ocorrência</span>
          <input id="termo-data" type="date" class="swal2-input"
                 value="${paraInputDate(item.data_ocorrencia)}">
        </label>

        <label class="termo-campo">
          <span>CPF do segurado</span>
          <input id="termo-cpf" class="swal2-input" inputmode="numeric" autocomplete="off"
                 placeholder="000.000.000-00" value="${escapar(formatarCpf(item.cpf))}">
        </label>

        <label class="termo-campo">
          <span>Terceiro (opcional)</span>
          <input id="termo-terceiro" class="swal2-input" autocomplete="off"
                 value="${escapar(item.terceiro)}">
        </label>
      </div>
    `,
    width: 640,
    showCancelButton: true,
    confirmButtonText: 'Salvar e imprimir',
    cancelButtonText: 'Cancelar',
    focusConfirm: false,
    didOpen: () => {
      ligarMascaraCpf(document.getElementById('termo-cpf'));
      document.getElementById('termo-segurado').focus();
    },
    preConfirm: async () => {
      const valor = (id) => {
        const campo = document.getElementById(id);
        return campo ? campo.value.trim() : '';
      };

      const corpo = {
        segurado: valor('termo-segurado'),
        marca: valor('termo-marca'),
        sinistro: valor('termo-sinistro'),
        data_ocorrencia: valor('termo-data'),
        chassi: valor('termo-chassi'),
        cor: valor('termo-cor'),
        ano: valor('termo-ano'),
        franquia: valor('termo-franquia'),
        cpf: valor('termo-cpf'),
        terceiro: valor('termo-terceiro')
      };

      if (!corpo.segurado) {
        Swal.showValidationMessage('Informe o nome do segurado.');
        return false;
      }

      if (!corpo.sinistro) {
        Swal.showValidationMessage('Informe o número do sinistro.');
        return false;
      }

      const cpfDigitos = corpo.cpf.replace(/\D/g, '');
      if (cpfDigitos && cpfDigitos.length !== 11) {
        Swal.showValidationMessage('CPF inválido. Informe os 11 dígitos.');
        return false;
      }

      try {
        const resposta = await fetch(`${API_BASE_URL}/fluxos/${item.id}/termo`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(corpo)
        });

        if (!resposta.ok) {
          throw new Error(await resposta.text() || 'Não foi possível salvar os dados do termo.');
        }

        return corpo;
      } catch (error) {
        console.error('Erro ao salvar dados do termo:', error);
        Swal.showValidationMessage(error.message || 'Não foi possível salvar os dados do termo.');
        return false;
      }
    }
  });

  if (!resultado.isConfirmed) return false;

  Swal.fire({
    toast: true,
    position: 'bottom-end',
    icon: 'success',
    title: 'Dados do termo salvos!',
    showConfirmButton: false,
    timer: 2200,
    timerProgressBar: true
  });

  return true;
}
