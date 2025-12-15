import React, { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { TransportRow } from '../types';

interface ImageReportModalProps {
  data: TransportRow[];
  filterStatus: Set<string>;
  isOpen: boolean;
  onClose: () => void;
}

const ImageReportModal: React.FC<ImageReportModalProps> = ({ data, filterStatus, isOpen, onClose }) => {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGenerateImage = async () => {
    if (!reportRef.current) return;
    setIsGenerating(true);

    try {
      // Use html2canvas to capture the specific element
      const canvas = await html2canvas(reportRef.current, {
        scale: 2, // High resolution
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true // Allow loading external images (like logo) if CORS permits
      });

      // Convert to blob/url
      const image = canvas.toDataURL("image/png");

      // Create download link
      const link = document.createElement('a');
      link.href = image;
      link.download = `Posicionamento_FN_${new Date().toISOString().split('T')[0]}.png`;
      link.click();
      
      onClose();
    } catch (err) {
      console.error("Error generating image:", err);
      alert("Erro ao gerar imagem. Tente novamente.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Logic to determine which columns/data to show based on "Corporate Report" prompt
  const reportRows = data.map(row => {
    // Build observation string
    const obsParts = [];
    if (row.pm) obsParts.push(`PM: ${row.pm}`);
    if (row.observacaoDevolucao) obsParts.push(`Obs: ${row.observacaoDevolucao}`);
    if (row.motivoPendente) obsParts.push(`Pend: ${row.motivoPendente}`);

    return {
      motorista: row.motorista,
      placa: row.placa,
      cliente: row.cliente,
      destino: row.destino,
      chegada: row.horarioChegada ? `${row.dataChegada} ${row.horarioChegada}` : row.dataChegada,
      obs: obsParts.join(' | ')
    };
  });

  const currentDate = new Date().toLocaleDateString('pt-BR', { 
    day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' 
  });

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black bg-opacity-70 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="flex-none p-4 border-b border-gray-200 flex justify-between items-center bg-gray-50 rounded-t-lg">
          <h3 className="font-bold text-gray-800">Pré-visualização do Relatório (WhatsApp)</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Preview Area (Scrollable) */}
        <div className="flex-1 overflow-y-auto p-4 bg-gray-200 flex justify-center">
          
          {/* THE REPORT CANVAS - This is what gets screenshotted */}
          {/* Width 1000px allows for good resolution. Height auto allows it to grow. */}
          <div 
            ref={reportRef} 
            className="bg-white p-5 w-[1000px] min-h-[300px] shadow-lg text-black font-sans relative"
            style={{ fontFamily: 'Arial, sans-serif' }} 
          >
            {/* Report Header - Compact */}
            <div className="flex justify-between items-center mb-4 border-b-2 border-brand-600 pb-2">
              <div className="flex items-center gap-4">
                 {/* Logo Small */}
                 <img src="logo.png" className="h-10 object-contain" alt="FN" onError={(e) => e.currentTarget.style.display = 'none'} />
                 <div>
                    <h1 className="text-xl font-bold text-gray-900 uppercase tracking-tight leading-none">Posicionamento Diário</h1>
                    <div className="flex items-center gap-3 text-xs text-gray-600 mt-1">
                       <span>{currentDate}</span>
                       <span className="w-px h-3 bg-gray-300"></span>
                       <span>Veículos: <strong>{data.length}</strong></span>
                       <span className="w-px h-3 bg-gray-300"></span>
                       <span>Status: <strong>{filterStatus.size === 0 ? 'Geral' : Array.from(filterStatus).join(', ')}</strong></span>
                    </div>
                 </div>
              </div>
              <div className="text-right">
                 <div className="text-xs font-bold text-brand-700">FN Transportes</div>
              </div>
            </div>

            {/* Data Table */}
            <table className="w-full text-left border-collapse text-[11px]">
              <thead>
                <tr className="bg-gray-800 text-white uppercase tracking-wider">
                  <th className="p-1.5 border border-gray-600 font-semibold w-[18%]">Motorista</th>
                  <th className="p-1.5 border border-gray-600 font-semibold whitespace-nowrap w-[8%] text-center">Placa</th>
                  <th className="p-1.5 border border-gray-600 font-semibold w-[22%]">Cliente / Destino</th>
                  <th className="p-1.5 border border-gray-600 font-semibold whitespace-nowrap w-[12%] text-center">Chegada</th>
                  <th className="p-1.5 border border-gray-600 font-semibold">Obs / Status</th>
                </tr>
              </thead>
              <tbody>
                {reportRows.length > 0 ? (
                  reportRows.map((r, i) => (
                    <tr key={i} className={`${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'} border-b border-gray-200`}>
                      {/* Motorista: Allowed to wrap */}
                      <td className="p-1.5 border-r border-gray-200 font-bold text-gray-800 align-top leading-tight">
                        {r.motorista}
                      </td>
                      
                      {/* Placa: No wrap, monospace */}
                      <td className="p-1.5 border-r border-gray-200 whitespace-nowrap text-center font-mono align-top">
                        {r.placa}
                      </td>
                      
                      {/* Cliente/Destino: Allowed to wrap */}
                      <td className="p-1.5 border-r border-gray-200 align-top leading-tight">
                        <div className="font-bold">{r.cliente}</div>
                        <div className="text-gray-500 text-[10px] mt-0.5">({r.destino})</div>
                      </td>
                      
                      {/* Chegada: No wrap usually needed, but nice to center */}
                      <td className="p-1.5 border-r border-gray-200 whitespace-nowrap text-center align-top">
                        {r.chegada || '-'}
                      </td>
                      
                      {/* Obs: Allowed to wrap, takes remaining space */}
                      <td className="p-1.5 border-r border-gray-200 text-[10px] text-gray-700 leading-tight align-top">
                        {r.obs}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="p-4 text-center text-gray-400 italic">Nenhum veículo encontrado neste status.</td>
                  </tr>
                )}
              </tbody>
            </table>

            {/* Footer */}
            <div className="mt-2 pt-1 border-t border-gray-200 flex justify-between text-[9px] text-gray-400">
               <span>Sistema FN Transportes</span>
            </div>
          </div>

        </div>

        {/* Modal Footer Actions */}
        <div className="flex-none p-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3 rounded-b-lg">
          <button 
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded text-gray-700 hover:bg-gray-100 font-medium"
          >
            Cancelar
          </button>
          <button 
            onClick={handleGenerateImage}
            disabled={isGenerating}
            className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 font-medium shadow-sm flex items-center gap-2"
          >
            {isGenerating ? (
              <span>Gerando...</span>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                Baixar Imagem (WhatsApp)
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ImageReportModal;