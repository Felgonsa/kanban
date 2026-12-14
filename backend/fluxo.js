const express = require('express');
const router = express.Router();
const pool = require('./db');

// Normaliza uma data para o formato ISO (YYYY-MM-DD).
// Aceita 'YYYY-MM-DD' (com ou sem hora) e 'DD/MM/YYYY'.
// Retorna null se a data for inválida.
function normalizeDate(value) {
  if (!value) return null;

  const texto = String(value).trim();
  let iso = null;

  const isoMatch = texto.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    iso = `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  } else {
    const brMatch = texto.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (brMatch) {
      iso = `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
    }
  }

  if (!iso) return null;

  // Rejeita datas impossíveis (ex: 31/02/2026)
  const [ano, mes, dia] = iso.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  const valida =
    data.getUTCFullYear() === ano &&
    data.getUTCMonth() === mes - 1 &&
    data.getUTCDate() === dia;

  return valida ? iso : null;
}

// Normaliza o telefone para apenas dígitos.
// Vazio/ausente vira null (campo opcional); fora de 10 a 13 dígitos é inválido.
function parsePhone(value) {
  if (value === undefined || value === null) return { ok: true, value: null };

  const digitos = String(value).replace(/\D/g, '');
  if (digitos === '') return { ok: true, value: null };
  if (digitos.length < 10 || digitos.length > 13) return { ok: false, value: null };

  return { ok: true, value: digitos };
}

// Seguradoras aceitas pelo sistema
const SEGURADORAS = ['Allianz', 'HDI', 'Yelum', 'Porto', 'Particular', 'Azul', 'Itaú'];
const LISTA_SEGURADORAS = `Seguradora inválida. Use: ${SEGURADORAS.join(', ')}.`;

