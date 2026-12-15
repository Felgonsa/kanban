// src/components/camposTermo.js
// Bloco "Dados do termo" usado no cadastro e na edição do card.
// São campos opcionais: o card continua funcionando sem eles, mas o termo
// de quitação fica completo quando estão preenchidos.
import { formatarCpf, formatarMoeda, ligarMascaraCpf, paraInputDate } from '../utils/documento';

// Escapa texto para uso dentro de um atributo HTML (value="...").
function escapar(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// HTML do bloco, já preenchido com o que existe no card (se existir).
// Segurado e terceiro são opcionais: sem segurado, o termo usa o nome do cliente.
export function htmlCamposTermo(item = {}, { aberto = false } = {}) {
  return `
    <details class="swal-termo"${aberto ? ' open' : ''}>
      <summary>Dados do termo (opcional)</summary>

      <p class="swal-termo-ajuda">
        Usados só no termo de quitação. Pode preencher agora ou depois, na edição do card.
      </p>

      <div class="swal-form-grid">
        <label class="swal-termo-campo swal-termo-full">
          <span>Segurado</span>
          <input id="termo-segurado" class="swal2-input" placeholder="Padrão: nome do cliente" autocomplete="off"
                 value="${escapar(item.segurado)}">
        </label>

        <label class="swal-termo-campo swal-termo-full">
          <span>Terceiro</span>
          <input id="termo-terceiro" class="swal2-input" placeholder="Nome do terceiro (se houver)"
                 autocomplete="off" value="${escapar(item.terceiro)}">
        </label>

        <label class="swal-termo-campo">
          <span>Marca</span>
          <input id="termo-marca" class="swal2-input" placeholder="Honda" autocomplete="off"
                 value="${escapar(item.marca)}">
        </label>

        <label class="swal-termo-campo">
          <span>Ano</span>
          <input id="termo-ano" class="swal2-input" placeholder="2019" inputmode="numeric" autocomplete="off"
                 value="${escapar(item.ano)}">
        </label>

        <label class="swal-termo-campo">
          <span>Cor</span>
          <input id="termo-cor" class="swal2-input" placeholder="Prata" autocomplete="off"
                 value="${escapar(item.cor)}">
        </label>

        <label class="swal-termo-campo">
          <span>Franquia</span>
          <input id="termo-franquia" class="swal2-input" placeholder="R$ 2.257,20" autocomplete="off"
                 value="${escapar(formatarMoeda(item.franquia))}">
        </label>

        <label class="swal-termo-campo">
          <span>Chassi</span>
          <input id="termo-chassi" class="swal2-input" placeholder="93HGK5860KZ100986" autocomplete="off"
                 spellcheck="false" value="${escapar(item.chassi)}">
        </label>

        <label class="swal-termo-campo">
          <span>Nº do sinistro</span>
          <input id="termo-sinistro" class="swal2-input" placeholder="23027661" autocomplete="off"
                 value="${escapar(item.sinistro)}">
        </label>

        <label class="swal-termo-campo">
          <span>Data da ocorrência</span>
          <input id="termo-data" type="date" class="swal2-input"
                 value="${paraInputDate(item.data_ocorrencia)}">
        </label>

        <label class="swal-termo-campo">
          <span>CPF do segurado</span>
          <input id="termo-cpf" class="swal2-input" placeholder="000.000.000-00" inputmode="numeric"
                 autocomplete="off" value="${escapar(formatarCpf(item.cpf))}">
        </label>
      </div>
    </details>
  `;
}

// Lê os campos do bloco. Devolve sempre as dez chaves (vazias quando não preenchidas).
export function lerCamposTermo() {
  const valor = (id) => {
    const campo = document.getElementById(id);
    return campo ? campo.value.trim() : '';
  };

  return {
    segurado: valor('termo-segurado'),
    marca: valor('termo-marca'),
    ano: valor('termo-ano'),
    cor: valor('termo-cor'),
    franquia: valor('termo-franquia'),
    chassi: valor('termo-chassi'),
    sinistro: valor('termo-sinistro'),
    data_ocorrencia: valor('termo-data'),
    cpf: valor('termo-cpf'),
    terceiro: valor('termo-terceiro')
  };
}

// Confere o que dá para conferir antes de enviar. Devolve a mensagem ou null.
export function validarCamposTermo(corpo) {
  const cpf = String(corpo.cpf || '').replace(/\D/g, '');
  if (cpf && cpf.length !== 11) {
    return 'CPF inválido. Informe os 11 dígitos.';
  }

  const ano = String(corpo.ano || '').trim();
  if (ano) {
    const numero = Number(ano);
    if (!Number.isInteger(numero) || numero < 1900 || numero > 2100) {
      return 'Ano inválido. Informe um ano entre 1900 e 2100.';
    }
  }

  const franquia = String(corpo.franquia || '').trim();
  if (franquia && !/\d/.test(franquia)) {
    return 'Franquia inválida. Exemplo: 2.257,20';
  }

  return null;
}

// Liga as máscaras depois que o modal abriu.
export function ligarMascarasTermo() {
  ligarMascaraCpf(document.getElementById('termo-cpf'));
}
