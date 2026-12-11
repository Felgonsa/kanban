// corretores.js — cadastro de corretores (nome + telefone)
const express = require('express');
const router = express.Router();
const pool = require('./db');

// Nome: obrigatório, sem espaços extras, até 100 caracteres.
function parseNome(value) {
  const nome = String(value || '').trim().replace(/\s+/g, ' ');
  if (!nome) return { ok: false, motivo: 'Informe o nome do corretor.' };
  if (nome.length > 100) return { ok: false, motivo: 'O nome deve ter no máximo 100 caracteres.' };
  return { ok: true, value: nome };
}

// Telefone: obrigatório, apenas dígitos, de 10 a 13 caracteres.
function parseTelefone(value) {
  const digitos = String(value || '').replace(/\D/g, '');
  if (!digitos) return { ok: false, motivo: 'Informe o telefone do corretor.' };
  if (digitos.length < 10 || digitos.length > 13) {
    return { ok: false, motivo: 'Telefone inválido. Use DDD + número (10 ou 11 dígitos).' };
  }
  return { ok: true, value: digitos };
}

function ehNomeDuplicado(error) {
  return error && error.code === '23505';
}

// Listar corretores em ordem alfabética
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT id, nome, telefone FROM corretores ORDER BY nome ASC'
    );
    res.json(result.rows);
  } catch (error) {
    console.error('Erro ao buscar corretores:', error.message);
    res.status(500).send('Erro ao buscar corretores.');
  }
});

// Cadastrar corretor
router.post('/', async (req, res) => {
  const nome = parseNome(req.body.nome);
  const telefone = parseTelefone(req.body.telefone);

  if (!nome.ok) return res.status(400).send(nome.motivo);
  if (!telefone.ok) return res.status(400).send(telefone.motivo);

  try {
    const result = await pool.query(
      'INSERT INTO corretores (nome, telefone) VALUES ($1, $2) RETURNING id, nome, telefone',
      [nome.value, telefone.value]
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    if (ehNomeDuplicado(error)) {
      return res.status(409).send('Já existe um corretor cadastrado com esse nome.');
    }
    console.error('Erro ao criar corretor:', error.message);
    res.status(500).send('Erro ao cadastrar corretor.');
  }
});

// Editar corretor (se o nome mudar, atualiza também os cards que usam o nome antigo)
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const nome = parseNome(req.body.nome);
  const telefone = parseTelefone(req.body.telefone);

  if (!nome.ok) return res.status(400).send(nome.motivo);
  if (!telefone.ok) return res.status(400).send(telefone.motivo);

  let client;
  try {
    client = await pool.connect();
    await client.query('BEGIN');

    const atual = await client.query('SELECT nome FROM corretores WHERE id = $1', [id]);
    if (atual.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).send('Corretor não encontrado.');
    }

    const nomeAntigo = atual.rows[0].nome;

    const result = await client.query(
      'UPDATE corretores SET nome = $1, telefone = $2 WHERE id = $3 RETURNING id, nome, telefone',
      [nome.value, telefone.value, id]
    );

    if (nomeAntigo !== nome.value) {
      await client.query(
        `UPDATE fluxo
            SET corretor = $1
          WHERE lower(trim(corretor)) = lower(trim($2))`,
        [nome.value, nomeAntigo]
      );
    }

    await client.query('COMMIT');
    res.json(result.rows[0]);
  } catch (error) {
    if (client) {
      try { await client.query('ROLLBACK'); } catch (_) { /* ignora */ }
    }
    if (ehNomeDuplicado(error)) {
      return res.status(409).send('Já existe um corretor cadastrado com esse nome.');
    }
    console.error('Erro ao atualizar corretor:', error.message);
    res.status(500).send('Erro ao atualizar corretor.');
  } finally {
    if (client) client.release();
  }
});

// Excluir corretor (os cards mantêm o nome, mas deixam de ter telefone para aviso)
router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const result = await pool.query('DELETE FROM corretores WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).send('Corretor não encontrado.');
    }
    res.sendStatus(204);
  } catch (error) {
    console.error('Erro ao excluir corretor:', error.message);
    res.status(500).send('Erro ao excluir corretor.');
  }
});

module.exports = router;
