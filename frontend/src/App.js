// src/App.js
import React from 'react';
import { BrowserRouter as Router, NavLink, Route, Routes } from 'react-router-dom';
import Concluidos from './Concluidos'; // Página de veículos entregues
import Corretores from './Corretores'; // Cadastro de corretores
import Todo from './Todo'; // Página principal do Kanban
import './App.css'; // Layout principal (nav, container)

function App() {
  return (
    <Router>
      <div className="app-container">
        <nav className="main-nav">
          <span className="nav-brand">Fluxo</span>
          <NavLink to="/" end>Quadro Kanban</NavLink>
          <NavLink to="/concluidos">Veículos Concluídos</NavLink>
          <NavLink to="/corretores">Corretores</NavLink>
        </nav>
        <main>
          <Routes>
            <Route path="/" element={<Todo />} />
            <Route path="/concluidos" element={<Concluidos />} />
            <Route path="/corretores" element={<Corretores />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
