// fish-tank/src/App.tsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { TankPage } from './pages/TankPage';
import { ConfigPage } from './pages/ConfigPage';
import { HomePage } from './pages/HomePage';
import { JoinPage } from './pages/JoinPage';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tank/:roomId/join" element={<JoinPage />} />
        <Route path="/tank/:roomId" element={<TankPage />} />
        <Route path="/config" element={<ConfigPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
