// src/components/editarCard.js
// Modal de edição do card. É usado pelo próprio card e pela tela de impressão
// do termo ("Editar dados"), para não existirem dois formulários diferentes.
import Swal from 'sweetalert2';
import { formatarPlaca, ligarMascaraPlaca, placaValida } from '../utils/placa';
import { opcoesSeguradora } from '../utils/seguradora';
import { apenasDigitos, formatarTelefone, ligarMascaraTelefone, telefoneValido } from '../utils/telefone';
import { paraInputDate } from '../utils/documento';
import {
  htmlCamposTermo,
  lerCamposTermo,
  ligarMascarasTermo,
  validarCamposTermo
} from './camposTermo';

// Escapa texto para uso dentro de um atributo HTML (value="...").
function escaparValor(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Opções do seletor de seção. Se a coluna atual não veio na lista (card
// concluído, por exemplo), ela é incluída para não perder o status.
function gerarOpcoesColuna(columns, statusAtual) {
  const opcoes = Object.entries(columns || {}).map(([columnId, columnData]) => {
    const selected = columnId === statusAtual ? ' selected' : '';
    return `<option value="${escaparValor(columnId)}"${selected}>${escaparValor(columnData.name)}</option>`;
  });

  if (statusAtual && !(columns && columns[statusAtual])) {
    opcoes.unshift(
      `<option value="${escaparValor(statusAtual)}" selected>${escaparValor(statusAtual)}</option>`
    );
  }

  return opcoes.join('');
}

export function abrirEdicaoCard(item, onItemEdited, columns = {}, corretores = [], opcoes = {}) {
  const corretorAtual = String(item.corretor || '').trim();
  const corretorCadastrado = (corretores || []).some(
    c => String(c.nome || '').trim().toLowerCase() === corretorAtual.toLowerCase()
  );

  // Se o card antigo usa um nome que ainda não foi cadastrado, mantém o valor atual.
  const opcaoCorretorAtual = corretorAtual && !corretorCadastrado
    ? `<option value="${escaparValor(corretorAtual)}" selected>${escaparValor(corretorAtual)} (não cadastrado)</option>`
    : '';

  const listaCorretores = (corretores || [])
    .map(c => {
      const selecionado = String(c.nome || '').trim().toLowerCase() === corretorAtual.toLowerCase()
        ? ' selected'
        : '';
      return `<option value="${escaparValor(c.nome)}"${selecionado}>${escaparValor(c.nome)}</option>`;
    })
    .join('');

  return Swal.fire({
    title: 'Editar card',
    width: 640,
    html: `
      <div class="swal-form-grid">
        <input id="cliente" class="swal2-input" placeholder="Cliente" autocomplete="off" value="${escaparValor(item.cliente)}">
        <select id="corretor" class="swal2-input" title="Corretor">
          <option value=""${corretorAtual ? '' : ' selected'}>Sem corretor</option>
          ${opcaoCorretorAtual}
          ${listaCorretores}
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
          ${gerarOpcoesColuna(columns, item.status)}
        </select>
      </div>
      ${htmlCamposTermo(item, { aberto: Boolean(opcoes.abrirTermo) })}
    `,
    didOpen: () => {
      ligarMascaraPlaca(document.getElementById('placa'));
      ligarMascaraTelefone(document.getElementById('telefone'));
      ligarMascarasTermo();

      if (opcoes.abrirTermo) {
        const campo = document.getElementById('termo-segurado');
        if (campo) campo.focus();
      }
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
        status,
        previsao,
        ...dadosTermo
      };
    }
  }).then((result) => {
    if (result.isConfirmed && result.value) {
      return onItemEdited(item.id, result.value);
    }

    return null;
  });
}
