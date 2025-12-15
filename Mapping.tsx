import React, { useState, useEffect } from 'react';
import { ColumnMapping, REQUIRED_COLUMNS } from '../types';

interface MappingProps {
  fileHeaders: string[];
  onConfirm: (mapping: ColumnMapping[]) => void;
  onCancel: () => void;
}

const Mapping: React.FC<MappingProps> = ({ fileHeaders, onConfirm, onCancel }) => {
  const [mapping, setMapping] = useState<ColumnMapping[]>([]);

  // Auto-match headers based on similarity and aliases
  useEffect(() => {
    const initialMapping: ColumnMapping[] = REQUIRED_COLUMNS.map(req => {
      // Find exact match, key match, or alias match (case-insensitive)
      const match = fileHeaders.find(h => {
        const cleanHeader = h.trim().toLowerCase();
        
        if (cleanHeader === req.label.toLowerCase()) return true;
        if (cleanHeader === req.key.toLowerCase()) return true;
        if (req.aliases.some(alias => alias.toLowerCase() === cleanHeader)) return true;
        
        return false;
      });

      return {
        target: req.key,
        label: req.label,
        source: match || '' // Empty string implies not found
      };
    });
    setMapping(initialMapping);
  }, [fileHeaders]);

  const handleSourceChange = (targetKey: string, newSource: string) => {
    setMapping(prev => prev.map(m => m.target === targetKey ? { ...m, source: newSource } : m));
  };

  const isValid = mapping.every(m => m.source !== '');

  return (
    <div className="max-w-4xl mx-auto mt-8 bg-white rounded-xl shadow-lg border border-gray-100 overflow-hidden">
      <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Mapeamento de Colunas</h2>
          <p className="text-sm text-gray-500">
            Algumas colunas não foram identificadas automaticamente. Verifique os nomes abaixo.
          </p>
        </div>
        <button onClick={onCancel} className="text-gray-500 hover:text-red-600 text-sm">Cancelar</button>
      </div>

      <div className="p-6 overflow-auto max-h-[60vh]">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mapping.map((field) => (
              <div key={field.target} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  {field.label} <span className="text-red-500">*</span>
                  <div className="text-xs text-gray-400 font-normal mt-0.5">
                    Aceita: {field.label}, {REQUIRED_COLUMNS.find(c => c.key === field.target)?.aliases.slice(0, 3).join(', ')}...
                  </div>
                </label>
                <select
                  value={field.source}
                  onChange={(e) => handleSourceChange(field.target, e.target.value)}
                  className={`w-full p-2 border rounded-md shadow-sm focus:ring-brand-500 focus:border-brand-500 ${
                    field.source === '' ? 'border-red-300 bg-red-50' : 'border-gray-300'
                  }`}
                >
                  <option value="">-- Selecione a coluna --</option>
                  {fileHeaders.map((header) => (
                    <option key={header} value={header}>{header}</option>
                  ))}
                </select>
                {field.source === '' && (
                  <p className="text-xs text-red-500 mt-1">Campo obrigatório não encontrado automaticamente</p>
                )}
              </div>
            ))}
        </div>
      </div>

      <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
        <button 
          onClick={onCancel}
          className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-100"
        >
          Voltar
        </button>
        <button
          onClick={() => onConfirm(mapping)}
          disabled={!isValid}
          className={`px-4 py-2 rounded-md text-white font-medium ${
            isValid ? 'bg-brand-600 hover:bg-brand-700' : 'bg-gray-400 cursor-not-allowed'
          }`}
        >
          Confirmar e Processar
        </button>
      </div>
    </div>
  );
};

export default Mapping;