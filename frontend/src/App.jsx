import { Route, Routes } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import MainLayout from './layouts/MainLayout';
import AuthLayout from './layouts/AuthLayout';
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards';
import HomePage from './pages/HomePage';
import BrowsePage from './pages/BrowsePage';
import ItemDetailPage from './pages/ItemDetailPage';
import AddItemPage from './pages/AddItemPage';
import EditItemPage from './pages/EditItemPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import MyRequestsPage from './pages/MyRequestsPage';
import IncomingRequestsPage from './pages/IncomingRequestsPage';
import MyItemsPage from './pages/MyItemsPage';
import NotFoundPage from './pages/NotFoundPage';
import ForbiddenPage from './pages/ForbiddenPage';
import ServerErrorPage from './pages/ServerErrorPage';
import PlaceholderPage from './pages/PlaceholderPage';

const PLACEHOLDER_PATHS = [
  'about',
  'contact',
  'help',
  'safety',
  'terms',
  'privacy',
  'guidelines',
];

export default function App() {
  return (
    <>
      <Routes>
        {/* Auth pages (no navbar or footer) */}
        <Route element={<AuthLayout />}>
          <Route element={<PublicOnlyRoute />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
          </Route>
        </Route>

        {/* Public and protected pages share the main layout */}
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/items/:id" element={<ItemDetailPage />} />

          <Route element={<ProtectedRoute />}>
            <Route path="/items/new" element={<AddItemPage />} />
            <Route path="/items/:id/edit" element={<EditItemPage />} />
            <Route path="/requests" element={<MyRequestsPage />} />
            <Route path="/incoming" element={<IncomingRequestsPage />} />
            <Route path="/my-items" element={<MyItemsPage />} />
          </Route>

          <Route path="/403" element={<ForbiddenPage />} />
          <Route path="/500" element={<ServerErrorPage />} />
          {PLACEHOLDER_PATHS.map((path) => (
            <Route key={path} path={`/${path}`} element={<PlaceholderPage />} />
          ))}

          {/* Catch-all: unknown URLs show the custom 404 page */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>

      <Toaster
        position="top-right"
        gutter={10}
        containerStyle={{ top: 88, right: 16 }}
        toastOptions={{
          duration: 4000,
          style: {
            borderRadius: '16px',
            background: '#ffffff',
            color: '#1F2937',
            boxShadow: '0 8px 30px rgba(17, 24, 39, 0.14)',
            padding: '12px 14px',
            fontSize: '14px',
            fontWeight: 500,
            maxWidth: '360px',
          },
          success: {
            style: { border: '1px solid #BBF7D0' },
            iconTheme: { primary: '#16A34A', secondary: '#ffffff' },
          },
          error: {
            style: { border: '1px solid #FECACA' },
            iconTheme: { primary: '#DC2626', secondary: '#ffffff' },
          },
        }}
      />
    </>
  );
}
