import React, { useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { useCuervosStore } from '../../store/useCuervosStore';
import { Download, Upload, RotateCcw, X, Database, CheckCircle, AlertTriangle, UserMinus } from 'lucide-react';

interface BackupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({ isOpen, onClose }) => {
  const { exportDatabaseJson, importDatabaseJson, resetToSeedData, clearDemoRosterAndLogs } = useCuervosStore(
    useShallow((state) => ({
      exportDatabaseJson: state.exportDatabaseJson,
      importDatabaseJson: state.importDatabaseJson,
      resetToSeedData: state.resetToSeedData,
      clearDemoRosterAndLogs: state.clearDemoRosterAndLogs,
    }))
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  if (!isOpen) return null;

  const handleClose = () => {
    setStatusMessage(null);
    onClose();
  };

  const handleExport = () => {
    const jsonStr = exportDatabaseJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cuervos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setStatusMessage({ text: 'Copia de respaldo .json descargada con éxito.', type: 'success' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (
      !window.confirm(
        '¿Deseas importar este respaldo? Los datos actuales en este dispositivo serán reemplazados.'
      )
    ) {
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setStatusMessage({ text: 'Error: El archivo no tiene un formato válido de CuervosApp.', type: 'error' });
    };
    reader.onload = (event) => {
      const content = event.target?.result;
      if (typeof content !== 'string') {
        setStatusMessage({ text: 'Error: El archivo no tiene un formato válido de CuervosApp.', type: 'error' });
        return;
      }
      const ok = importDatabaseJson(content);
      if (ok) {
        setStatusMessage({ text: 'Base de datos restaurada correctamente.', type: 'success' });
      } else {
        setStatusMessage({ text: 'Error: El archivo no tiene un formato válido de CuervosApp.', type: 'error' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleReset = () => {
    if (window.confirm('¿Deseas restaurar todos los datos originales semilla de Cuervos?')) {
      resetToSeedData();
      setStatusMessage({ text: 'Datos semilla restaurados con éxito.', type: 'success' });
    }
  };

  const handleClearDemo = () => {
    if (
      window.confirm(
        '¿Deseas vaciar la plantilla, bitácoras y scouting de prueba para ingresar los datos reales de tu equipo? (Se mantendrán intactas las 3 defensas y la wiki táctica)'
      )
    ) {
      clearDemoRosterAndLogs();
      setStatusMessage({
        text: 'Plantilla de prueba y bitácoras limpiadas con éxito. Las defensas y el manual siguen listos.',
        type: 'success',
      });
    }
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="backup-modal-title">
      <div className="modal-panel sm:max-w-md space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Database className="w-5 h-5 text-cuervos-orange shrink-0" strokeWidth={2} />
            <h3 id="backup-modal-title" className="font-display text-xl font-bold uppercase text-cuervos-chalk leading-none">
              Persistencia y respaldo
            </h3>
          </div>
          <button type="button" onClick={handleClose} className="icon-btn -mr-2" aria-label="Cerrar">
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-[13px] text-slate-400 leading-relaxed">
          CuervosApp es <strong className="text-cuervos-chalk font-semibold">100% Local-First</strong>. Tus tácticas,
          plantilla y partidos se guardan en este dispositivo sin depender de internet. Exporta o importa un archivo{' '}
          <code className="px-1.5 py-0.5 rounded bg-cuervos-black border border-white/10 text-slate-200 font-mono text-xs">
            .json
          </code>{' '}
          para sincronizar con otro equipo.
        </p>

        {statusMessage && (
          <div
            role="status"
            className={`p-3 rounded-xl border text-xs flex items-center gap-2.5 ${
              statusMessage.type === 'success'
                ? 'bg-cuervos-black border-cuervos-orange/35 text-orange-100'
                : 'bg-red-950/40 border-red-500/35 text-red-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle className="w-4 h-4 text-cuervos-orange shrink-0" strokeWidth={2} />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" strokeWidth={2} />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2.5">
          {/* Export */}
          <button
            type="button"
            onClick={handleExport}
            className="btn-primary w-full justify-between px-4 py-3 min-h-[52px] h-auto whitespace-normal text-left"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Download className="w-4 h-4 text-white shrink-0" strokeWidth={2.25} />
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-white leading-tight">Exportar respaldo (.json)</span>
                <span className="block text-xs text-white/85 font-normal leading-snug">
                  Descargar copia completa de jugadores y pizarras
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-white shrink-0">Descargar</span>
          </button>

          {/* Import */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary w-full justify-between px-4 py-3 min-h-[52px] h-auto whitespace-normal text-left bg-cuervos-black border-white/10 hover:bg-white/5"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Upload className="w-4 h-4 text-cuervos-orange shrink-0" strokeWidth={2} />
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-cuervos-chalk leading-tight">
                  Importar respaldo (.json)
                </span>
                <span className="block text-xs text-slate-400 font-normal leading-snug">
                  Cargar archivo de respaldo previo
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-cuervos-orange shrink-0">Subir</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            onChange={handleFileChange}
            className="hidden"
          />

          {/* Clear Demo Data */}
          <button
            type="button"
            onClick={handleClearDemo}
            className="btn-secondary w-full justify-between px-4 py-3 min-h-[52px] h-auto whitespace-normal text-left bg-cuervos-black border-white/10 hover:bg-white/5"
          >
            <div className="flex items-center gap-3 min-w-0">
              <UserMinus className="w-4 h-4 text-slate-400 shrink-0" strokeWidth={2} />
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-cuervos-chalk leading-tight">
                  Limpiar demo y empezar de cero
                </span>
                <span className="block text-xs text-slate-400 font-normal leading-snug">
                  Vaciar jugadores y partidos para cargar tu equipo real
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-slate-400 shrink-0">Limpiar</span>
          </button>

          {/* Reset */}
          <button
            type="button"
            onClick={handleReset}
            className="btn w-full justify-between px-4 py-3 min-h-[52px] h-auto whitespace-normal text-left bg-cuervos-black border border-red-500/25 text-red-200 hover:bg-red-500/10 hover:border-red-500/40"
          >
            <div className="flex items-center gap-3 min-w-0">
              <RotateCcw className="w-4 h-4 text-red-400 shrink-0" strokeWidth={2} />
              <div className="min-w-0">
                <span className="block text-sm font-semibold text-red-200 leading-tight">
                  Restaurar datos semilla
                </span>
                <span className="block text-xs text-slate-400 font-normal leading-snug">
                  Restablecer plantilla inicial y formaciones oficiales
                </span>
              </div>
            </div>
            <span className="text-xs font-semibold text-red-400 shrink-0">Reset</span>
          </button>
        </div>

        <div className="pt-1">
          <button type="button" onClick={handleClose} className="btn-secondary w-full">
            Cerrar
          </button>
        </div>
      </div>
    </div>
  );
};
