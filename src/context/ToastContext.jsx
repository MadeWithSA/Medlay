import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

const Ctx = createContext(null);
export const useUI = () => useContext(Ctx);

// Уведомления и общие модальные окна
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null);
  const toast = useCallback((text) => {
    const id = Math.random();
    setToasts((l) => [...l.slice(-2), { id, text }]);
    setTimeout(() => setToasts((l) => l.filter((x) => x.id !== id)), 3200);
  }, []);
  const open = useCallback((name, props = {}) => setModal({ name, props }), []);
  const close = useCallback(() => setModal(null), []);
  return (
    <Ctx.Provider value={{ toast, modal, open, close }}>
      {children}
      <div className="toasts" role="status">
        <AnimatePresence>
          {toasts.map((x) => (
            <motion.div key={x.id} className="toast glass" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>{x.text}</motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
