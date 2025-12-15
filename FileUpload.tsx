import React, { useCallback, useState } from 'react';

interface FileUploadProps {
  onFileSelect: (file: File) => void;
  onLoadSample: () => void;
}

const FileUpload: React.FC<FileUploadProps> = ({ onFileSelect, onLoadSample }) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onFileSelect(e.target.files[0]);
    }
  };

  return (
    <div className="max-w-xl mx-auto mt-6 md:mt-10 p-4 md:p-6 bg-white rounded-xl shadow-lg border border-gray-100">
      <div className="text-center mb-6">
        <h2 className="text-xl md:text-2xl font-bold text-gray-800">Importar Planilha</h2>
        <p className="text-gray-500 mt-2 text-sm md:text-base">Faça upload do arquivo .xlsx de acompanhamento</p>
      </div>

      <div
        className={`relative border-2 border-dashed rounded-lg p-6 md:p-10 text-center transition-all duration-200 ease-in-out ${
          isDragging
            ? 'border-brand-500 bg-brand-50'
            : 'border-gray-300 hover:border-brand-500 hover:bg-gray-50'
        }`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".xlsx, .xls"
          onChange={handleFileInput}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
        
        <div className="flex flex-col items-center justify-center space-y-3">
          <svg className="w-10 h-10 md:w-12 md:h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <div className="text-sm text-gray-600">
            <span className="font-semibold text-brand-600">Clique para selecionar</span> ou arraste o arquivo aqui
          </div>
          <p className="text-xs text-gray-400">Suporta arquivos .xlsx</p>
        </div>
      </div>

      <div className="mt-6 text-center">
        <button 
          onClick={onLoadSample}
          className="text-sm text-gray-500 hover:text-brand-600 underline cursor-pointer"
        >
          Carregar dados de exemplo (Teste)
        </button>
      </div>
    </div>
  );
};

export default FileUpload;