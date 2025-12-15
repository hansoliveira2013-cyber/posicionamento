import React, { useState, useEffect, useRef } from 'react';
import { TransportRow, PENDING_REASONS, Attachment } from '../types';
import { calculateStatus } from '../services/excelService';

interface EditModalProps {
  row: TransportRow | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (updatedRow: TransportRow) => void;
}

const EditModal: React.FC<EditModalProps> = ({ row, isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState<Partial<TransportRow>>({});
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (row) {
      setFormData({ ...row, anexos: row.anexos || [] });
      setError(null);
    }
  }, [row]);

  if (!isOpen || !row) return null;

  // Helper: Convert DD/MM/YYYY (storage) to YYYY-MM-DD (input)
  const toInputDate = (dateStr: string | undefined): string => {
    if (!dateStr) return '';
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      // return YYYY-MM-DD
      return `${parts[2]}-${parts[1]}-${parts[0]}`;
    }
    return '';
  };

  // Helper: Convert YYYY-MM-DD (input) to DD/MM/YYYY (storage)
  const fromInputDate = (dateStr: string): string => {
    if (!dateStr) return '';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      // return DD/MM/YYYY
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return dateStr;
  };

  const handleReasonChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const value = e.target.value;
    setFormData(prev => {
      const newState: Partial<TransportRow> = { ...prev, motivoPendente: value };
      // Clear specific fields if logic dictates (preserving attachments logic for now)
      if (value !== 'Devolução de produto') {
        newState.observacaoDevolucao = '';
        newState.notaDevolucao = '';
      }
      return newState;
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const files = Array.from(e.target.files);
      const newAttachments: Attachment[] = [];

      files.forEach(file => {
        const reader = new FileReader();
        reader.onload = (readEvent) => {
          if (readEvent.target?.result) {
            newAttachments.push({
              name: file.name,
              type: file.type,
              url: readEvent.target.result as string
            });
            // Update state only after reading
            if (newAttachments.length === files.length) {
              setFormData(prev => ({
                ...prev,
                anexos: [...(prev.anexos || []), ...newAttachments]
              }));
            }
          }
        };
        reader.readAsDataURL(file);
      });
    }
    // Clear input
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeAttachment = (index: number) => {
    setFormData(prev => ({
      ...prev,
      anexos: prev.anexos?.filter((_, i) => i !== index)
    }));
  };

  const handleSave = () => {
    if (formData.motivoPendente === 'Devolução de produto') {
      if (!formData.observacaoDevolucao?.trim()) {
        setError('Campo "Observação da devolução" é obrigatório.');
        return;
      }
      if (!formData.notaDevolucao?.trim()) {
        setError('Campo "Número da nota fiscal" é obrigatório.');
        return;
      }
    }

    // Recalculate status based on new values
    const newStatus = calculateStatus(
      formData.motivoPendente || '',
      formData.dataChegada || '',
      formData.horarioChegada || '',
      formData.dataDescarga || '',
      formData.agenda || ''
    );

    const updatedRow = { ...formData, status: newStatus } as TransportRow;
    onSave(updatedRow);
    onClose();
  };

  // Determine if we need to show attachment section
  // Logic: Show if Reason is "Sinistro" OR contains "Devolução"
  const showAttachments = formData.motivoPendente === 'Sinistro' || (formData.motivoPendente && formData.motivoPendente.includes('Devolução'));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50 backdrop-blur-sm">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-lg flex flex-col max-h-[90vh] animate-fade-in relative">
        {/* Header Fixed */}
        <div className="flex-none bg-gray-50 px-6 py-4 border-b border-gray-200 flex justify-between items-center z-10">
          <div>
            <h3 className="text-lg font-bold text-gray-800 truncate pr-4">Editar Registro</h3>
            <p className="text-xs text-gray-500">CTRC: {row.cte}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 flex-shrink-0 p-2 bg-gray-100 rounded-full md:bg-transparent">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded text-sm border border-red-200">
              {error}
            </div>
          )}

          {/* 1. Status & Pendências (Prioridade Alta) */}
          <div>
            <label className="block text-sm font-bold text-gray-800 mb-1">Motivo do carro pendente</label>
            <select
              value={formData.motivoPendente || ''}
              onChange={handleReasonChange}
              className="w-full p-2.5 border border-gray-300 rounded-md focus:ring-brand-500 focus:border-brand-500 text-base sm:text-sm shadow-sm bg-white"
            >
              <option value="">-- Sem motivo (Limpar) --</option>
              {PENDING_REASONS.map(reason => (
                <option key={reason} value={reason}>{reason}</option>
              ))}
            </select>
            <p className="text-xs text-gray-500 mt-1">Selecione uma opção para marcar o status como <span className="font-bold text-red-600">Pendente</span>.</p>
          </div>

          {/* Detalhes da Devolução (Condicional) - Específico Prod */}
          {formData.motivoPendente === 'Devolução de produto' && (
            <div className="space-y-4 p-4 bg-red-50 border border-red-100 rounded-lg animate-fade-in">
              <h4 className="font-bold text-red-800 text-sm flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                Detalhes da Devolução
              </h4>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Número da nota fiscal <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={formData.notaDevolucao || ''}
                  onChange={e => setFormData({ ...formData, notaDevolucao: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-red-500 focus:border-red-500 text-base sm:text-sm"
                  placeholder="Ex: 123456"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Observação da devolução <span className="text-red-500">*</span>
                </label>
                <textarea
                  value={formData.observacaoDevolucao || ''}
                  onChange={e => setFormData({ ...formData, observacaoDevolucao: e.target.value })}
                  className="w-full p-2 border border-gray-300 rounded-md focus:ring-red-500 focus:border-red-500 min-h-[80px] text-base sm:text-sm"
                  placeholder="Descreva o motivo da devolução..."
                />
              </div>
            </div>
          )}

          {/* Seção de Anexos (Sinistro ou Devolução Geral) */}
          {showAttachments && (
             <div className="space-y-4 p-4 bg-gray-50 border border-gray-200 rounded-lg animate-fade-in">
               <h4 className="font-bold text-gray-700 text-sm flex items-center gap-2">
                 <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
                 Anexos e Evidências
               </h4>
               <p className="text-xs text-gray-500">Adicione fotos ou documentos relacionados ao sinistro/devolução.</p>
               
               <input 
                 type="file" 
                 ref={fileInputRef}
                 multiple
                 accept="image/*,.pdf"
                 onChange={handleFileUpload}
                 className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100"
               />

               {/* Attachment List */}
               {formData.anexos && formData.anexos.length > 0 && (
                 <div className="grid grid-cols-2 gap-2 mt-2">
                   {formData.anexos.map((att, index) => (
                     <div key={index} className="relative group border border-gray-200 rounded p-1 bg-white">
                        {att.type.startsWith('image/') ? (
                          <img src={att.url} alt={att.name} className="w-full h-20 object-cover rounded" />
                        ) : (
                          <div className="w-full h-20 flex items-center justify-center bg-gray-100 rounded text-gray-500 text-xs text-center p-1 break-all">
                            {att.name}
                          </div>
                        )}
                        <button
                          onClick={() => removeAttachment(index)}
                          className="absolute top-0 right-0 bg-red-500 text-white rounded-bl p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                          title="Remover"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                        </button>
                     </div>
                   ))}
                 </div>
               )}
             </div>
          )}

          {/* 2. Valores Financeiros */}
          <div className="grid grid-cols-2 gap-4">
             <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Valor Real (R$)</label>
                <div className="relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">R$</span>
                  </div>
                  <input 
                    type="number"
                    step="0.01"
                    value={formData.valorDescarga || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, valorDescarga: parseFloat(e.target.value) || 0 }))}
                    className="w-full pl-10 p-2.5 border border-gray-300 rounded-md focus:ring-emerald-500 focus:border-emerald-500 text-base sm:text-sm font-medium text-emerald-700"
                    placeholder="0.00"
                  />
                </div>
             </div>
             <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Valor Previsto (R$)</label>
                 <div className="relative rounded-md shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <span className="text-gray-500 sm:text-sm">R$</span>
                  </div>
                  <input 
                    type="number"
                    step="0.01"
                    value={formData.previsaoValorDescarga || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, previsaoValorDescarga: parseFloat(e.target.value) || 0 }))}
                    className="w-full pl-10 p-2.5 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 text-base sm:text-sm font-medium text-indigo-700"
                    placeholder="0.00"
                  />
                </div>
             </div>
          </div>

          <hr className="border-gray-100" />

          {/* 3. Datas Logísticas */}
          <div>
            <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Datas Logísticas</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Saída (Expedição)</label>
                  <input 
                    type="date"
                    value={toInputDate(formData.dataExpedicao)}
                    onChange={(e) => setFormData(prev => ({ ...prev, dataExpedicao: fromInputDate(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-brand-500 focus:border-brand-500 text-base sm:text-sm"
                  />
              </div>
              <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Agenda</label>
                  <input 
                    type="date"
                    value={toInputDate(formData.agenda)}
                    onChange={(e) => setFormData(prev => ({ ...prev, agenda: fromInputDate(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-brand-500 focus:border-brand-500 text-base sm:text-sm"
                  />
              </div>
              
              {/* Grupo de Chegada (Data e Hora) */}
              <div className="col-span-2 grid grid-cols-2 gap-4 bg-gray-50 p-2 rounded border border-gray-200">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Chegada (Data)</label>
                    <input 
                      type="date"
                      value={toInputDate(formData.dataChegada)}
                      onChange={(e) => setFormData(prev => ({ ...prev, dataChegada: fromInputDate(e.target.value) }))}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-brand-500 focus:border-brand-500 text-base sm:text-sm"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Chegada (Horário)</label>
                    <input 
                      type="time"
                      value={formData.horarioChegada || ''}
                      onChange={(e) => setFormData(prev => ({ ...prev, horarioChegada: e.target.value }))}
                      className="w-full p-2 border border-gray-300 rounded-md focus:ring-brand-500 focus:border-brand-500 text-base sm:text-sm"
                    />
                </div>
              </div>

              <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Descarga (Entrega Realizada)</label>
                  <input 
                    type="date"
                    value={toInputDate(formData.dataDescarga)}
                    onChange={(e) => setFormData(prev => ({ ...prev, dataDescarga: fromInputDate(e.target.value) }))}
                    className="w-full p-2 border border-gray-300 rounded-md focus:ring-brand-500 focus:border-brand-500 text-base sm:text-sm"
                  />
              </div>
            </div>
          </div>

        </div>

        {/* Footer Fixed */}
        <div className="flex-none px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3 z-10">
          <button 
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100 text-sm font-medium"
          >
            Cancelar
          </button>
          <button 
            onClick={handleSave}
            className="px-4 py-2 bg-brand-600 text-white rounded-md hover:bg-brand-700 text-sm font-medium shadow-sm"
          >
            Salvar Alterações
          </button>
        </div>
      </div>
    </div>
  );
};

export default EditModal;