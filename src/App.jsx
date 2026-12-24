import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { LanguageProvider, useLang } from './i18n/index.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider, useUI } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CurrencyProvider } from './context/CurrencyContext.jsx';
import { StoreProvider } from './context/StoreContext.jsx';
import Navbar from './components/Navbar.jsx';
import TopRateTicker from './components/TopRateTicker.jsx';
import Footer from './components/Footer.jsx';
import MobileBottomNav from './components/MobileBottomNav.jsx';
import ScrollProgress from './components/ScrollProgress.jsx';
import NotFound from './components/NotFound.jsx';
import MetalRatesModal from './components/MetalRatesModal.jsx';
import ConciergeModal from './components/ConciergeModal.jsx';
import SearchModal from './components/SearchModal.jsx';
import QuickView from './components/QuickView.jsx';
import HomePage from './pages/HomePage.jsx';
import CatalogPage from './pages/CatalogPage.jsx';
import CollectionPage from './pages/CollectionPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartPage from './pages/CartPage.jsx';
import FavoritesPage from './pages/FavoritesPage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import WorldPage from './pages/WorldPage.jsx';
import AllJewelryPage from './pages/AllJewelryPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

const MODALS = { rates: MetalRatesModal, concierge: ConciergeModal, search: SearchModal, quick: QuickView };

function ModalHost() {
  const { modal, close } = useUI();
  const { t } = useLang();
  const { pathname } = useLocation();
  useEffect(() => { close(); }, [pathname, close]);
  useEffect(() => {
    if (!modal) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [modal, close]);
  const Body = modal && MODALS[modal.name];
  return (
    <AnimatePresence>
      {Body && (
        <motion.div className="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div className="modal glass" role="dialog" aria-modal="true">
            <button type="button" className="icon-btn modal-close" aria-label={t('close')} onClick={close}><X size={18} /></button>
            <Body {...modal.props} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Shell() {
  const location = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [location.pathname]);
  return (
    <>
      <ScrollProgress />
      <TopRateTicker />
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.main key={location.pathname} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          <Routes location={location}>
            <Route path="/" element={<HomePage />} />
            <Route path="/catalog" element={<CatalogPage />} />
            <Route path="/catalog/all" element={<AllJewelryPage />} />
            <Route path="/catalog/:world" element={<WorldPage />} />
            <Route path="/collections/:slug" element={<CollectionPage />} />
            <Route path="/product/:slug" element={<ProductDetailPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/favorites" element={<FavoritesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/about" element={<AboutPage />} />
            {/* ссылки из сертификатов ведут сюда */}
            <Route path="/trees" element={<AboutPage />} />
            <Route path="/admin" element={<AdminPage />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </motion.main>
      </AnimatePresence>
      <Footer />
      <MobileBottomNav />
      <ModalHost />
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <LanguageProvider>
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <CurrencyProvider>
                <StoreProvider>
                  <Shell />
                </StoreProvider>
              </CurrencyProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}