// Compara ignorando acentos e maiúsculas: "itau" e "ITAÚ" viram "itau".
function normalizarTexto(valor) {
  return String(valor || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

// Valida/limpa a seguradora (aceita qualquer capitalização e devolve o nome padrão).
function parseSeguradora(value) {
  if (value === undefined || value === null) return { ok: true, informed: false, value: null };

  const texto = String(value).trim();
  if (texto === '') return { ok: true, informed: true, value: null };

  const encontrada = SEGURADORAS.find(s => normalizarTexto(s) === normalizarTexto(texto));
  return encontrada
    ? { ok: true, informed: true, value: encontrada }
    : { ok: false, informed: true, value: null };
}

const PLACA_FORMATADA = /^[A-Z0-9]{3}-[A-Z0-9]{4}$/;

// Padroniza a placa para 'XXX-XXXX' (letras ou números, sem restrição de padrão).
function parsePlaca(value) {
  const limpa = String(value || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

  if (limpa.length !== 7) {
    return { ok: false, value: null, motivo: 'Placa inválida. Informe 7 caracteres, como ABC-1234.' };
  }

  const formatada = `${limpa.slice(0, 3)}-${limpa.slice(3)}`;

  if (!PLACA_FORMATADA.test(formatada)) {
    return { ok: false, value: null, motivo: 'Placa inválida. Informe 7 caracteres, como ABC-1234.' };
  }

  return { ok: true, value: formatada };
}

// Adiciona o código do Brasil (55) quando o número foi digitado sem ele.
function paraNumeroWhatsapp(telefone) {
  const digitos = String(telefone).replace(/\D/g, '');

  if (digitos.startsWith('55') && (digitos.length === 12 || digitos.length === 13)) {
    return digitos;
  }
  if (digitos.length === 10 || digitos.length === 11) {
    return `55${digitos}`;
  }
  return digitos;
}

// Texto opcional, já sem espaços nas pontas. Retorna null quando vazio.
function parseTexto(value, limite) {
  if (value === undefined || value === null) return { ok: true, value: null };

  const texto = String(value).trim();
  if (texto === '') return { ok: true, value: null };
  if (texto.length > limite) return { ok: false, value: null };

  return { ok: true, value: texto };
}

// Ano do veículo (ex.: 2019).
function parseAno(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { ok: true, value: null };
  }

  const numero = Number(String(value).trim());
  if (!Number.isInteger(numero) || numero < 1900 || numero > 2100) {
    return { ok: false, value: null };
  }

  return { ok: true, value: numero };
}

// Valor em reais. Aceita 2257.2, "2257,20", "2.257,20" e "R$ 2.257,20".
function parseMoeda(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { ok: true, value: null };
  }

  let texto = String(value).trim().replace(/[^\d,.-]/g, '');

  // "abc" ou "R$" sozinhos não podem virar 0.
  if (!/\d/.test(texto)) {
    return { ok: false, value: null };
  }

  if (texto.includes(',')) {
    texto = texto.replace(/\./g, '').replace(',', '.');
  }

  const numero = Number(texto);

  if (!Number.isFinite(numero) || numero < 0 || numero > 99999999) {
    return { ok: false, value: null };
  }

  return { ok: true, value: Number(numero.toFixed(2)) };
}

// CPF guardado só com dígitos (11) ou vazio.
function parseCpf(value) {
  if (value === undefined || value === null || String(value).trim() === '') {
    return { ok: true, value: null };
  }

  const digitos = String(value).replace(/\D/g, '');
  if (digitos.length !== 11) return { ok: false, value: null };

  return { ok: true, value: digitos };
}

// Campos do termo de quitação, na ordem usada pelos comandos SQL.
const CAMPOS_DADOS_TERMO = ['segurado', 'marca', 'sinistro', 'chassi', 'cor', 'ano',
  'franquia', 'data_ocorrencia', 'cpf', 'terceiro'];

// Lê e valida os dados do termo enviados junto com o card (cadastro/edição).
// `informado` indica se o corpo trouxe algum desses campos: assim, quem só move
// o card entre as colunas não apaga o que já estava salvo.
function lerDadosTermo(body) {
  const informado = CAMPOS_DADOS_TERMO.some(
    campo => Object.prototype.hasOwnProperty.call(body, campo)
  );

  const segurado = parseTexto(body.segurado, 120);
  const marca = parseTexto(body.marca, 40);
  const sinistro = parseTexto(body.sinistro, 50);
  const chassi = parseTexto(body.chassi, 30);
  const cor = parseTexto(body.cor, 40);
  const ano = parseAno(body.ano);
  const franquia = parseMoeda(body.franquia);
  const cpf = parseCpf(body.cpf);
  const terceiro = parseTexto(body.terceiro, 120);

  const dataInformada = body.data_ocorrencia !== undefined
    && body.data_ocorrencia !== null
    && String(body.data_ocorrencia).trim() !== '';
  const dataOcorrencia = dataInformada ? normalizeDate(body.data_ocorrencia) : null;

  let erro = null;

  if (!segurado.ok) {
    erro = 'Nome do segurado muito longo (máximo 120 caracteres).';
  } else if (!marca.ok) {
    erro = 'Marca muito longa (máximo 40 caracteres).';
  } else if (!sinistro.ok) {
    erro = 'Número do sinistro muito longo (máximo 50 caracteres).';
  } else if (!chassi.ok) {
    erro = 'Chassi muito longo (máximo 30 caracteres).';
  } else if (!cor.ok) {
    erro = 'Cor muito longa (máximo 40 caracteres).';
  } else if (!ano.ok) {
    erro = 'Ano inválido. Informe um ano entre 1900 e 2100.';
  } else if (!franquia.ok) {
    erro = 'Franquia inválida. Exemplo: 2.257,20';
  } else if (dataInformada && !dataOcorrencia) {
    erro = 'Data da ocorrência inválida.';
  } else if (!cpf.ok) {
    erro = 'CPF inválido. Informe os 11 dígitos.';
  } else if (!terceiro.ok) {
    erro = 'Nome do terceiro muito longo (máximo 120 caracteres).';
  }

  if (erro) return { ok: false, erro, informado };

  return {
    ok: true,
    informado,
    valores: [
      segurado.value,
      marca.value ? marca.value.toUpperCase() : null,
      sinistro.value,
      chassi.value ? chassi.value.toUpperCase() : null,
      cor.value ? cor.value.toUpperCase() : null,
      ano.value,
      franquia.value,
      dataOcorrencia,
      cpf.value,
      terceiro.value
    ]
  };
}

// Configuração da Evolution API (WhatsApp)
const EVOLUTION_URL = (process.env.EVOLUTION_API_URL || 'http://127.0.0.1:8080').replace(/\/+$/, '');
const EVOLUTION_KEY = process.env.EVOLUTION_API_KEY || '';
const EVOLUTION_INSTANCE = process.env.EVOLUTION_INSTANCE || 'whatsapp';

// Campos usados pelo termo de quitação.
// Ficam juntos para as consultas devolverem sempre o mesmo formato.
const CAMPOS_TERMO = `
  f.segurado, f.marca, f.sinistro, f.chassi, f.cor, f.ano, f.franquia,
  TO_CHAR(f.data_ocorrencia, 'YYYY-MM-DD') AS data_ocorrencia,
  f.cpf, f.terceiro
`;

// Listar todos os fluxos
router.get('/', async (req, res) => {
  try {
   const result = await pool.query(`
      SELECT 
        f.id, f.cliente, f.corretor, f.seguradora, f.carro, f.placa, f.status, f.telefone,
        TO_CHAR(f.previsao, 'YYYY-MM-DD') AS previsao,
        c.telefone AS corretor_telefone,
        ${CAMPOS_TERMO}
      FROM fluxo f
      LEFT JOIN corretores c ON lower(c.nome) = lower(trim(f.corretor))
      WHERE f.status NOT IN ('entregue', 'concluido')  
      ORDER BY f.id ASC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erro ao buscar fluxos');
  }
});


router.post('/', async (req, res) => {
  const { cliente, carro, status, previsao } = req.body;
  const corretor = String(req.body.corretor || '').trim() || null;
  const telefone = parsePhone(req.body.telefone);
  const seguradora = parseSeguradora(req.body.seguradora);
  const placa = parsePlaca(req.body.placa);

  const previsaoISO = normalizeDate(previsao);

  if (!cliente || !carro || !status || !previsaoISO) {
    return res.status(400).send('Dados inválidos: cliente, veículo, seção e previsão são obrigatórios.');
  }

  if (!placa.ok) {
    return res.status(400).send(placa.motivo);
  }

  if (!seguradora.ok || !seguradora.value) {
    return res.status(400).send(LISTA_SEGURADORAS);
  }

  const dataTermo = lerDadosTermo(req.body);

  if (!telefone.ok) {
    return res.status(400).send('Telefone inválido. Use DDD + número (10 ou 11 dígitos).');
  }

  if (!dataTermo.ok) {
    return res.status(400).send(dataTermo.erro);
  }

  try {
    const coluna = await pool.query('SELECT 1 FROM colunas WHERE id = $1', [status]);
    if (coluna.rows.length === 0) {
      return res.status(400).send('Seção inválida.');
    }

    const result = await pool.query(
      `WITH novo AS (
         INSERT INTO fluxo (cliente, corretor, seguradora, carro, placa, status, previsao, telefone,
                            segurado, marca, sinistro, chassi, cor, ano, franquia, data_ocorrencia,
                            cpf, terceiro)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8,
                 $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
         RETURNING *
       )
       SELECT n.*, c.telefone AS corretor_telefone
         FROM novo n
         LEFT JOIN corretores c ON lower(c.nome) = lower(trim(n.corretor))`,
      [String(cliente).trim(), corretor, seguradora.value, String(carro).trim(),
        placa.value, status, previsaoISO, telefone.value, ...dataTermo.valores]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erro ao criar fluxo');
  }
});



// Atualizar um fluxo
router.put('/:id', async (req, res) => {
    const { id } = req.params;
    const { cliente, carro, placa, status, previsao, data_entrega } = req.body;

    if (!status) {
        return res.status(400).send('O campo status é obrigatório.');
    }

    try {
        // Valida a coluna de destino para evitar cards que "desaparecem" do quadro
        if (status !== 'concluido') {
            const coluna = await pool.query('SELECT 1 FROM colunas WHERE id = $1', [status]);
            if (coluna.rows.length === 0) {
                return res.status(400).send('Coluna de destino inválida.');
            }
        }

        // Data de entrega: validada quando vem no corpo. Na edição de um card
        // já concluído o campo não é enviado, então a data existente é mantida.
        const entregaInformada = data_entrega !== undefined
            && data_entrega !== null
            && String(data_entrega).trim() !== '';
        const entregaISO = normalizeDate(data_entrega);

        if (entregaInformada && !entregaISO) {
            return res.status(400).send('Informe uma data de entrega válida para concluir o veículo.');
        }

        // Cenário 1: CONCLUIR um item (pelo check do card, sem os dados completos).
        if (status === 'concluido' && !cliente) {
            await pool.query(
                'UPDATE fluxo SET status = $1, data_entrega = COALESCE($2::date, data_entrega) WHERE id = $3',
                [status, entregaISO, id]
            );
            return res.status(204).send();
        }

        // Cenário 2: ALTERAR APENAS O STATUS (arrastar no quadro ou reativar)
        // Identificado pela ausência dos dados do card no corpo da requisição.
        if (!cliente) {
            await pool.query(
                'UPDATE fluxo SET status = $1, data_entrega = NULL WHERE id = $2',
                [status, id]
            );
            return res.status(204).send();
        }

        // Cenário 3: EDIÇÃO NORMAL do card
        // (o arrastar no quadro também cai aqui, pois o front envia o card completo)
        const previsaoISO = normalizeDate(previsao);
        const previsaoInformada = previsao !== undefined && previsao !== null && previsao !== '';

        if (previsaoInformada && !previsaoISO) {
            return res.status(400).send('Informe uma data de previsão válida.');
        }

        // O telefone só é alterado quando o campo é enviado, para não apagar
        // o número em atualizações que não o incluem.
        const telefoneInformado = Object.prototype.hasOwnProperty.call(req.body, 'telefone');
        const telefone = parsePhone(req.body.telefone);

        if (telefoneInformado && !telefone.ok) {
            return res.status(400).send('Telefone inválido. Use DDD + número (10 ou 11 dígitos).');
        }

        // Corretor e seguradora seguem a mesma regra: só mudam se vierem no corpo.
        const corretorInformado = Object.prototype.hasOwnProperty.call(req.body, 'corretor');
        const corretor = corretorInformado ? (String(req.body.corretor || '').trim() || null) : null;

        const seguradoraInformada = Object.prototype.hasOwnProperty.call(req.body, 'seguradora');
        const seguradora = parseSeguradora(req.body.seguradora);

        if (seguradoraInformada && !seguradora.ok) {
            return res.status(400).send(LISTA_SEGURADORAS);
        }

        // Padroniza quando possível; se não der, mantém o texto enviado.
        const placaNormalizada = parsePlaca(placa);
        const placaFinal = placaNormalizada.ok
            ? placaNormalizada.value
            : String(placa || '').trim().toUpperCase();

        // Dados do termo que vieram junto com o card (podem vir vazios).
        const dataTermo = lerDadosTermo(req.body);

        if (!dataTermo.ok) {
            return res.status(400).send(dataTermo.erro);
        }

        await pool.query(
            `UPDATE fluxo
                SET cliente = $1, carro = $2, placa = $3, status = $4::text,
                    previsao = COALESCE($5::date, previsao),
                    telefone = CASE WHEN $6 THEN $7 ELSE telefone END,
                    corretor = CASE WHEN $8 THEN $9 ELSE corretor END,
                    seguradora = CASE WHEN $10 THEN $11 ELSE seguradora END,
                    data_entrega = CASE
                        WHEN $13::date IS NOT NULL THEN $13::date
                        WHEN $4::text = 'concluido' THEN data_entrega
                        ELSE NULL
                    END
              WHERE id = $12`,
            [cliente, carro, placaFinal, status, previsaoISO, telefoneInformado, telefone.value,
                corretorInformado, corretor, seguradoraInformada, seguradora.value, id,
                entregaISO]
        );

        // Os dados do termo só são gravados quando algum deles veio no corpo.
        if (dataTermo.informado) {
            await pool.query(
                `UPDATE fluxo
                    SET segurado = $1,
                        marca = $2,
                        sinistro = $3,
                        chassi = $4,
                        cor = $5,
                        ano = $6,
                        franquia = $7,
                        data_ocorrencia = $8,
                        cpf = $9,
                        terceiro = $10
                  WHERE id = $11`,
                [...dataTermo.valores, id]
            );
        }

        res.status(204).send();
    } catch (error) {
        console.error('Erro ao atualizar fluxo:', error.message);
        res.status(500).send('Erro no servidor ao atualizar o fluxo.');
    }
});

// Traduz o retorno da Evolution API em uma mensagem clara para o usuário.
function descreverErroEvolution(status, corpo) {
    try {
        const json = JSON.parse(corpo);
        const detalhe = json?.response?.message?.[0] || json?.message?.[0];

        if (detalhe && detalhe.exists === false) {
            return `O número ${detalhe.number || ''} não existe no WhatsApp. Confira o telefone cadastrado.`;
        }
    } catch (_) {
        // corpo não é JSON: usa a mensagem genérica abaixo
    }

    return `A Evolution API recusou o envio (HTTP ${status}). Verifique se o WhatsApp está conectado no painel.`;
}

// Envia um texto por WhatsApp e devolve { ok, numero, erro? }.
async function enviarWhatsapp(telefone, mensagem) {
    const numero = paraNumeroWhatsapp(telefone);

    try {
        const resposta = await fetch(
            `${EVOLUTION_URL}/message/sendText/${encodeURIComponent(EVOLUTION_INSTANCE)}`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    apikey: EVOLUTION_KEY,
                },
                body: JSON.stringify({
                    number: numero,
                    text: mensagem,
                    delay: 1200,
                    linkPreview: false,
                }),
            }
        );

        const corpo = await resposta.text();

        if (!resposta.ok) {
            console.error('Evolution API recusou o envio:', resposta.status, corpo);
            return { ok: false, numero, erro: descreverErroEvolution(resposta.status, corpo) };
        }

        return { ok: true, numero };
    } catch (error) {
        console.error('Erro ao falar com a Evolution API:', error.message);
        return {
            ok: false,
            numero,
            erro: `Não foi possível falar com a Evolution API (${EVOLUTION_URL}).`,
        };
    }
}

// Enviar mensagem de WhatsApp para o cliente e/ou para o corretor do card.
// Corpo aceito: { mensagem, mensagemCorretor, enviarCorretor }.
router.post('/:id/whatsapp', async (req, res) => {
    const { id } = req.params;
    const mensagem = String(req.body.mensagem || '').trim();
    const mensagemCorretor = String(req.body.mensagemCorretor || '').trim();
    const enviarCorretor = req.body.enviarCorretor === true || req.body.enviarCorretor === 'true';

    try {
        const result = await pool.query(
            `SELECT f.telefone, f.corretor, c.telefone AS corretor_telefone
               FROM fluxo f
               LEFT JOIN corretores c ON lower(c.nome) = lower(trim(f.corretor))
              WHERE f.id = $1`,
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).send('Card não encontrado.');
        }

        const { telefone, corretor, corretor_telefone } = result.rows[0];

        if (!telefone && !enviarCorretor) {
            return res.status(400).send('Este card não tem telefone cadastrado.');
        }

        if (telefone && !mensagem) {
            return res.status(400).send('A mensagem não pode estar vazia.');
        }

        if (enviarCorretor && !corretor) {
            return res.status(400).send('Este card não tem corretor definido.');
        }

        if (enviarCorretor && !corretor_telefone) {
            return res.status(400).send(
                `O corretor "${corretor}" não está cadastrado com telefone na aba Corretores.`
            );
        }

        if (enviarCorretor && !mensagemCorretor) {
            return res.status(400).send('A mensagem para o corretor não pode estar vazia.');
        }

        const retorno = { cliente: null, corretor: null };

        if (telefone && mensagem) {
            const envio = await enviarWhatsapp(telefone, mensagem);
            retorno.cliente = {
                solicitado: true,
                enviado: envio.ok,
                numero: envio.numero,
                ...(envio.erro ? { erro: envio.erro } : {}),
            };
        }

        if (enviarCorretor) {
            const envio = await enviarWhatsapp(corretor_telefone, mensagemCorretor);
            retorno.corretor = {
                solicitado: true,
                enviado: envio.ok,
                numero: envio.numero,
                ...(envio.erro ? { erro: envio.erro } : {}),
            };
        }

        const solicitados = [retorno.cliente, retorno.corretor].filter(Boolean);
        const algumEnviado = solicitados.some(item => item.enviado);

        if (!algumEnviado) {
            const erros = solicitados.map(item => item.erro).filter(Boolean).join(' ');
            return res.status(502).send(erros || 'Não foi possível enviar a mensagem.');
        }

        res.json(retorno);
    } catch (error) {
        console.error('Erro ao enviar mensagem:', error.message);
        res.status(502).send('Não foi possível falar com a Evolution API. Ela está rodando em ' + EVOLUTION_URL + '?');
    }
});

// Deletar fluxo
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await pool.query('DELETE FROM fluxo WHERE id = $1', [id]);
    res.sendStatus(204);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erro ao deletar fluxo');
  }
});

router.get('/concluidos', async (req, res) => {
  try {
    // Usaremos a coluna 'data_entrega', que precisaremos criar.
    const result = await pool.query(`
      SELECT 
        f.id, f.cliente, f.corretor, f.seguradora, f.carro, f.placa, 
        TO_CHAR(f.data_entrega, 'DD/MM/YYYY') AS data_entrega,
        c.telefone AS corretor_telefone,
        ${CAMPOS_TERMO}
      FROM fluxo f
      LEFT JOIN corretores c ON lower(c.nome) = lower(trim(f.corretor))
      WHERE f.status = 'concluido'
      ORDER BY f.data_entrega DESC
    `);
    res.json(result.rows);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Erro ao buscar fluxos concluídos');
  }
});

// Buscar um card específico (usado pela tela de impressão do termo).
// Fica depois de /concluidos para não capturar essa rota.
router.get('/:id', async (req, res) => {
  const { id } = req.params;

  if (!/^\d+$/.test(id)) {
    return res.status(400).send('Card inválido.');
  }

  try {
    const result = await pool.query(
      `SELECT
         f.id, f.cliente, f.corretor, f.seguradora, f.carro, f.placa, f.status, f.telefone,
         TO_CHAR(f.previsao, 'YYYY-MM-DD') AS previsao,
         TO_CHAR(f.data_entrega, 'YYYY-MM-DD') AS data_entrega,
         c.telefone AS corretor_telefone,
         ${CAMPOS_TERMO}
       FROM fluxo f
       LEFT JOIN corretores c ON lower(c.nome) = lower(trim(f.corretor))
       WHERE f.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Card não encontrado.');
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error('Erro ao buscar card:', error.message);
    res.status(500).send('Erro ao buscar o card.');
  }
});

module.exports = router;
