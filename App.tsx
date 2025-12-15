import React, { useState } from 'react';
import FileUpload from './components/FileUpload';
import Mapping from './components/Mapping';
import Dashboard from './components/Dashboard';
import Login from './components/Login';
import { readExcelFile, processData } from './services/excelService';
import { TransportRow, RawRow, ColumnMapping, REQUIRED_COLUMNS } from './types';

enum AppStep {
  UPLOAD,
  MAPPING,
  DASHBOARD
}

const App: React.FC = () => {
  // Authentication State
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // App Data State - Start directly at DASHBOARD to skip the upload screen
  const [step, setStep] = useState<AppStep>(AppStep.DASHBOARD);
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawData, setRawData] = useState<RawRow[]>([]);
  const [transportData, setTransportData] = useState<TransportRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Helper to find a matching header in the file for a required column
  const findMatchingHeader = (reqColumn: typeof REQUIRED_COLUMNS[0], fileHeaders: string[]): string | undefined => {
    return fileHeaders.find(h => {
      const cleanHeader = h.trim().toLowerCase();
      // Check exact label match
      if (cleanHeader === reqColumn.label.toLowerCase()) return true;
      // Check key match
      if (cleanHeader === reqColumn.key.toLowerCase()) return true;
      // Check aliases
      if (reqColumn.aliases.some(alias => cleanHeader === alias.toLowerCase())) return true;
      return false;
    });
  };

  const handleLogin = (status: boolean) => {
    setIsAuthenticated(status);
    // Ensure we are on the dashboard upon login
    setStep(AppStep.DASHBOARD);
  };

  const handleLogout = () => {
    // Removed confirm dialog to ensure immediate action and avoid browser blocking issues
    setIsAuthenticated(false);
    setTransportData([]);
    setRawData([]);
    // Keep at dashboard step logically for next login, though login screen hides it
    setStep(AppStep.DASHBOARD);
  };

  const handleFileSelect = async (file: File) => {
    setError(null);
    try {
      const { headers, data } = await readExcelFile(file);
      setRawHeaders(headers);
      setRawData(data);
      
      // Check if all required columns match either by name or alias
      const allFound = REQUIRED_COLUMNS.every(req => 
        findMatchingHeader(req, headers) !== undefined
      );

      if (allFound) {
        // Auto-map and go straight to dashboard
        const autoMapping: ColumnMapping[] = REQUIRED_COLUMNS.map(req => ({
          target: req.key,
          label: req.label,
          source: findMatchingHeader(req, headers) || ''
        }));
        const processed = processData(data, autoMapping);
        setTransportData(processed);
        setStep(AppStep.DASHBOARD);
      } else {
        // Go to mapping screen
        setStep(AppStep.MAPPING);
      }
    } catch (err) {
      console.error(err);
      setError('Erro ao ler o arquivo. Certifique-se que é um arquivo Excel (.xlsx) válido.');
    }
  };

  const handleAppendFile = async (file: File) => {
    setError(null);
    try {
      const { headers, data } = await readExcelFile(file);
      
      // Attempt auto-mapping for appended file
      const autoMapping: ColumnMapping[] = REQUIRED_COLUMNS.map(req => ({
        target: req.key,
        label: req.label,
        source: findMatchingHeader(req, headers) || ''
      }));

      // Check if critical columns are missing
      const criticalMissing = autoMapping.filter(m => m.source === '').length > REQUIRED_COLUMNS.length / 2; // Arbitrary threshold
      
      if (criticalMissing) {
         // If too many columns are missing, we can't safely append without mapping UI, which complicates the flow.
         // For now, we alert the user.
         alert("O arquivo selecionado tem uma estrutura muito diferente. Não foi possível adicionar automaticamente.");
         return;
      }

      const processed = processData(data, autoMapping);
      
      // Append to existing data
      setTransportData(prev => [...prev, ...processed]);
      setRawData(prev => [...prev, ...data]); // Keep raw data synced just in case

    } catch (err) {
      console.error(err);
      alert('Erro ao adicionar a planilha. Verifique o arquivo.');
    }
  };

  const handleMappingConfirm = (mapping: ColumnMapping[]) => {
    try {
      const processed = processData(rawData, mapping);
      setTransportData(processed);
      setStep(AppStep.DASHBOARD);
    } catch (err) {
      setError('Erro ao processar dados com o mapeamento selecionado.');
    }
  };

  const handleUpdateRow = (updatedRow: TransportRow) => {
    setTransportData(prevData => 
      prevData.map(row => row.id === updatedRow.id ? updatedRow : row)
    );
  };

  const handleReset = () => {
    if (confirm("Tem certeza que deseja limpar todos os dados?")) {
      setTransportData([]);
      setRawData([]);
      // Stay on dashboard, but empty
      setStep(AppStep.DASHBOARD);
    }
  };

  const loadSampleData = () => {
    // Generate some fake data for testing
    const sampleHeaders = REQUIRED_COLUMNS.map(c => c.label);
    const sampleRows: RawRow[] = Array.from({ length: 15 }).map((_, i) => {
      // Logic to generate varied data for testing status and calculations
      const hasAgenda = i % 4 !== 1; // Most have agenda
      const hasDescarga = i % 4 === 2 || i === 0; // Some have discharge
      
      let agenda = '';
      let descarga = '';
      
      if (i === 0) {
        // Case: Delivered same day (0 days)
        agenda = '10/05/2024';
        descarga = '10/05/2024';
      } else if (i === 2) {
        // Case: Delivered after 3 days
        agenda = '10/05/2024';
        descarga = '13/05/2024';
      } else if (hasAgenda) {
        agenda = '12/05/2024';
      }
      
      if (i === 6) {
        // Case: Delivered after 1 day
        agenda = '12/05/2024';
        descarga = '13/05/2024';
      }

      return {
        'Número do CTE': `CTE-00${i+1}`,
        'Nome do motorista': ['João Silva', 'Maria Souza', 'Pedro Alves'][i % 3],
        'Destino': ['São Paulo', 'Rio de Janeiro', 'Curitiba'][i % 3],
        'Cliente para entrega': `Cliente ${i+1}`,
        'PM (Protocolo de montagem)': `PM-${100+i}`,
        'Nota fiscal': `NF-${5000+i}`,
        'Placa': `ABC-1${i}34`,
        'Data da expedição': '10/05/2024',
        'Agenda': agenda,
        'Horário de chegada': i % 4 === 1 ? '10:00' : '',
        'Data de chegada': '12/05/2024',
        'Data da descarga': descarga,
        'Valor da descarga': 150.00 + (i * 10),
        'Previsão Valor Descarga': 140.00 + (i * 10),
        'Número de complementar no OTM': '',
        'CTE complementar': '',
        'Senha de entrega': '1234',
        'Motivo do carro pendente': i % 4 === 3 ? 'Avaria mecânica' : '',
      };
    });
    
    setRawHeaders(sampleHeaders);
    setRawData(sampleRows);
    
    // Process assuming perfect mapping for sample
    const autoMapping: ColumnMapping[] = REQUIRED_COLUMNS.map(req => ({
      target: req.key,
      label: req.label,
      source: req.label
    }));
    setTransportData(processData(sampleRows, autoMapping));
    setStep(AppStep.DASHBOARD);
  };

  // If not logged in, show Login Screen
  if (!isAuthenticated) {
    return <Login onLogin={handleLogin} />;
  }

  // If logged in, show Main App
  return (
    <div className="min-h-screen bg-gray-50 font-sans animate-fade-in">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
        <div className="max-w-[95%] mx-auto py-3 px-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
             {/* Logo expects 'logo.png' in the root directory */}
             <img 
               src="logo.png" 
               alt="FN Transportes" 
               className="h-16 w-auto object-contain"
               onError={(e) => {
                 // Fallback if image not found
                 e.currentTarget.style.display = 'none';
                 e.currentTarget.nextElementSibling?.classList.remove('hidden');
               }}
             />
             
             {/* Fallback Text Logo (hidden if image loads) */}
             <div className="hidden flex items-center gap-3">
                <div className="w-10 h-10 bg-black rounded-lg flex items-center justify-center text-white font-bold text-xl border border-brand-600">
                  <span className="text-brand-600">F</span>N
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-800 tracking-tight leading-none">
                    FN Transportes
                  </h1>
                  <span className="text-xs text-gray-500 font-medium">Gestão Logística Integrada</span>
                </div>
             </div>

             <div className="hidden md:block border-l border-gray-200 pl-4 h-10 flex flex-col justify-center">
                <h2 className="text-sm font-semibold text-gray-600 uppercase tracking-wider">
                  Painel de Controle
                </h2>
                <span className="text-xs text-gray-400">Gestão Logística Integrada</span>
             </div>
          </div>

          {/* User Controls */}
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-500 hidden sm:inline-block">
              Logado como <strong>Admin</strong>
            </span>
            <button 
              onClick={handleLogout}
              className="text-gray-500 hover:text-red-600 p-2 rounded-full hover:bg-gray-100 transition-colors cursor-pointer"
              title="Sair do Sistema"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
            </button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {error && (
          <div className="max-w-xl mx-auto mb-6 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            {error}
          </div>
        )}

        {/* Note: FileUpload component is effectively skipped in the main flow now, but kept in code structure if needed for mapping fallback. 
            We use handleFileSelect via the Dashboard's add button. 
        */}

        {step === AppStep.MAPPING && (
          <Mapping 
            fileHeaders={rawHeaders} 
            onConfirm={handleMappingConfirm}
            onCancel={() => setStep(AppStep.DASHBOARD)} // Changed cancel to go to dashboard
          />
        )}

        {step === AppStep.DASHBOARD && (
          <Dashboard 
            data={transportData} 
            onReset={handleReset}
            onUpdateRow={handleUpdateRow}
            onAddFile={handleFileSelect} // Use handleFileSelect for first load or handleAppendFile if we want to support both
            onLoadSample={loadSampleData}
          />
        )}
      </main>
    </div>
  );
};

export default App;