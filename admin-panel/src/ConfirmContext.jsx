import React, { createContext, useCallback, useContext, useRef, useState } from 'react';

const ConfirmContext = createContext(null);

// Reemplaza el confirm() feo del navegador por uno con la estética del
// sitio. Uso: const confirm = useConfirm(); const ok = await confirm({...});
export function ConfirmProvider({ children }) {
  const [estado, setEstado] = useState(null); // null = cerrado, o { title, message, confirmLabel }
  const resolverRef = useRef(null);

  const confirm = useCallback((opciones) => {
    return new Promise((resolve) => {
      resolverRef.current = resolve;
      setEstado({
        title: opciones.title || '¿Estás seguro?',
        message: opciones.message || 'Esta acción no se puede deshacer.',
        confirmLabel: opciones.confirmLabel || 'Sí, borrar',
        cancelLabel: opciones.cancelLabel || 'Cancelar',
      });
    });
  }, []);

  function responder(valor) {
    setEstado(null);
    if (resolverRef.current) resolverRef.current(valor);
    resolverRef.current = null;
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {estado && (
        <div className="ap-confirm-overlay" role="dialog" aria-modal="true">
          <div className="ap-confirm-card">
            <h3>{estado.title}</h3>
            <p>{estado.message}</p>
            <div className="ap-confirm-actions">
              <button className="ap-btn ap-btn-alt" onClick={() => responder(false)}>{estado.cancelLabel}</button>
              <button className="ap-btn ap-confirm-danger" onClick={() => responder(true)}>{estado.confirmLabel}</button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm debe usarse dentro de <ConfirmProvider>');
  return ctx;
}
