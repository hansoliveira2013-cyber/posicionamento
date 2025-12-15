import React, { useState, useMemo, useEffect, useRef } from 'react';
import { TransportRow, Status, REQUIRED_COLUMNS } from '../types';
import { exportExcel, formatCurrency, parsePtBrDate } from '../services/excelService';
import EditModal from './EditModal';
import AnalyticsModal from './AnalyticsModal';
import ImageReportModal from './ImageReportModal';
import DailyRatesModal from './DailyRatesModal';

interface DashboardProps {
  data: TransportRow[];
  onReset: () => void;
  onUpdateRow: (row: TransportRow) => void;
  onAddFile: (file: File) => void;
  onLoadSample: () => void;
}

type ViewMode = 'comfortable' | 'compact';
type DateFilterField = 'dataExpedicao' | 'agenda' | 'dataChegada' | 'dataDescarga';

const Dashboard: React.FC<DashboardProps> = ({ data, onReset, onUpdateRow, onAddFile, onLoadSample }) => {
  const [searchTerm, setSearchTerm] = useState('');
  
  // Multi-select for Status (Empty set means "All")
  const [filterStatus, setFilterStatus] = useState<Set<string>>(new Set());
  const [isStatusFilterOpen, setIsStatusFilterOpen] = useState(false);
  const statusFilterRef = useRef<HTMLDivElement>(null);

  const [filterDriver, setFilterDriver] = useState<string>('all');
  const [sortConfig, setSortConfig] = useState<{ key: keyof TransportRow; direction: 'asc' | 'desc' } | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('compact');
  
  // Mobile UI States
  const [showFiltersMobile, setShowFiltersMobile] = useState(false);

  // Date Filters
  const [dateField, setDateField] = useState<DateFilterField>('dataExpedicao');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');

  // Modals
  const [isAnalyticsOpen, setIsAnalyticsOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImageReportOpen, setIsImageReportOpen] = useState(false);
  const [isDailyRatesOpen, setIsDailyRatesOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<TransportRow | null>(null);
  
  // Column Visibility State
  const [visibleColumns, setVisibleColumns] = useState<Set<string>>(new Set([
    'status',
    ...REQUIRED_COLUMNS.map(c => c.key),
    'notaDevolucao',
    'observacaoDevolucao'
  ]));
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const columnSelectorRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Close dropdowns when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (columnSelectorRef.current && !columnSelectorRef.current.contains(event.target as Node)) {
        setIsColumnSelectorOpen(false);
      }
      if (statusFilterRef.current && !statusFilterRef.current.contains(event.target as Node)) {
        setIsStatusFilterOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Unique values for filters
  const drivers = useMemo(() => Array.from(new Set(data.map(r => r.motorista).filter(Boolean))).sort(), [data]);

  const toggleStatusFilter = (status: string) => {
    const newSet = new Set(filterStatus);
    if (newSet.has(status)) {
      newSet.delete(status);
    } else {
      newSet.add(status);
    }
    setFilterStatus(newSet);
  };

  // Filtering Logic
  const filteredData = useMemo(() => {
    return data.filter(row => {
      // 1. Text Search
      const matchesSearch = Object.values(row).some(val => 
        String(val).toLowerCase().includes(searchTerm.toLowerCase())
      );
      
      // 2. Status Filter (Multi-select)
      // If set is empty, show all. Else, check if status is in set.
      const matchesStatus = filterStatus.size === 0 || filterStatus.has(row.status);

      // 3. Driver Filter
      const matchesDriver = filterDriver === 'all' || row.motorista === filterDriver;

      // 4. Date Range Filter
      let matchesDate = true;
      if (startDate || endDate) {
        const rowDateStr = row[dateField] as string; // Format: DD/MM/YYYY
        const rowDate = parsePtBrDate(rowDateStr);
        
        if (rowDate) {
          if (startDate) {
            const start = new Date(startDate); // Format: YYYY-MM-DD
            // Reset hours for fair comparison
            start.setHours(0,0,0,0);
            rowDate.setHours(0,0,0,0);
            if (rowDate < start) matchesDate = false;
          }
          if (endDate && matchesDate) {
            const end = new Date(endDate);
            end.setHours(0,0,0,0);
            rowDate.setHours(0,0,0,0);
            if (rowDate > end) matchesDate = false;
          }
        } else {
          matchesDate = false;
        }
      }

      return matchesSearch && matchesStatus && matchesDriver && matchesDate;
    });
  }, [data, searchTerm, filterStatus, filterDriver, startDate, endDate, dateField]);

  // Sorting Logic
  const sortedData = useMemo(() => {
    if (!sortConfig) return filteredData;
    return [...filteredData].sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      const safeA = aVal === undefined || aVal === null ? '' : aVal;
      const safeB = bVal === undefined || bVal === null ? '' : bVal;

      if (safeA < safeB) return sortConfig.direction === 'asc' ? -1 : 1;
      if (safeA > safeB) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredData, sortConfig]);

  const handleSort = (key: keyof TransportRow) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const toggleColumn = (key: string) => {
    const newSet = new Set(visibleColumns);
    if (newSet.has(key)) {
      newSet.delete(key);
    } else {
      newSet.add(key);
    }
    setVisibleColumns(newSet);
  };

  const openEditModal = (row: TransportRow) => {
    setEditingRow(row);
    setIsModalOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      onAddFile(e.target.files[0]);
      // Reset input value to allow selecting same file again if needed
      e.target.value = '';
    }
  };

  // Stats for Header
  const stats = useMemo(() => ({
    total: filteredData.length,
    pendente: filteredData.filter(r => r.status === Status.PENDENTE).length,
    aguardando: filteredData.filter(r => r.status === Status.AGUARDANDO).length,
    emRota: filteredData.filter(r => r.status === Status.EM_ROTA).length,
    entregue: filteredData.filter(r => r.status === Status.ENTREGUE).length,
    totalValor: filteredData.reduce((acc, curr) => acc + (typeof curr.valorDescarga === 'number' ? curr.valorDescarga : 0), 0),
    totalPrevisao: filteredData.reduce((acc, curr) => acc + (typeof curr.previsaoValorDescarga === 'number' ? curr.previsaoValorDescarga : 0), 0)
  }), [filteredData]);

  const statusColor = (status: Status) => {
    switch (status) {
      case Status.PENDENTE: return 'bg-red-100 text-red-800 border-red-200';
      case Status.AGUARDANDO: return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case Status.EM_ROTA: return 'bg-blue-100 text-blue-800 border-blue-200';
      case Status.ENTREGUE: return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  // View Mode Styles
  const tablePadding = viewMode === 'compact' ? 'px-2 py-1' : 'px-4 py-3';
  const fontSize = viewMode === 'compact' ? 'text-xs' : 'text-sm';
  const headerPadding = viewMode === 'compact' ? 'px-2 py-2' : 'px-4 py-3';

  // Date Label Helper
  const getDateLabel = () => {
    const label = REQUIRED_COLUMNS.find(c => c.key === dateField)?.label || dateField;
    if (startDate && endDate) return `${label}: ${startDate.split('-').reverse().join('/')} até ${endDate.split('-').reverse().join('/')}`;
    if (startDate) return `${label}: A partir de ${startDate.split('-').reverse().join('/')}`;
    if (endDate) return `${label}: Até ${endDate.split('-').reverse().join('/')}`;
    return 'Todos os períodos';
  };

  return (
    <div className="w-full max-w-[99%] md:max-w-[98%] mx-auto py-2 md:py-4 pb-20">
      <EditModal 
        isOpen={isModalOpen}
        row={editingRow}
        onClose={() => setIsModalOpen(false)}
        onSave={onUpdateRow}
      />

      <AnalyticsModal 
        isOpen={isAnalyticsOpen}
        data={filteredData}
        onClose={() => setIsAnalyticsOpen(false)}
        dateRangeLabel={getDateLabel()}
      />

      <ImageReportModal 
        isOpen={isImageReportOpen}
        data={filteredData}
        filterStatus={filterStatus}
        onClose={() => setIsImageReportOpen(false)}
      />
      
      <DailyRatesModal 
        isOpen={isDailyRatesOpen}
        data={filteredData}
        onClose={() => setIsDailyRatesOpen(false)}
      />

      {/* Hidden File Input for "Add More" */}
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept=".xlsx, .xls" 
        className="hidden" 
      />

      {/* Header Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-3 md:p-4 mb-4 md:mb-6 relative z-30">
        
        {/* Top Bar: Stats & Main Actions */}
        <div className="flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center mb-4 md:mb-6">
          
          {/* Horizontal Scroller for Stats on Mobile */}
          <div className="w-full overflow-x-auto pb-2 xl:pb-0 scrollbar-hide">
            <div className="flex flex-nowrap xl:flex-wrap gap-2 text-xs md:text-sm min-w-max">
               {/* Monetary Values (Painéis de Valor) */}
               <div className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold whitespace-nowrap shadow-sm">
                 Real: {formatCurrency(stats.totalValor)}
               </div>
               <div className="px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-800 border border-indigo-200 font-bold whitespace-nowrap shadow-sm">
                 Previsto: {formatCurrency(stats.totalPrevisao)}
               </div>
               
               {/* Divider */}
               <div className="w-px bg-gray-300 mx-1"></div>

               {/* Counts */}
               <div className="px-3 py-1.5 rounded-full bg-gray-100 border border-gray-200 font-medium whitespace-nowrap">
                 Total: {stats.total}
               </div>
               <div className="px-3 py-1.5 rounded-full bg-red-50 text-red-700 border border-red-100 font-medium whitespace-nowrap">
                 Pendentes: {stats.pendente}
               </div>
               <div className="px-3 py-1.5 rounded-full bg-yellow-50 text-yellow-700 border border-yellow-100 font-medium whitespace-nowrap">
                 Aguardando: {stats.aguardando}
               </div>
               <div className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium whitespace-nowrap">
                 Em Rota: {stats.emRota}
               </div>
               <div className="px-3 py-1.5 rounded-full bg-green-50 text-green-700 border border-green-100 font-medium whitespace-nowrap">
                 Entregue: {stats.entregue}
               </div>
            </div>
          </div>
          
          <div className="grid grid-cols-2 md:flex md:flex-wrap gap-2 w-full xl:w-auto">
             {/* Analytics Button */}
             <button
              onClick={() => setIsAnalyticsOpen(true)}
              disabled={data.length === 0}
              className={`col-span-2 md:col-span-auto md:flex-1 xl:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-indigo-50 border border-indigo-200 text-indigo-700 rounded-lg hover:bg-indigo-100 transition text-sm font-medium ${data.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
              Dashboard
            </button>

             {/* DAILY RATES BUTTON */}
             <button
              onClick={() => setIsDailyRatesOpen(true)}
              disabled={data.length === 0}
              className={`col-span-1 md:flex-1 xl:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-orange-50 border border-orange-200 text-orange-700 rounded-lg hover:bg-orange-100 transition text-sm font-medium ${data.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
              Diárias
            </button>

             {/* IMAGE REPORT BUTTON (WHATSAPP) */}
             <button
              onClick={() => setIsImageReportOpen(true)}
              disabled={data.length === 0}
              className={`col-span-1 md:flex-1 xl:flex-none flex items-center justify-center gap-2 px-3 py-2 bg-green-600 border border-green-700 text-white rounded-lg hover:bg-green-700 transition text-sm font-medium shadow-sm ${data.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
              Gerar Imagem
            </button>

            {/* Mobile Toggle Filters */}
            <button
              onClick={() => setShowFiltersMobile(!showFiltersMobile)}
              className="col-span-2 md:hidden flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 border border-gray-300 text-gray-700 rounded-lg text-sm font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" /></svg>
              {showFiltersMobile ? 'Ocultar Filtros' : 'Filtros e Buscas'}
            </button>

            {/* Column Selector */}
            <div className="relative col-span-1" ref={columnSelectorRef}>
              <button
                onClick={() => setIsColumnSelectorOpen(!isColumnSelectorOpen)}
                className="w-full xl:w-auto flex items-center justify-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm font-medium"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" /></svg>
                Colunas
              </button>
              
              {isColumnSelectorOpen && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-xl z-50 animate-fade-in-down">
                  <div className="p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-lg">
                    <span className="font-bold text-xs text-gray-600 uppercase">Exibir / Ocultar</span>
                  </div>
                  <div className="p-2 max-h-80 overflow-y-auto space-y-1">
                    <label className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input type="checkbox" checked={visibleColumns.has('status')} onChange={() => toggleColumn('status')} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span className="text-sm text-gray-700">Status</span>
                    </label>
                    {REQUIRED_COLUMNS.map(col => (
                      <label key={col.key} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                        <input type="checkbox" checked={visibleColumns.has(col.key)} onChange={() => toggleColumn(col.key)} className="rounded text-brand-600 focus:ring-brand-500" />
                        <span className="text-sm text-gray-700">{col.label}</span>
                      </label>
                    ))}
                    <label className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input type="checkbox" checked={visibleColumns.has('notaDevolucao')} onChange={() => toggleColumn('notaDevolucao')} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span className="text-sm text-gray-700">Nota da Devolução</span>
                    </label>
                    <label className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                      <input type="checkbox" checked={visibleColumns.has('observacaoDevolucao')} onChange={() => toggleColumn('observacaoDevolucao')} className="rounded text-brand-600 focus:ring-brand-500" />
                      <span className="text-sm text-gray-700">Observação</span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setViewMode(prev => prev === 'compact' ? 'comfortable' : 'compact')}
              className="hidden md:flex flex-1 xl:flex-none items-center justify-center gap-2 px-3 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition text-sm font-medium"
            >
              {viewMode === 'compact' ? 'Expandir' : 'Compactar'}
            </button>
            <button 
              onClick={() => exportExcel(sortedData, `Relatorio_FN_${new Date().toISOString().split('T')[0]}`)}
              disabled={data.length === 0}
              className={`col-span-1 flex-1 xl:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition text-sm font-medium ${data.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Excel
            </button>
            
            {/* Add More Files Button */}
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="col-span-1 flex-1 xl:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-lg hover:bg-brand-700 transition text-sm font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
              {data.length === 0 ? "Adicionar Planilha" : "Adicionar Mais"}
            </button>
            
            {/* Sample Data Button */}
            <button
               onClick={onLoadSample}
               className="col-span-1 flex-1 xl:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-200 transition text-sm font-medium"
               title="Carregar dados de exemplo"
            >
               Exemplo
            </button>

            <button 
              onClick={onReset}
              disabled={data.length === 0}
              className={`col-span-2 md:col-span-auto md:flex-1 xl:flex-none px-4 py-2 bg-white border border-red-200 text-red-600 rounded-lg hover:bg-red-50 transition text-sm font-medium ${data.length === 0 ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              Resetar Tudo
            </button>
          </div>
        </div>

        {/* Collapsible Filters Container (Hidden on mobile unless toggled) */}
        <div className={`${showFiltersMobile ? 'block' : 'hidden'} md:block animate-fade-in`}>
          {/* Date Filters Section */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 mb-4 p-3 md:p-4 bg-gray-50 rounded-lg border border-gray-200">
             <div className="md:col-span-12">
               <h3 className="text-xs font-bold text-gray-500 uppercase mb-2">Filtros de Data</h3>
             </div>
             
             <div className="md:col-span-4">
               <label className="block text-xs text-gray-500 mb-1">Filtrar por qual data?</label>
               <select 
                 value={dateField}
                 onChange={(e) => setDateField(e.target.value as DateFilterField)}
                 className="w-full text-base sm:text-sm rounded-md border-gray-300 focus:ring-brand-500 focus:border-brand-500"
               >
                 <option value="dataExpedicao">Saída</option>
                 <option value="agenda">Agenda</option>
                 <option value="dataChegada">Chegada</option>
                 <option value="dataDescarga">Data da Descarga</option>
               </select>
             </div>
             
             <div className="md:col-span-3">
               <label className="block text-xs text-gray-500 mb-1">De</label>
               <input 
                 type="date" 
                 value={startDate}
                 onChange={(e) => setStartDate(e.target.value)}
                 className="w-full text-base sm:text-sm rounded-md border-gray-300 focus:ring-brand-500 focus:border-brand-500"
               />
             </div>
             
             <div className="md:col-span-3">
               <label className="block text-xs text-gray-500 mb-1">Até</label>
               <input 
                 type="date" 
                 value={endDate}
                 onChange={(e) => setEndDate(e.target.value)}
                 className="w-full text-base sm:text-sm rounded-md border-gray-300 focus:ring-brand-500 focus:border-brand-500"
               />
             </div>

             <div className="md:col-span-2 flex items-end">
               <button 
                 onClick={() => { setStartDate(''); setEndDate(''); }}
                 className="w-full px-3 py-2 text-sm text-gray-600 bg-white border border-gray-300 rounded hover:bg-gray-50"
                 disabled={!startDate && !endDate}
               >
                 Limpar
               </button>
             </div>
          </div>

          {/* General Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative">
              <input 
                type="text" 
                placeholder="Buscar (CTRC, Cliente, etc)..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-3 w-full p-2.5 bg-white border border-gray-300 text-gray-900 text-base sm:text-sm rounded-lg focus:ring-brand-500 focus:border-brand-500 block" 
              />
            </div>
            
            {/* Multi-select Status Filter */}
            <div className="relative" ref={statusFilterRef}>
              <button 
                onClick={() => setIsStatusFilterOpen(!isStatusFilterOpen)}
                className="w-full flex items-center justify-between bg-white border border-gray-300 text-gray-700 text-base sm:text-sm rounded-lg focus:ring-brand-500 focus:border-brand-500 p-2.5"
              >
                <span className="truncate">
                  {filterStatus.size === 0 ? 'Todos os Status' : `${filterStatus.size} selecionado(s)`}
                </span>
                <svg className="w-4 h-4 ml-2 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
              </button>
              
              {isStatusFilterOpen && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg">
                   <div className="p-2 space-y-1 max-h-60 overflow-y-auto">
                      <label className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                         <input 
                           type="checkbox" 
                           checked={filterStatus.size === 0} 
                           onChange={() => setFilterStatus(new Set())} 
                           className="rounded text-brand-600 focus:ring-brand-500" 
                         />
                         <span className="text-sm">Todos</span>
                      </label>
                      {Object.values(Status).map(s => (
                         <label key={s} className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer">
                           <input 
                             type="checkbox" 
                             checked={filterStatus.has(s)} 
                             onChange={() => toggleStatusFilter(s)} 
                             className="rounded text-brand-600 focus:ring-brand-500" 
                           />
                           <span className="text-sm">{s}</span>
                         </label>
                      ))}
                   </div>
                </div>
              )}
            </div>

            <select 
              value={filterDriver} 
              onChange={(e) => setFilterDriver(e.target.value)}
              className="bg-white border border-gray-300 text-gray-900 text-base sm:text-sm rounded-lg focus:ring-brand-500 focus:border-brand-500 block w-full p-2.5"
            >
              <option value="all">Todos os Motoristas</option>
              {drivers.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            
            {/* Filter Summary Values */}
            <div className="flex flex-col justify-center px-3 py-1 bg-gray-50 rounded-lg border border-gray-300 text-right">
              <div className="flex justify-between items-center text-xs text-gray-500">
                <span>Previsto:</span>
                <span className="font-mono font-medium text-gray-700">{formatCurrency(stats.totalPrevisao)}</span>
              </div>
              <div className="flex justify-between items-center text-sm font-bold text-gray-800">
                <span>Real:</span>
                <span className="font-mono text-emerald-600">{formatCurrency(stats.totalValor)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Responsive Table / Cards */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Mobile View (Cards) */}
        <div className="md:hidden bg-gray-50">
          {sortedData.length > 0 ? (
            sortedData.map((row) => (
              <div key={row.id} className="bg-white mb-3 p-4 border-y md:border border-gray-200 shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-bold text-gray-800 text-lg">CTRC: {row.cte}</h3>
                    <p className="text-sm font-medium text-gray-600 flex items-center gap-1">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                      {row.motorista}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                     <span className={`px-2 py-1 text-xs font-semibold rounded-full border ${statusColor(row.status)}`}>
                      {row.status}
                    </span>
                    <button 
                      onClick={() => openEditModal(row)}
                      className="flex items-center gap-1 px-3 py-1 bg-brand-50 text-brand-700 border border-brand-200 rounded text-xs font-semibold active:bg-brand-100"
                    >
                      Editar
                    </button>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-sm text-gray-600 mt-3 pt-3 border-t border-gray-100">
                   <div className="col-span-2">
                      <span className="text-xs text-gray-400 uppercase font-bold">Cliente / Destino</span>
                      <div className="truncate">{row.cliente}</div>
                      <div className="font-medium text-gray-800">{row.destino}</div>
                   </div>
                   
                   {row.motivoPendente && (
                     <div className="col-span-2 bg-red-50 p-2 rounded border border-red-100">
                       <span className="text-xs text-red-500 font-bold uppercase block">Motivo Pendente</span> 
                       <span className="text-red-700 font-medium">{row.motivoPendente}</span>
                     </div>
                   )}
                   
                   <div>
                      <span className="text-xs text-gray-400 uppercase font-bold block">Expedição</span>
                      {row.dataExpedicao || '-'}
                   </div>
                   <div>
                      <span className="text-xs text-gray-400 uppercase font-bold block">Agenda</span>
                      {row.agenda || '-'}
                   </div>

                   <div>
                      <span className="text-xs text-gray-400 uppercase font-bold block">Valor</span>
                      {formatCurrency(row.valorDescarga)}
                   </div>
                   <div>
                      <span className="text-xs text-gray-400 uppercase font-bold block">Prev. Valor</span>
                      {formatCurrency(row.previsaoValorDescarga)}
                   </div>
                </div>
              </div>
            ))
          ) : (
             <div className="p-8 text-center bg-white">
                <p className="text-gray-500 font-medium">Nenhum dado para exibir.</p>
                <button onClick={() => fileInputRef.current?.click()} className="mt-2 text-brand-600 underline text-sm">Adicionar Planilha</button>
             </div>
          )}
        </div>

        {/* Desktop View (Table) with Fixed Height and Sticky Header */}
        <div className="hidden md:block overflow-x-auto overflow-y-auto max-h-[75vh]">
          <table className="w-full text-left border-collapse relative">
            <thead className="sticky top-0 z-20 shadow-md">
              <tr className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider">
                {/* Status Column (Fixed Left AND Top) */}
                {visibleColumns.has('status') && (
                  <th className={`${headerPadding} ${fontSize} font-bold text-center w-40 bg-gray-50 sticky left-0 top-0 z-30 shadow-sm border-r border-gray-200`}>Status</th>
                )}
                
                {REQUIRED_COLUMNS.map((col) => {
                  if (!visibleColumns.has(col.key)) return null;
                  return (
                    <th 
                      key={col.key} 
                      className={`${headerPadding} ${fontSize} cursor-pointer hover:bg-gray-100 whitespace-nowrap group bg-gray-50`}
                      onClick={() => handleSort(col.key)}
                    >
                      <div className="flex items-center gap-1">
                        {col.label}
                        {sortConfig?.key === col.key && (
                          <span className="text-brand-600">
                            {sortConfig.direction === 'asc' ? '↑' : '↓'}
                          </span>
                        )}
                        <span className="opacity-0 group-hover:opacity-100 text-gray-300 text-[10px]">↕</span>
                      </div>
                    </th>
                  );
                })}
                 {visibleColumns.has('notaDevolucao') && <th className={`${headerPadding} ${fontSize} whitespace-nowrap bg-gray-50`}>Nota Devolução</th>}
                 {visibleColumns.has('observacaoDevolucao') && <th className={`${headerPadding} ${fontSize} min-w-[200px] bg-gray-50`}>Observação</th>}
                 <th className={`${headerPadding} ${fontSize} text-center bg-gray-50`}>Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {sortedData.length > 0 ? (
                sortedData.map((row) => (
                  <tr key={row.id} className="hover:bg-blue-50/50 transition-colors group">
                    {/* Status Cell with Integrated Edit Button (Sticky Left) */}
                    {visibleColumns.has('status') && (
                      <td className={`${tablePadding} text-center sticky left-0 bg-white group-hover:bg-blue-50/50 border-r border-gray-100 z-10`}>
                        <div className="flex items-center justify-between gap-1">
                          {/* Removed truncate to allow wrapping if text is long, improving readability */}
                          <span className={`flex-1 inline-block px-2 py-0.5 rounded text-[10px] md:text-xs font-semibold border ${statusColor(row.status)}`}>
                            {row.status}
                          </span>
                          <button 
                             onClick={() => openEditModal(row)}
                             className="text-gray-400 hover:text-brand-600 transition p-1 rounded hover:bg-brand-50"
                             title="Editar Registro"
                          >
                             <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                          </button>
                        </div>
                      </td>
                    )}
                    
                    {REQUIRED_COLUMNS.map((col) => {
                       if (!visibleColumns.has(col.key)) return null;
                       const val = row[col.key];
                       
                       // Special formatting for value/date
                       let displayVal: React.ReactNode = val;
                       if (col.key === 'valorDescarga' || col.key === 'previsaoValorDescarga') {
                         displayVal = <span className="font-mono">{formatCurrency(val as number)}</span>;
                       } else if (col.key === 'motivoPendente' && val) {
                         displayVal = <span className="text-red-600 font-medium">{val}</span>;
                       }

                       return (
                        <td key={col.key} className={`${tablePadding} ${fontSize} text-gray-700 whitespace-nowrap max-w-[200px] truncate`} title={String(val)}>
                          {displayVal}
                        </td>
                       );
                    })}

                    {visibleColumns.has('notaDevolucao') && <td className={`${tablePadding} ${fontSize} text-gray-700`}>{row.notaDevolucao}</td>}
                    {visibleColumns.has('observacaoDevolucao') && <td className={`${tablePadding} ${fontSize} text-gray-700 truncate max-w-[200px]`} title={row.observacaoDevolucao}>{row.observacaoDevolucao}</td>}
                    
                    <td className={`${tablePadding} text-center`}>
                      <button 
                        onClick={() => openEditModal(row)}
                        className="text-gray-400 hover:text-brand-600 transition p-1 rounded hover:bg-brand-50"
                        title="Editar Registro"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={REQUIRED_COLUMNS.length + 5} className="p-12 text-center text-gray-400">
                    <div className="flex flex-col items-center gap-3">
                      <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                      <p className="text-lg font-medium text-gray-500">Comece importando sua planilha</p>
                      <div className="flex gap-4 mt-2">
                        <button onClick={() => fileInputRef.current?.click()} className="text-brand-600 hover:text-brand-700 font-medium border border-brand-200 px-4 py-2 rounded-lg bg-brand-50 hover:bg-brand-100 transition">
                           Adicionar Planilha
                        </button>
                        <button onClick={onLoadSample} className="text-gray-500 hover:text-gray-700 font-medium border border-gray-200 px-4 py-2 rounded-lg bg-gray-50 hover:bg-gray-100 transition">
                           Carregar Exemplo
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Footer info */}
        <div className="bg-gray-50 border-t border-gray-200 p-2 md:p-3 text-xs text-gray-500 flex justify-between items-center">
          <div>Exibindo {sortedData.length} registros</div>
          <div className="hidden md:block">Clique no cabeçalho para ordenar • Scroll vertical habilitado</div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;