import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from '../features/auth/AuthContext';
import { LoginPage } from '../features/auth/LoginPage';
import { ProtectedRoute } from './ProtectedRoute';
import { AppErrorBoundary } from './AppErrorBoundary';
import { AppLayout } from './layout/AppLayout';
import { JournalPage } from '../features/journal/JournalPage';
import { ChartPage } from '../features/chart/ChartPage';
import { BacktestPage } from '../features/backtest/BacktestPage';
import { StatsPage } from '../features/stats/StatsPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { WatchlistPage } from '../features/watchlist/WatchlistPage';
import { BookPage } from '../features/book/BookPage';
import { EnginePage } from '../features/engine/EnginePage';
import { NotebookPage } from '../features/notebook/NotebookPage';
import { DeskPage } from '../features/desk/DeskPage';
import { DeskIndex } from './DeskIndex';
import { RedirectKeepingSearch } from './RedirectKeepingSearch';

const UiCatalogPage = import.meta.env.DEV
  ? lazy(() => import('../dev/UiCatalogPage').then((module) => ({ default: module.UiCatalogPage })))
  : null;

export function Router() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppErrorBoundary>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            {UiCatalogPage && (
              <Route
                path="/dev/ui"
                element={
                  <Suspense fallback={null}>
                    <UiCatalogPage />
                  </Suspense>
                }
              />
            )}
            <Route
              element={
                <ProtectedRoute>
                  <AppLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/journal" replace />} />
              <Route path="/journal" element={<JournalPage />} />
              <Route path="/chart" element={<ChartPage />} />
              <Route path="/backtest" element={<BacktestPage />} />
              <Route path="/desk" element={<DeskPage />}>
                <Route index element={<DeskIndex />} />
                <Route path="watchlist" element={<WatchlistPage />} />
                <Route path="schemas" element={<BookPage />} />
                <Route path="stats" element={<StatsPage />} />
                <Route path="engine" element={<EnginePage />} />
                <Route path="notebook" element={<NotebookPage />} />
              </Route>
              <Route path="/watchlist" element={<RedirectKeepingSearch to="/desk/watchlist" />} />
              <Route path="/stats" element={<RedirectKeepingSearch to="/desk/stats" />} />
              <Route path="/engine" element={<RedirectKeepingSearch to="/desk/engine" />} />
              <Route path="/notebook" element={<RedirectKeepingSearch to="/desk/notebook" />} />
              <Route path="/schemas" element={<RedirectKeepingSearch to="/desk/schemas" />} />
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}
