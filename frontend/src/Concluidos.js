// src/Concluidos.js (Versão com TanStack Table)

import { useCallback, useEffect, useMemo, useState } from 'react';
import Swal from 'sweetalert2';
// 1. Importe os novos ícones para ordenação
import { CSVLink } from "react-csv";
import { FaFileSignature, FaSort, FaSortDown, FaSortUp, FaUndo } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import './Concluidos.css';

// 2. Importe tudo que precisamos da TanStack Table
import {
    flexRender,
    getCoreRowModel,
    getSortedRowModel,
    useReactTable
} from '@tanstack/react-table';

// Usa REACT_APP_API_URL se definida; caso contrário, aponta para o host que abriu a página.
const API_BASE_URL = process.env.REACT_APP_API_URL ||
  `${window.location.protocol}//${window.location.hostname}:5000/api`;

const parseDate = (dateString) => {
    if (!dateString) return null;
    const [day, month, year] = dateString.split('/');
    return new Date(`${year}-${month}-${day}`);
};

function Concluidos() {
    const navigate = useNavigate();

    // Seus estados existentes
    const [carros, setCarros] = useState([]);
    const [colunas, setColunas] = useState({});
    const [loading, setLoading] = useState(true);

    // 3. Novos estados para controlar a tabela (ordenação e filtro)
    const [sorting, setSorting] = useState([]);
    const [globalFilter, setGlobalFilter] = useState('');
    const [dateRange, setDateRange] = useState({
        from: '',
        to: '',
    });

    // Sua função fetchData continua exatamente a mesma
    const fetchData = useCallback(async () => {
        setLoading(true);
        try {
            const [carrosRes, colunasRes] = await Promise.all([
                fetch(`${API_BASE_URL}/fluxos/concluidos`),
                fetch(`${API_BASE_URL}/colunas`)
            ]);
            const carrosData = await carrosRes.json();
            const colunasData = await colunasRes.json();
            const colunasObj = colunasData.reduce((obj, item) => {
                obj[item.id] = { name: item.nome };
                return obj;
            }, {});
            setCarros(carrosData);
            setColunas(colunasObj);
        } catch (error) {
            console.error("Erro ao buscar dados:", error);
            Swal.fire('Erro', 'Não foi possível carregar os dados.', 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    // Sua função handleReativar também continua a mesma
    const handleReativar = useCallback(async (carro) => {
        const opcoesDeColuna = Object.entries(colunas).reduce((acc, [id, data]) => {
            acc[id] = data.name;
            return acc;
        }, {});
        const { value: novoStatus } = await Swal.fire({
            title: 'Reativar Veículo',
            text: `Para qual coluna o carro "${carro.carro}" deve retornar?`,
            input: 'select',
            inputOptions: opcoesDeColuna,
            inputPlaceholder: 'Selecione um status',
            showCancelButton: true,
            confirmButtonText: 'Reativar',
        });
        if (novoStatus) {
            try {
                const response = await fetch(`${API_BASE_URL}/fluxos/${carro.id}`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status: novoStatus })
                });
                if (!response.ok) throw new Error('Erro ao reativar no servidor');
                Swal.fire('Reativado!', 'O veículo voltou para o quadro Kanban.', 'success');
                fetchData();
            } catch (error) {
                Swal.fire('Erro!', 'Não foi possível reativar o veículo.', 'error');
            }
        }
    }, [colunas, fetchData]);

    // 4. MUDANÇA PRINCIPAL: Definição das colunas para a TanStack Table
    const columns = useMemo(() => [
        {
            accessorKey: 'id',
            header: '#',
            enableSorting: false,
            cell: ({ row }) => row.index + 1,
        },
        {
            accessorKey: 'cliente',
            header: 'Cliente',
        },
        {
            accessorKey: 'carro',
            header: 'Carro',
        },
        {
            accessorKey: 'placa',
            header: 'Placa',
        },
        {
            accessorKey: 'data_entrega',
            header: 'Data de Entrega',
            // ======================================================
            // A CORREÇÃO ESTÁ AQUI
            // Adicionamos uma função de ordenação customizada
            sortingFn: (rowA, rowB, columnId) => {
                const dateA_str = rowA.getValue(columnId); // Pega 'DD/MM/YYYY'
                const dateB_str = rowB.getValue(columnId);

                // Converte 'DD/MM/YYYY' para 'YYYY-MM-DD' para criar uma data válida
                const [dayA, monthA, yearA] = dateA_str.split('/');
                const dateA = new Date(`${yearA}-${monthA}-${dayA}`);

                const [dayB, monthB, yearB] = dateB_str.split('/');
                const dateB = new Date(`${yearB}-${monthB}-${dayB}`);

                // Compara as datas. Se A for maior, retorna 1, se B for maior, retorna -1.
                return dateA > dateB ? 1 : -1;
            },
        }, {
            id: 'termo',
            header: 'Termo',
            enableSorting: false,
            cell: ({ row }) => (
                <button
                    className="action-button termo-button"
                    title="Termo de quitação"
                    onClick={() => navigate(`/termo/${row.original.id}`)}
                >
                    <FaFileSignature />
                </button>
            ),
        }, {
            id: 'actions',
            header: 'Ações',
            enableSorting: false,
            cell: ({ row }) => (
                <button
                    className="action-button reactivate-button"
                    title="Reativar Veículo"
                    onClick={() => handleReativar(row.original)}
                >
                    <FaUndo />
                </button>
            ),
        },
    ], [colunas, handleReativar, navigate]); // A dependência 'colunas' é importante para a função handleReativar

    const filteredCarros = useMemo(() => {
        let filteredData = [...carros];

        // Filtro Global (busca de texto)
        if (globalFilter) {
            filteredData = filteredData.filter(carro =>
                Object.values(carro).some(value =>
                    String(value).toLowerCase().includes(globalFilter.toLowerCase())
                )
            );
        }

        // Novo Filtro de Intervalo de Datas
        const fromDate = dateRange.from ? new Date(dateRange.from) : null;
        const toDate = dateRange.to ? new Date(dateRange.to) : null;
        if (fromDate || toDate) {
            filteredData = filteredData.filter(carro => {
                const carDate = parseDate(carro.data_entrega);
                if (!carDate) return false;
                if (fromDate && carDate < fromDate) return false;
                if (toDate && carDate > toDate) return false;
                return true;
            });
        }

        return filteredData;
    }, [carros, globalFilter, dateRange]);

    const handleClearFilters = () => {
        setGlobalFilter('');
        setDateRange({
            from: '',
            to: '',
        });
    };

    // 5. MUDANÇA PRINCIPAL: Inicialização do hook da tabela
    const table = useReactTable({
        data: filteredCarros, // << MUDANÇA AQUI
        columns,
        state: {
            sorting,
            // O globalFilter foi removido daqui, pois já o aplicamos manualmente
        },
        // As linhas onGlobalFilterChange e getFilteredRowModel não são mais necessárias aqui
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        getSortedRowModel: getSortedRowModel(),
    });

    const csvData = useMemo(() => {
        // Mapeia os carros filtrados, adicionando uma nova chave '#'
        return filteredCarros.map((carro, index) => ({
            '#': index + 1, // A nova coluna com o número da linha
            ...carro      // Mantém todos os outros dados do carro
        }));
    }, [filteredCarros]);

    if (loading) {
        return <p>Carregando veículos concluídos...</p>;
    }

    // 6. MUDANÇA PRINCIPAL: O JSX agora usa a instância da tabela para renderizar tudo
    return (
        <div className="concluidos-container">
            <div className="header-container">
                <h1>Veículos Concluídos</h1>

                {/* ====================================================== */}
                {/* ADICIONE O BOTÃO DE DOWNLOAD AQUI */}
                {/* ====================================================== */}
                <CSVLink
                    data={csvData} // << MUDANÇA 1: Usamos os novos dados preparados
                    headers={[
                        // << MUDANÇA 2: Adicionamos o novo cabeçalho
                        { label: "#", key: "#" },
                        { label: "Cliente", key: "cliente" },
                        { label: "Carro", key: "carro" },
                        { label: "Placa", key: "placa" },
                        { label: "Data de Entrega", key: "data_entrega" }
                    ]}
                    filename={"veiculos-concluidos.csv"}
                    className="csv-download-btn"
                    target="_blank"
                    separator={";"}
                >
                    Baixar CSV
                </CSVLink>
            </div>


            <div className="filters-bar">
                <input
                    type="text"
                    value={globalFilter}
                    onChange={e => setGlobalFilter(e.target.value)}
                    placeholder="Buscar em todos os campos..."
                    className="global-filter-input"
                />

                <div className="date-filter">
                    <label>De:</label>
                    <input
                        type="date"
                        value={dateRange.from}
                        onChange={e => setDateRange(prev => ({ ...prev, from: e.target.value }))}
                    />
                    <label>Até:</label>
                    <input
                        type="date"
                        value={dateRange.to}
                        onChange={e => setDateRange(prev => ({ ...prev, to: e.target.value }))}
                    />
                </div>

                <button type="button" onClick={handleClearFilters} className="clear-filters-btn">
                    Limpar
                </button>
            </div>

            <div className="table-wrapper">
                <table className="concluidos-table">
                    <thead>
                        {table.getHeaderGroups().map(headerGroup => (
                            <tr key={headerGroup.id}>
                                {headerGroup.headers.map(header => (
                                    <th
                                        key={header.id}
                                        onClick={header.column.getCanSort() ? header.column.getToggleSortingHandler() : undefined}
                                        className={header.column.getCanSort() ? 'is-sortable' : ''}
                                    >
                                        {flexRender(header.column.columnDef.header, header.getContext())}
                                        {/* Lógica para mostrar o ícone de ordenação */}
                                        {header.column.getCanSort() && ({
                                            asc: <FaSortUp />,
                                            desc: <FaSortDown />,
                                        }[header.column.getIsSorted()] ?? <FaSort />)}
                                    </th>
                                ))}
                            </tr>
                        ))}
                    </thead>
                    <tbody>
                        {table.getRowModel().rows.map(row => (
                            <tr key={row.id}>
                                {row.getVisibleCells().map(cell => (
                                    <td key={cell.id}>
                                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default Concluidos;