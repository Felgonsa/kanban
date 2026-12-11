// src/Corretores.js — cadastro de corretores (nome + telefone)
import { useCallback, useEffect, useState } from 'react';
import { FaEdit, FaPlus, FaTrashAlt, FaWhatsapp } from 'react-icons/fa';
import Swal from 'sweetalert2';
import './Corretores.css';
import { apenasDigitos, formatarTelefone, ligarMascaraTelefone } from './utils/telefone';

const API_BASE_URL = process.env.REACT_APP_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

// Escapa texto para uso dentro de atributos HTML (value="...").
function escaparAtributo(valor) {
  return String(valor ?? '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function Corretores() {
  const [corretores, setCorretores] = useState([]);
  const [loading, setLoading] = useState(true);

  const carregar = useCallback(async () => {
    try {
      const resposta = await fetch(`${API_BASE_URL}/corretores`);
      if (!resposta.ok) throw new Error('Falha ao buscar corretores.');
      setCorretores(await resposta.json());
    } catch (error) {
      console.error('Erro ao buscar corretores:', error);
      Swal.fire('Erro', 'Não foi possível carregar os corretores.', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    carregar();
  }, [carregar]);

  function abrirFormulario(corretor) {
    const editando = Boolean(corretor);

    Swal.fire({
      title: editando ? 'Editar corretor' : 'Novo corretor',
      html: `
        <div class="corretores-form">
          <label class="corretores-label" for="corretor-nome">Nome</label>
          <input id="corretor-nome" class="swal2-input" placeholder="Nome do corretor"
                 autocomplete="off" value="${escaparAtributo(corretor?.nome)}">

          <label class="corretores-label" for="corretor-telefone">Telefone</label>
          <input id="corretor-telefone" type="tel" class="swal2-input"
                 placeholder="Telefone (xx)xxxxx-xxxx" autocomplete="off"
                 value="${escaparAtributo(formatarTelefone(corretor?.telefone))}">
        </div>
      `,
      didOpen: () => {
        ligarMascaraTelefone(document.getElementById('corretor-telefone'));
        document.getElementById('corretor-nome').focus();
      },
      showCancelButton: true,
      confirmButtonText: editando ? 'Salvar' : 'Cadastrar',
      cancelButtonText: 'Cancelar',
      focusConfirm: false,
      preConfirm: () => {
        const nome = document.getElementById('corretor-nome').value.trim();
        const telefone = document.getElementById('corretor-telefone').value;
        const digitos = apenasDigitos(telefone);

        if (!nome) {
          Swal.showValidationMessage('Informe o nome do corretor.');
          return false;
        }

        if (digitos.length < 10 || digitos.length > 13) {
          Swal.showValidationMessage('Telefone inválido. Use DDD + número (10 ou 11 dígitos).');
          return false;
        }

        return { nome, telefone: digitos };
      }
    }).then(async (resultado) => {
      if (!resultado.isConfirmed || !resultado.value) return;

      try {
        const url = editando
          ? `${API_BASE_URL}/corretores/${corretor.id}`
          : `${API_BASE_URL}/corretores`;

        const resposta = await fetch(url, {
          method: editando ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(resultado.value)
        });

        if (!resposta.ok) {
          const texto = await resposta.text();
          throw new Error(texto || 'Não foi possível salvar o corretor.');
        }

        await carregar();

        Swal.fire({
          toast: true,
          position: 'bottom-end',
          icon: 'success',
          title: editando ? 'Corretor atualizado!' : 'Corretor cadastrado!',
          showConfirmButton: false,
          timer: 2500,
          timerProgressBar: true
        });
      } catch (error) {
        console.error('Erro ao salvar corretor:', error);
        Swal.fire('Erro', error.message, 'error');
      }
    });
  }

  async function excluir(corretor) {
    const confirmacao = await Swal.fire({
      title: 'Excluir corretor?',
      html: `Os cards de <strong>${escaparAtributo(corretor.nome)}</strong> continuarão com o nome,
             mas não poderão avisar esse corretor pelo WhatsApp.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonText: 'Sim, excluir',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#d33'
    });

    if (!confirmacao.isConfirmed) return;

    try {
      const resposta = await fetch(`${API_BASE_URL}/corretores/${corretor.id}`, {
        method: 'DELETE'
      });

      if (!resposta.ok) {
        const texto = await resposta.text();
        throw new Error(texto || 'Não foi possível excluir o corretor.');
      }

      await carregar();
    } catch (error) {
      console.error('Erro ao excluir corretor:', error);
      Swal.fire('Erro', error.message, 'error');
    }
  }

  if (loading) {
    return (
      <div className="corretores-container">
        <p className="loading">Carregando corretores...</p>
      </div>
    );
  }

  return (
    <div className="corretores-container">
      <div className="corretores-header">
        <div>
          <h1>Corretores</h1>
          <p className="corretores-subtitle">
            Cadastre o nome e o WhatsApp de cada corretor. No card, digite o nome para vincular.
          </p>
        </div>

        <button type="button" className="corretores-add-btn" onClick={() => abrirFormulario(null)}>
          <FaPlus /> Novo corretor
        </button>
      </div>

      {corretores.length === 0 ? (
        <div className="corretores-empty">
          Nenhum corretor cadastrado ainda. Clique em <strong>Novo corretor</strong> para começar.
        </div>
      ) : (
        <div className="corretores-table-wrapper">
          <table className="corretores-table">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Telefone</th>
                <th className="corretores-col-actions">Ações</th>
              </tr>
            </thead>
            <tbody>
              {corretores.map(corretor => (
                <tr key={corretor.id}>
                  <td>{corretor.nome}</td>
                  <td>
                    <FaWhatsapp className="corretores-whatsapp" />
                    {formatarTelefone(corretor.telefone)}
                  </td>
                  <td className="corretores-col-actions">
                    <div className="corretores-row-actions">
                      <button type="button" className="action-button" onClick={() => abrirFormulario(corretor)} title="Editar corretor">
                        <FaEdit />
                      </button>
                      <button type="button" className="action-button action-danger" onClick={() => excluir(corretor)} title="Excluir corretor">
                        <FaTrashAlt />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default Corretores;
