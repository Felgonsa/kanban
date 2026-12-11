// Padroniza a placa enquanto o usuário digita: maiúsculas, apenas letras/números
// e hífen depois dos 3 primeiros caracteres.
// Ex.: "abc1234" -> "ABC-1234"
export function formatarPlaca(valor) {
  const limpo = String(valor || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 7);
  return limpo.length > 3 ? `${limpo.slice(0, 3)}-${limpo.slice(3)}` : limpo;
}

// Formato aceito: 3 caracteres + hífen + 4 caracteres (letras ou números).
export const PLACA_FORMATADA = /^[A-Z0-9]{3}-[A-Z0-9]{4}$/;

export function placaValida(valor) {
  return PLACA_FORMATADA.test(formatarPlaca(valor));
}

// Liga a máscara em um <input>, preservando a posição do cursor.
export function ligarMascaraPlaca(input) {
  if (!input) return;

  const aplicar = () => {
    const bruto = input.value;
    const caret = input.selectionStart ?? bruto.length;
    const antes = bruto.slice(0, caret).replace(/[^A-Za-z0-9]/g, '').length;

    const formatada = formatarPlaca(bruto);
    input.value = formatada;

    // +1 quando o hífen já entrou na frente do cursor
    const pos = Math.min(antes + (antes >= 3 ? 1 : 0), formatada.length);
    input.setSelectionRange(pos, pos);
  };

  input.maxLength = 8;
  input.addEventListener('input', aplicar);
  input.addEventListener('blur', aplicar);
}
