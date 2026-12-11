// ==== SearchBar.js ====
import React from 'react';

function SearchBar({ busca, setBusca }) {
  return (
    <input
      className='searchBar'
      type="text"
      placeholder="Buscar por cliente, carro, placa ou telefone..."
      value={busca}
      onChange={(e) => setBusca(e.target.value)}
    />
  );
}

export default SearchBar;
