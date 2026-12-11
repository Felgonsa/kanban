// src/App.js
import React from 'react';
import { BrowserRouter as Router, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import Concluidos from './Concluidos'; // Página de veículos entregues
import Corretores from './Corretores'; // Cadastro de corretores
import Termo from './Termo'; // Impressão do termo de quitação
import Todo from './Todo'; // Página principal do Kanban
import './App.css'; // Layout principal (nav, container)

// A tela de impressão do termo ocupa a janela toda, sem o menu do sistema.
function AppLayout() {
  const location = useLocation();
  const semMenu = location.pathname.startsWith('/termo/');

  return (
    <div className="app-container">
      {!semMenu && (
        <nav className="main-nav">
          <span className="nav-brand">Fluxo</span>
          <NavLink to="/" end>Quadro Kanban</NavLink>
          <NavLink to="/concluidos">Veículos Concluídos</NavLink>
          <NavLink to="/corretores">Corretores</NavLink>
        </nav>
      )}

      <main>
        <Routes>
          <Route path="/" element={<Todo />} />
          <Route path="/concluidos" element={<Concluidos />} />
          <Route path="/corretores" element={<Corretores />} />
          <Route path="/termo/:id" element={<Termo />} />
        </Routes>
      </main>
    </div>
  );
}

function App() {
  return (
    <Router>
      <AppLayout />
    </Router>
  );
}

export default App;
