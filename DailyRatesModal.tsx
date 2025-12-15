import React, { useMemo } from 'react';
import { TransportRow, Status } from '../types';
import { calculateDaysDifference } from '../services/excelService';

interface DailyRatesModalProps {
  data: TransportRow[];
  isOpen: boolean;
  onClose: () => void;
}

const DailyRatesModal: React.FC<DailyRatesModalProps> = ({ data, isOpen, onClose }) => {
  if (!isOpen) return null;

  // Process data for display
  const ratesData = useMemo(() => {
    let totalDiarias = 0;
    const rows = data.map(row => {
      // FORMULA: Descarga - Agenda
      const diff = calculateDaysDifference(row.agenda, row.dataDescarga);
      let display: string;
      let rawValue: number = 0;
      
      if (diff === 'pending') {
        display = '-';
      } else if (diff === 'invalid') {
        display = 'Inválido';
      } else {
        display = diff.toString();
        rawValue = diff;
        totalDiarias += diff;
      }

      return {
        ...row,
        diariasDisplay: display,
        diariasValue: rawValue
      };
    });

    // Filter to show only relevant rows (or sort them)
    // We prioritize rows that have calculation or are valid
    return { rows, totalDiarias };
  }, [data]);

  const handleCopyText = () => {
    const textReport = ratesData.rows.map(row => {
      // Only include valid rows in text report? Or all? User requested "If more than one, calculate for all".
      const dVal = row.diariasDisplay === '-' ? 'Pendente' : row.diariasDisplay;
      
      return `Motorista: ${row.motorista}
Placa: ${row.placa}
Cliente: ${row.cliente}
Status: ${row.status}
Agendamento: ${row.agenda || '-'}
Descarga: ${row.dataDescarga || '-'}
Diárias: ${dVal}`;
    }).join('\n\n');

    const header = `RELATÓRIO DE DIÁRIAS\nTotal de Diárias Acumuladas: ${ratesData.totalDiarias}\n====================\n\n`;

    navigator.clipboard.writeText(header + textReport)
      .then(() => alert("Relatório copiado para a área de transferência!"))
      .catch(() => alert("Erro ao copiar."));
  };

  const statusColor = (status: Status) => {
    switch (status) {
      case Status.PENDENTE: return 'bg-red-100 text-red-800 border-red-200';
      case Status.AGUARDANDO: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case Status.EM_ROTA: return 'bg-blue-100 text-blue-800 border-blue-200';
      case Status.ENTREGUE: return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black bg-opacity-70 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh] animate-fade-in">
        
        {/* Header */}
        <div className="flex-none bg-orange-50 px-6 py-4 border-b border-orange-100 flex justify-between items-center rounded-t-lg">
          <div>
             <h3 className="text-lg font-bold text-orange-800">Cálculo de Diárias</h3>
             <p className="text-xs text-orange-600 font-mono mt-1">Fórmula: Data Descarga - Data Agendamento</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          
          <div className="flex items-center justify-between mb-6 bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
            <div>
              <span className="text-sm text-gray-500 uppercase font-bold block">Total de Diárias (Lista Atual)</span>
              <span className="text-3xl font-bold text-gray-800">{ratesData.totalDiarias}</span>
              <span className="text-sm text-gray-400 ml-2">dias acumulados</span>
            </div>
            <button 
              onClick={handleCopyText}
              className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md font-medium transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" /></svg>
              Copiar Relatório (Texto)
            </button>
          </div>

          <div className="overflow-x-auto border rounded-lg max-h-[400px] overflow-y-auto relative">
            <table className="w-full text-left text-sm relative">
              <thead className="bg-gray-50 text-gray-600 uppercase font-semibold text-xs border-b sticky top-0 z-10 shadow-sm">
                <tr>
                  <th className="px-4 py-3 bg-gray-50">Status</th>
                  <th className="px-4 py-3 bg-gray-50">Motorista</th>
                  <th className="px-4 py-3 bg-gray-50">Placa</th>
                  <th className="px-4 py-3 bg-gray-50">Cliente</th>
                  <th className="px-4 py-3 bg-gray-50">Agendamento</th>
                  <th className="px-4 py-3 bg-gray-50">Descarga</th>
                  <th className="px-4 py-3 text-center bg-gray-50">Diárias</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {ratesData.rows.length > 0 ? (
                  ratesData.rows.map((row) => (
                    <tr key={row.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`inline-block px-2 py-0.5 rounded text-xs font-semibold border ${statusColor(row.status)}`}>
                          {row.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-800">{row.motorista}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{row.placa}</td>
                      <td className="px-4 py-3 text-gray-600">{row.cliente}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{row.agenda || '-'}</td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{row.dataDescarga || '-'}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-block px-2 py-1 rounded font-bold text-xs ${
                          row.diariasDisplay === 'Inválido' ? 'bg-red-100 text-red-700' :
                          row.diariasDisplay === '-' ? 'bg-gray-100 text-gray-400' :
                          row.diariasValue > 0 ? 'bg-orange-100 text-orange-700' : 'bg-green-100 text-green-700'
                        }`}>
                          {row.diariasDisplay}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                     <td colSpan={7} className="px-4 py-8 text-center text-gray-400">Nenhum dado disponível.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

        </div>
        
        {/* Footer */}
        <div className="flex-none px-6 py-4 border-t border-gray-200 bg-gray-50 flex justify-end rounded-b-lg">
          <button onClick={onClose} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 rounded-md font-medium">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};

export default DailyRatesModal;