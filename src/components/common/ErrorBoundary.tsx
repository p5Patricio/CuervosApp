import React from 'react';
import { STORAGE_KEY } from '../../lib/storageKey';

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

function readRawStoredData(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw !== null && raw.length > 0 ? raw : null;
  } catch {
    return null;
  }
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('CuervosApp render error:', error, info);
  }

  private handleRetry = (): void => {
    window.location.reload();
  };

  private handleDownload = (): void => {
    const raw = readRawStoredData();
    if (raw === null) return;
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cuervos-datos-guardados-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  private handleReset = (): void => {
    if (
      !window.confirm(
        '¿Deseas restaurar los datos iniciales? Esta acción borrará los datos guardados en este dispositivo.'
      )
    ) {
      return;
    }

    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Ignore storage removal errors before reloading
    }

    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const hasSavedData = readRawStoredData() !== null;

    return (
      <div className="min-h-screen bg-cuervos-950 text-cuervos-chalk flex items-center justify-center p-4 font-sans antialiased">
        <div role="alert" className="surface-raised w-full max-w-md p-6 space-y-5 shadow-2xl">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-cuervos-orange/10 border border-cuervos-orange/30 flex items-center justify-center text-cuervos-orange">
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <path d="M12 9v4" />
                <path d="M12 17h.01" />
              </svg>
            </div>
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-bold uppercase text-cuervos-chalk leading-none">
                No se pudo mostrar la aplicación
              </h1>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">
                Ocurrió un error inesperado al cargar la pantalla. Puedes reintentar, guardar una copia de los datos
                almacenados o restaurar los datos iniciales.
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-400 bg-cuervos-black/60 border border-white/10 rounded-xl p-3 leading-relaxed">
            La opción <strong className="text-slate-200 font-semibold">Restaurar datos iniciales</strong> borra los
            datos guardados en este dispositivo.
          </p>

          <div className="space-y-2.5">
            <button type="button" onClick={this.handleRetry} className="btn-primary w-full">
              Reintentar
            </button>

            {hasSavedData && (
              <button type="button" onClick={this.handleDownload} className="btn-secondary w-full">
                Descargar datos guardados
              </button>
            )}

            <button
              type="button"
              onClick={this.handleReset}
              className="btn w-full bg-cuervos-black border border-red-500/25 text-red-200 hover:bg-red-500/10 hover:border-red-500/40"
            >
              Restaurar datos iniciales
            </button>
          </div>
        </div>
      </div>
    );
  }
}
