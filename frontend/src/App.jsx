import './App.css';
import { Routes, Route, Navigate } from 'react-router-dom';
import SiteLayout from './layout/SiteLayout';
import HomePage from './pages/HomePage';
import TravelDnaPage from './pages/TravelDnaPage';
import RecommendationsPage from './pages/RecommendationsPage';
import TourDetailsPage from './pages/TourDetailsPage';
import ComparePage from './pages/ComparePage';
import PlannerPage from './pages/PlannerPage';

function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route index element={<HomePage />} />
        <Route path="travel-dna" element={<TravelDnaPage />} />
        <Route path="recommendations" element={<RecommendationsPage />} />
        <Route path="tours/:id" element={<TourDetailsPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="planner" element={<PlannerPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}

export default App;
