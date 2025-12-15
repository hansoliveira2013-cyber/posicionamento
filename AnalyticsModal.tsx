import React, { useMemo } from 'react';
import { TransportRow, Status } from '../types';
import { formatCurrency } from '../services/excelService';

interface AnalyticsModalProps {
  data: TransportRow[];
  isOpen: boolean;
  onClose: () => void;
  dateRangeLabel: string;
}

const AnalyticsModal: React.FC<AnalyticsModalProps> = ({ data, isOpen, onClose, dateRangeLabel }) => {
  if (!isOpen) return null;

  // Stats Calculations
  const stats = useMemo(() => {
    const total = data.length;
    const byStatus = {
      [Status.PENDENTE]: 0,
      [Status.AGUARDANDO]: 0,
      [Status.EM_ROTA]: 0,
      [Status.ENTREGUE]: 0,
      [Status.INDEFINIDO]: 0,
    };
    let totalValue = 0;
    let totalPrevisao = 0;
    const byDriver: Record<string, number> = {};
    // Store unique PMs per driver
    const pmsByDriver: Record<string, Set<string>> = {}; 
    const byPendingReason: Record<string, number> = {};

    data.forEach(row => {
      // Status Count
      if (byStatus[row.status] !== undefined) {
        byStatus[row.status]++;
      }
      
      // Value Sum
      if (typeof row.valorDescarga === 'number') {
        totalValue += row.valorDescarga;
      }
      if (typeof row.previsaoValorDescarga === 'number') {
        totalPrevisao += row.previsaoValorDescarga;
      }

      // Driver Count & PM Collection
      if (row.motorista) {
        byDriver[row.motorista] = (byDriver[row.motorista] || 0) + 1;
        
        if (!pmsByDriver[row.motorista]) {
          pmsByDriver[row.motorista] = new Set();
        }
        if (row.pm && String(row.pm).trim() !== '') {
          pmsByDriver[row.motorista].add(String(row.pm));
        }
      }

      // Pending Reason Count
      if (row.status === Status.PENDENTE && row.motivoPendente) {
        byPendingReason[row.motivoPendente] = (byPendingReason[row.motivoPendente] || 0) + 1;
      }
    });

    // Sort Drivers by volume
    const allDrivers = Object.entries(byDriver)
      .sort(([, a], [, b]) => b - a);

    return { total, byStatus, totalValue, totalPrevisao, allDrivers, byPendingReason, pmsByDriver };
  }, [data]);

  const getPercent = (val: number) => stats.total > 0 ? ((val / stats.total) * 100).toFixed(1) : '0';

  const statusColors = {
    [Status.PENDENTE]: 'bg-red-500',
    [Status.AGUARDANDO]: 'bg-yellow-500',
    [Status.EM_ROTA]: 'bg-blue-500',
    [Status.ENTREGUE]: 'bg-green-500',
    [Status.INDEFINIDO]: 'bg-gray-400',
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black bg-opacity-70 backdrop-blur-sm print:p-0 print:bg-white print:static">
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #printable-content, #printable-content * {
            visibility: visible;
          }
          #printable-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: auto !important;
            margin: 0;
            padding: 0;
            overflow: visible !important;
            max-height: none !important;
          }
          /* Hide scrollbars in print to look cleaner */
          ::-webkit-scrollbar { display: none; }
          
          /* Ensure breaks work */
          .break-inside-avoid { break-inside: avoid; }
        }
      `}</style>

      {/* 
        Modal Container 
        - flex-col: permite separar header do content
        - max-h-[95vh]: garante que não ultrapasse a altura da tela
        - print:classes: sobrescreve o layout flex para garantir que o conteúdo flua
      */}
      <div 
        id="printable-content"
        className="bg-white rounded-xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[95vh] animate-fade-in overflow-hidden relative print:shadow-none print:w-full print:max-w-none print:max-h-none print:static print:flex-none print:block print:overflow-visible"
      >
        
        {/* Header - Fixed at top of modal (flex-none ensures it doesn't shrink) */}
        <div className="flex-none bg-gray-800 px-4 md:px-6 py-4 flex justify-between items-center print:hidden z-10">
          <div>
            <h2 className="text-lg md:text-xl font-bold text-white">Relatório</h2>
            <p className="text-gray-400 text-xs md:text-sm">Visualização Gráfica</p>
          </div>
          <div className="flex gap-3 items-center">
            <button 
              onClick={handlePrint}
              className="hidden md:flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded hover:bg-brand-700 transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
              Imprimir
            </button>
            <button 
              onClick={onClose} 
              className="text-white hover:bg-gray-700 p-2 rounded-lg transition-colors bg-gray-700/50 md:bg-transparent"
              aria-label="Fechar"
            >
              <svg className="w-6 h-6 md:w-8 md:h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>

        {/* Scrollable Content (flex-1 takes remaining space) */}
        {/* print:overflow-visible is critical to let content expand beyond the screen height */}
        <div className="flex-1 overflow-y-auto p-4 md:p-8 space-y-6 md:space-y-8 print:p-8 print:overflow-visible print:h-auto print:block">
          
          {/* Print Header */}
          <div className="hidden print:block mb-8 border-b border-gray-300 pb-4">
            <h1 className="text-2xl font-bold text-gray-800">FN Transportes - Relatório de Acompanhamento</h1>
            <p className="text-gray-600">Período/Filtro: {dateRangeLabel}</p>
            <p className="text-sm text-gray-500 mt-1">Gerado em: {new Date().toLocaleString('pt-BR')}</p>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 md:gap-4 print:gap-4">
            <div className="p-3 md:p-4 bg-gray-50 rounded-lg border border-gray-200 print:border-gray-300">
              <p className="text-xs md:text-sm text-gray-500 font-medium uppercase">Total de Registros</p>
              <p className="text-xl md:text-3xl font-bold text-gray-800">{stats.total}</p>
            </div>
            
            <div className="p-3 md:p-4 bg-emerald-50 rounded-lg border border-emerald-100 print:border-emerald-200">
              <p className="text-xs md:text-sm text-emerald-700 font-medium uppercase">Valor Real</p>
              <p className="text-base md:text-2xl font-bold text-emerald-800 truncate" title={formatCurrency(stats.totalValue)}>{formatCurrency(stats.totalValue)}</p>
            </div>

            <div className="p-3 md:p-4 bg-indigo-50 rounded-lg border border-indigo-100 print:border-indigo-200">
              <p className="text-xs md:text-sm text-indigo-700 font-medium uppercase">Valor Previsto</p>
              <p className="text-base md:text-2xl font-bold text-indigo-800 truncate" title={formatCurrency(stats.totalPrevisao)}>{formatCurrency(stats.totalPrevisao)}</p>
            </div>

            <div className="p-3 md:p-4 bg-blue-50 rounded-lg border border-blue-100 print:border-blue-200">
              <p className="text-xs md:text-sm text-blue-700 font-medium uppercase">Entregas</p>
              <p className="text-xl md:text-3xl font-bold text-blue-800">{stats.byStatus[Status.ENTREGUE]}</p>
            </div>
            
            <div className="p-3 md:p-4 bg-red-50 rounded-lg border border-red-100 print:border-red-200">
              <p className="text-xs md:text-sm text-red-700 font-medium uppercase">Pendências</p>
              <p className="text-xl md:text-3xl font-bold text-red-800">{stats.byStatus[Status.PENDENTE]}</p>
            </div>
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8 print:block print:space-y-6">
            
            {/* Status Distribution */}
            <div className="bg-white p-3 md:p-4 border rounded-lg print:border-none print:p-0 print:break-inside-avoid">
              <h3 className="text-base md:text-lg font-bold text-gray-800 mb-4">Distribuição por Status</h3>
              <div className="space-y-3">
                {Object.entries(stats.byStatus).map(([status, val]) => {
                  const count = val as number;
                  if (status === Status.INDEFINIDO && count === 0) return null;
                  const percent = getPercent(count);
                  return (
                    <div key={status}>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="font-medium text-gray-700">{status}</span>
                        <span className="text-gray-500">{count} ({percent}%)</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2.5 print:border print:border-gray-300">
                        <div 
                          className={`h-2.5 rounded-full ${statusColors[status as Status]} print:print-color-adjust-exact`} 
                          style={{ width: `${percent}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* All Drivers (Filtered) */}
            <div className="bg-white p-3 md:p-4 border rounded-lg print:border-none print:p-0 print:break-inside-avoid">
              <h3 className="text-base md:text-lg font-bold text-gray-800 mb-4">Performance por Motorista ({stats.allDrivers.length})</h3>
              
              {/* Added max-height and overflow-y-auto for screen view, visible for print */}
              <div className="space-y-4 max-h-[300px] md:max-h-[400px] overflow-y-auto pr-2 scrollbar-thin scrollbar-thumb-gray-300 print:max-h-none print:overflow-visible">
                {stats.allDrivers.length > 0 ? (
                  stats.allDrivers.map(([driver, count], idx) => {
                     const max = stats.allDrivers[0][1];
                     const width = (count / max) * 100;
                     const pms = Array.from(stats.pmsByDriver[driver] || []).join(', ');

                     return (
                      <div key={driver} className="border-b border-gray-100 pb-2 last:border-0 last:pb-0 break-inside-avoid">
                        <div className="flex justify-between text-sm mb-1">
                          <span className="font-bold text-gray-700 truncate max-w-[70%]">{idx + 1}. {driver}</span>
                          <span className="text-gray-500 font-bold">{count} Reg.</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2 mb-1 print:border print:border-gray-300">
                          <div 
                            className="bg-brand-600 h-2 rounded-full print:print-color-adjust-exact" 
                            style={{ width: `${width}%` }}
                          ></div>
                        </div>
                        {/* Exibir PMs */}
                        {pms && (
                          <div className="text-xs text-gray-500 mt-1 leading-snug break-words">
                            <span className="font-semibold text-gray-600">PM(s):</span> {pms}
                          </div>
                        )}
                      </div>
                     );
                  })
                ) : (
                  <p className="text-gray-400 text-sm">Sem dados de motoristas.</p>
                )}
              </div>
            </div>
          </div>

          {/* Pending Reasons */}
          {Object.keys(stats.byPendingReason).length > 0 && (
            <div className="bg-white p-3 md:p-4 border rounded-lg print:border-none print:p-0 print:break-inside-avoid">
              <h3 className="text-base md:text-lg font-bold text-gray-800 mb-4">Detalhamento de Pendências</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 {Object.entries(stats.byPendingReason).map(([reason, count]) => (
                   <div key={reason} className="flex items-center justify-between p-3 bg-red-50 rounded border border-red-100 print:border-gray-200">
                      <span className="text-sm font-medium text-red-800">{reason}</span>
                      <span className="text-sm font-bold text-red-900">{count}</span>
                   </div>
                 ))}
              </div>
            </div>
          )}

        </div>
        
        {/* Footer for print */}
        <div className="hidden print:block px-8 py-4 text-center text-xs text-gray-400 border-t mt-8">
          Relatório gerado pelo Sistema FN Transportes
        </div>
      </div>
    </div>
  );
};

export default AnalyticsModal;