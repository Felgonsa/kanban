// Formata um telefone salvo apenas com dígitos para exibição.
// Ex.: "11999998888" -> "(11)99999-8888"
//      "5511999998888" -> "(11)99999-8888"
export function formatarTelefone(valor) {
  if (!valor) return '';

  let digitos = String(valor).replace(/\D/g, '');
  if (!digitos) return '';

  // Remove o código do Brasil quando presente
  if ((digitos.length === 12 || digitos.length === 13) && digitos.startsWith('55')) {
    digitos = digitos.slice(2);
  }

  if (digitos.length === 11) {
    return `(${digitos.slice(0, 2)})${digitos.slice(2, 7)}-${digitos.slice(7)}`;
  }

  if (digitos.length === 10) {
    return `(${digitos.slice(0, 2)})${digitos.slice(2, 6)}-${digitos.slice(6)}`;
  }

  return String(valor);
}

// Máscara progressiva enquanto o usuário digita: (xx)xxxxx-xxxx
// Com 10 dígitos vira (xx)xxxx-xxxx; com 11, (xx)xxxxx-xxxx.
export function formatarTelefoneParcial(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 11);
  if (!digitos) return '';

  if (digitos.length <= 2) return `(${digitos}`;
  if (digitos.length <= 6) return `(${digitos.slice(0, 2)})${digitos.slice(2)}`;
  if (digitos.length <= 10) return `(${digitos.slice(0, 2)})${digitos.slice(2, 6)}-${digitos.slice(6)}`;

  return `(${digitos.slice(0, 2)})${digitos.slice(2, 7)}-${digitos.slice(7)}`;
}

// Liga a máscara em um <input>, preservando a posição do cursor.
export function ligarMascaraTelefone(input) {
  if (!input) return;

  const aplicar = () => {
    const bruto = input.value;
    const caret = input.selectionStart ?? bruto.length;
    const digitosAntes = bruto.slice(0, caret).replace(/\D/g, '').length;

    const formatado = formatarTelefoneParcial(bruto);
    input.value = formatado;

    // Reposiciona o cursor depois do mesmo número de dígitos
    let pos = 0;
    let vistos = 0;
    while (pos < formatado.length && vistos < digitosAntes) {
      if (/\d/.test(formatado[pos])) vistos++;
      pos++;
    }
    input.setSelectionRange(pos, pos);
  };

  input.maxLength = 15;
  input.addEventListener('input', aplicar);
  input.addEventListener('blur', aplicar);
}

// Mantém apenas os dígitos (usado antes de enviar para a API).
export function apenasDigitos(valor) {
  return String(valor || '').replace(/\D/g, '');
}

// Telefone digitado é válido? Vazio é aceito, pois o campo é opcional.
export function telefoneValido(valor) {
  const digitos = apenasDigitos(valor);
  return digitos === '' || (digitos.length >= 10 && digitos.length <= 13);
}
