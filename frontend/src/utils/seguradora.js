export const SEGURADORAS = ['Allianz', 'HDI', 'Yelum', 'Porto', 'Particular', 'Azul', 'Itaú'];

// Gera os <option> da seguradora, já marcando a opção atual.
export function opcoesSeguradora(selecionada) {
  const atual = String(selecionada || '');

  return SEGURADORAS
    .map(s => `<option value="${s}"${s === atual ? ' selected' : ''}>${s}</option>`)
    .join('');
}
