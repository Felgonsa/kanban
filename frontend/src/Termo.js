// src/Termo.js — termo de quitação pronto para impressão (A4)
import { useCallback, useEffect, useState } from 'react';
import { FaArrowLeft, FaEdit, FaPrint } from 'react-icons/fa';
import { useNavigate, useParams } from 'react-router-dom';
import Swal from 'sweetalert2';
import { abrirEdicaoCard } from './components/editarCard';
import { formatarCpf, formatarDataBR, formatarMoeda } from './utils/documento';
import './Termo.css';

const API_BASE_URL = process.env.REACT_APP_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

// Campos que costumam faltar, por modelo. Serve só para avisar na tela.
// Segurado e terceiro não entram: são opcionais e o segurado cai no nome do cliente.
const CAMPOS_YELUM = [
  ['marca', 'Marca'],
  ['sinistro', 'Nº do sinistro'],
  ['chassi', 'Chassi'],
  ['ano', 'Ano'],
  ['franquia', 'Franquia'],
  ['data_ocorrencia', 'Data da ocorrência']
];

const CAMPOS_ALLIANZ = [
  ['marca', 'Marca'],
  ['cor', 'Cor'],
  ['sinistro', 'Nº do sinistro'],
  ['franquia', 'Franquia']
];

function camposFaltantes(item, campos) {
  return campos
    .filter(([chave]) => {
      const valor = item[chave];
      return valor === null || valor === undefined || String(valor).trim() === '';
    })
    .map(([, rotulo]) => rotulo);
}

// Nome que sai no corpo do termo: o da seguradora do próprio card.
// "Allianz" vira "ALLIANZ SEGUROS"; "Porto Seguro" fica como está.
function nomeSeguradora(seguradora) {
  const nome = String(seguradora || '').trim().toUpperCase();
  if (!nome) return 'SEGURADORA';
  if (/SEGURO/.test(nome)) return nome;

  return `${nome} SEGUROS`;
}

function TermoYelum({ item }) {
  const modelo = item.carro || '';
  const segurado = item.segurado || item.cliente || '';

  return (
    <div className="termo-sheet termo-sheet-yelum">
      <img
        className="termo-yelum-logos"
        src="/termos/yelum-logos.png"
        alt="Yelum Seguradora, Indiana Seguros e Aliro Seguro"
      />

      <h1 className="termo-yelum-titulo">Termo de Quitação</h1>

      <div className="termo-yelum-linha termo-yelum-sinistro">
        <span className="termo-yelum-sinistro-num">
          Nº Sinistro: <span className="termo-preenchido">{item.sinistro || '\u00A0'}</span>
        </span>

        <span className="termo-marcador">
          <span className="termo-caixa" /> SEGURADO
        </span>

        <span className="termo-marcador">
          <span className="termo-caixa" /> TERCEIRO
        </span>
      </div>

      <div className="termo-yelum-linha termo-yelum-veiculo">
        <span>Marca: <span className="termo-preenchido">{item.marca || '\u00A0'}</span></span>
        <span>Modelo: <span className="termo-preenchido">{modelo || '\u00A0'}</span></span>
        <span>Ano: <span className="termo-preenchido">{item.ano || '\u00A0'}</span></span>
      </div>

      <div className="termo-yelum-linha termo-yelum-placa">
        <span>Placa: <span className="termo-preenchido">{item.placa || '\u00A0'}</span></span>
        <span>Chassi: <span className="termo-preenchido">{item.chassi || '\u00A0'}</span></span>
        <span>franquia: <span className="termo-preenchido">{formatarMoeda(item.franquia) || '\u00A0'}</span></span>
      </div>

      <p className="termo-yelum-texto">
        Recebi o veículo acima identificado, devidamente reparado dos danos sofridos,
        objeto do acidente ocorrido em{' '}
        <strong className="termo-preenchido termo-data-ocorrencia">
          {formatarDataBR(item.data_ocorrencia) || '\u00A0'}
        </strong>
        , outorgando à mais plena, geral e irrevogável quitação, para mais nada reclamar
        em juízo ou fora dele, ficando ainda a seguradora sub-rogada em todos os direitos
        e ações relativos ao referido sinistro.
      </p>

      <p className="termo-yelum-declaracoes">Declarações</p>

      <div className="termo-yelum-assinaturas">
        <div className="termo-yelum-data">Data: ____/_____/______</div>

        <div className="termo-yelum-assinatura">
          <div className="termo-linha-assinatura" />
          <span>Assinatura</span>
        </div>
      </div>

      <div className="termo-yelum-nome">
        <span>Nome: <span className="termo-preenchido termo-nome-valor">{segurado || '\u00A0'}</span></span>
        <span>CPF: <span className="termo-preenchido">{formatarCpf(item.cpf) || '\u00A0'}</span></span>
      </div>
    </div>
  );
}

