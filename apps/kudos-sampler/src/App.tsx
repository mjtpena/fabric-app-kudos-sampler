import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@x10/shared/runtime';

import { AboutPage } from './pages/AboutPage';
import { HomePage } from './pages/HomePage';
import { NudgesPage } from './pages/NudgesPage';
import { PatternCardPage } from './pages/PatternCardPage';
import { SelvedgePage } from './pages/SelvedgePage';
import { ShuttlePage } from './pages/ShuttlePage';
import { TensionPage } from './pages/TensionPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<AppShell immersive><HomePage /></AppShell>} />
      <Route path="/shuttle" element={<AppShell><ShuttlePage /></AppShell>} />
      <Route path="/selvedge" element={<AppShell><SelvedgePage /></AppShell>} />
      <Route path="/tension" element={<AppShell><TensionPage /></AppShell>} />
      <Route path="/nudges" element={<AppShell><NudgesPage /></AppShell>} />
      <Route path="/pattern" element={<AppShell><PatternCardPage /></AppShell>} />
      <Route path="/about" element={<AppShell><AboutPage /></AppShell>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
