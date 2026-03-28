import { Navigate, Route, Routes } from 'react-router-dom';
import { DashboardPage } from './routes/dashboard';
import './App.css';

function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