function TermoAllianz({ item }) {
  const segurado = item.segurado || item.cliente || '';

  return (
    <div className="termo-sheet termo-sheet-allianz">
      <img
        className="termo-allianz-header"
        src="/termos/allianz-header.png"
        alt="Reparações Automotivas"
      />

      <div className="termo-allianz-corpo">
        <h1 className="termo-allianz-titulo">TERMO DE QUITAÇÃO</h1>

        <p className="termo-allianz-texto">
          Declaro(amos) ter recebido, nesta data, da {nomeSeguradora(item.seguradora)},
          por intermédio da oficina acima, o veículo de minha (nossa) propriedade e supra
          caracterizado, devidamente reparado, nada mais tendo a reclamar da referida
          Seguradora ou da Oficina reparadora, com fundamento no presente sinistro,
          ressalvados eventuais vícios redibitórios ou defeitos ocultos.
        </p>

        <div className="termo-allianz-campos">
          <p>Segurado: {segurado}</p>
          <p>Franquia: {formatarMoeda(item.franquia)}</p>
          <p>Terceiro: {item.terceiro || ''}</p>
          <p>Sinistro: {item.sinistro || ''}</p>

          <div className="termo-allianz-espaco" />

          <p>Marca: {item.marca || ''}</p>
          <p className="termo-allianz-dupla">
            <span>Veículo: {item.carro || ''}</span>
            <span>Cor: {item.cor || ''}</span>
          </p>
          <p>Placa: {item.placa || ''}</p>
        </div>

        <p className="termo-allianz-cidade">Campo Grande, Ms ____/_____/______</p>

        <div className="termo-allianz-assinatura">
          <div className="termo-linha-assinatura" />
          <span>Assinatura Segurado / Terceiro Ou Responsável</span>
        </div>
      </div>

      <img className="termo-allianz-footer" src="/termos/allianz-footer.png" alt="" />
    </div>
  );
}

function Termo() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [item, setItem] = useState(null);
  const [colunas, setColunas] = useState({});
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro('');

    try {
      const [resposta, respostaColunas] = await Promise.all([
        fetch(`${API_BASE_URL}/fluxos/${id}`),
        fetch(`${API_BASE_URL}/colunas`).catch(() => null)
      ]);

      if (!resposta.ok) {
        throw new Error(await resposta.text() || 'Não foi possível carregar o card.');
      }

      setItem(await resposta.json());

      if (respostaColunas && respostaColunas.ok) {
        const lista = await respostaColunas.json();
        const mapa = {};
        (Array.isArray(lista) ? lista : []).forEach(coluna => {
          mapa[coluna.id] = { name: coluna.nome };
        });
        setColunas(mapa);
      }
    } catch (error) {
      console.error('Erro ao carregar termo:', error);
      setErro(error.message || 'Não foi possível carregar o card.');
    } finally {
      setCarregando(false);
    }
  }, [id]);

  useEffect(() => {
    carregar();
  }, [carregar]);

  useEffect(() => {
    const anterior = document.title;
    document.title = 'Termo de quitação';
    document.body.classList.add('termo-print-body');

    return () => {
      document.title = anterior;
      document.body.classList.remove('termo-print-body');
    };
  }, []);

  async function salvarEdicao(idCard, dados) {
    try {
      const resposta = await fetch(`${API_BASE_URL}/fluxos/${idCard}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados)
      });

      if (!resposta.ok) {
        throw new Error(await resposta.text() || 'Não foi possível salvar o card.');
      }

      Swal.fire({
        toast: true,
        position: 'bottom-end',
        icon: 'success',
        title: 'Card atualizado!',
        showConfirmButton: false,
        timer: 2000,
        timerProgressBar: true
      });

      await carregar();
    } catch (error) {
      console.error('Erro ao salvar card:', error);
      Swal.fire('Erro', error.message || 'Não foi possível salvar o card.', 'error');
    }
  }

  // O termo usa o mesmo formulário de edição do card, já com o bloco do termo aberto.
  function editarDados() {
    return abrirEdicaoCard(item, salvarEdicao, colunas, [], { abrirTermo: true });
  }

  if (carregando) {
    return (
      <div className="termo-pagina">
        <p className="termo-carregando">Carregando termo...</p>
      </div>
    );
  }

  if (erro || !item) {
    return (
      <div className="termo-pagina">
        <div className="termo-bloqueio">
          <h1>Não foi possível abrir o termo</h1>
          <p>{erro || 'Card não encontrado.'}</p>
          <button type="button" className="termo-botao" onClick={() => navigate('/')}>
            <FaArrowLeft /> Voltar ao quadro
          </button>
        </div>
      </div>
    );
  }

  const ehYelum = item.seguradora === 'Yelum';
  const ehPorto = item.seguradora === 'Porto';
  const semSeguradora = !item.seguradora;

  const faltantes = ehYelum
    ? camposFaltantes(item, CAMPOS_YELUM)
    : camposFaltantes(item, CAMPOS_ALLIANZ);

  const bloqueado = ehPorto || semSeguradora;

  return (
    <div className="termo-pagina">
      <div className="termo-toolbar">
        <button type="button" className="termo-botao termo-botao-voltar" onClick={() => navigate('/')}>
          <FaArrowLeft /> Voltar
        </button>

        <div className="termo-toolbar-info">
          <strong>{item.cliente}</strong>
          <span>{item.seguradora || 'Sem seguradora'} • {item.placa}</span>
        </div>

        <div className="termo-toolbar-acoes">
          <button type="button" className="termo-botao" onClick={editarDados}>
            <FaEdit /> Editar dados
          </button>
          <button
            type="button"
            className="termo-botao termo-botao-imprimir"
            onClick={() => window.print()}
            disabled={bloqueado}
          >
            <FaPrint /> Imprimir / Salvar em PDF
          </button>
        </div>
      </div>

      {semSeguradora && (
        <div className="termo-aviso">
          Este card está sem seguradora. Edite o card e escolha Yelum, Allianz (ou outra)
          para gerar o termo.
        </div>
      )}

      {ehPorto && (
        <div className="termo-aviso">
          O termo da Porto é gerado direto no site deles. Este card não usa os modelos
          de impressão do sistema.
        </div>
      )}

      {!bloqueado && faltantes.length > 0 && (
        <div className="termo-aviso">
          Faltam dados no termo: <strong>{faltantes.join(', ')}</strong>.
          Use <em>Editar dados</em> para completar antes de imprimir.
        </div>
      )}

      {!bloqueado && (
        <div className="termo-area-impressao">
          {ehYelum ? <TermoYelum item={item} /> : <TermoAllianz item={item} />}
        </div>
      )}
    </div>
  );
}

export default Termo;
