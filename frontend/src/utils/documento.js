// Utilitários de formatação usados no termo de quitação.

// 'YYYY-MM-DD' (ou com hora) -> 'DD/MM/YYYY'. Devolve '' quando não há data.
export function formatarDataBR(iso) {
  const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '';

  return `${match[3]}/${match[2]}/${match[1]}`;
}

// 2257.2 -> 'R$ 2.257,20'. Vazio/inválido -> ''.
export function formatarMoeda(valor) {
  if (valor === undefined || valor === null || valor === '') return '';

  const numero = Number(valor);
  if (!Number.isFinite(numero)) return '';

  return numero.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

// '12345678901' -> '123.456.789-01' (progressivo, para digitar).
export function formatarCpf(valor) {
  const digitos = String(valor || '').replace(/\D/g, '').slice(0, 11);

  if (digitos.length <= 3) return digitos;
  if (digitos.length <= 6) return `${digitos.slice(0, 3)}.${digitos.slice(3)}`;
  if (digitos.length <= 9) {
    return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6)}`;
  }

  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

// Aplica a máscara de CPF enquanto o usuário digita.
export function ligarMascaraCpf(input) {
  if (!input) return;

  input.addEventListener('input', () => {
    const formatado = formatarCpf(input.value);
    if (input.value !== formatado) input.value = formatado;
  });
}

// Valor para <input type="date"> ('YYYY-MM-DD'), a partir do que vem da API.
export function paraInputDate(iso) {
  const match = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
  return match ? `${match[1]}-${match[2]}-${match[3]}` : '';
}
