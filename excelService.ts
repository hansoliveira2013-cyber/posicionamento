import * as XLSX from 'xlsx';
import { TransportRow, Status, RawRow, ColumnMapping, REQUIRED_COLUMNS } from '../types';

/**
 * Calculates the status of a row based on business rules.
 */
export const calculateStatus = (
  motivoPendente: string,
  dataChegada: string,
  horarioChegada: string,
  dataDescarga: string,
  agenda: string
): Status => {
  const cleanMotivo = motivoPendente ? String(motivoPendente).trim() : '';
  const hasDescarga = dataDescarga && String(dataDescarga).trim() !== '';

  // Regra Prioritária (Solicitada pelo usuário):
  // Se estiver escrito "AGUARDANDO" na aba data da descarga, o status é Aguardando no cliente.
  if (dataDescarga && String(dataDescarga).trim().toUpperCase().includes('AGUARDANDO')) {
    return Status.AGUARDANDO;
  }

  // Regra 1: Pendente → quando o campo Motivo do carro pendente estiver preenchido.
  if (cleanMotivo !== '') {
    // NOVA REGRA (Solicitada): 
    // Se o motivo for "Devolução de produto" E tiver Data da Descarga preenchida,
    // Ignoramos o status PENDENTE aqui para permitir que ele caia na regra de ENTREGUE abaixo.
    // Se não tiver data de descarga, retorna PENDENTE normalmente.
    if (cleanMotivo === 'Devolução de produto' && hasDescarga) {
       // Deixa passar para a próxima verificação (vai virar ENTREGUE)
    } else {
       return Status.PENDENTE;
    }
  }

  // Regra 4: Entregue → quando Data da descarga estiver preenchida (e não for "AGUARDANDO").
  if (hasDescarga) {
    return Status.ENTREGUE;
  }

  // Regra 2: Aguardando no cliente → quando (Horário de chegada OU Data de Chegada) preenchido e Data da descarga vazia.
  // Ajuste: Considera que o veículo chegou se houver Data de Chegada OU Horário de Chegada.
  const hasChegada = (dataChegada && String(dataChegada).trim() !== '') || 
                     (horarioChegada && String(horarioChegada).trim() !== '');

  if (hasChegada && !hasDescarga) {
    return Status.AGUARDANDO;
  }

  // Regra 3: Em rota → quando Agenda preenchida e nenhuma informação de chegada.
  if (agenda && String(agenda).trim() !== '' && !hasChegada) {
    return Status.EM_ROTA;
  }

  return Status.INDEFINIDO;
};

/**
 * Format helper for currency
 */
export const formatCurrency = (value: number | string): string => {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(num)) return 'R$ 0,00';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(num);
};

/**
 * Format helper for Excel Time (fractions of a day)
 * Excel stores 12:00 PM as 0.5, 6:00 AM as 0.25, etc.
 */
export const formatTime = (value: any): string => {
  if (value === undefined || value === null || value === '') return '';

  if (typeof value === 'number') {
    // Excel fractional day logic
    const decimalTime = value % 1; 
    const totalSeconds = Math.round(decimalTime * 86400);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  return String(value).trim();
};

/**
 * Helper to parse various date string formats into a Date object
 */
export const parsePtBrDate = (dateString: string): Date | null => {
  if (!dateString) return null;
  const str = String(dateString).trim();
  
  // Try DD/MM/YYYY
  const ptBrMatch = str.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
  if (ptBrMatch) {
    return new Date(parseInt(ptBrMatch[3]), parseInt(ptBrMatch[2]) - 1, parseInt(ptBrMatch[1]));
  }
  
  // Try YYYY-MM-DD (ISO)
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return new Date(parseInt(isoMatch[1]), parseInt(isoMatch[2]) - 1, parseInt(isoMatch[3]));
  }

  return null;
};

/**
 * Calculates duration between arrival (date + time) and now (or specific end time)
 */
export const calculateDuration = (dateStr: string, timeStr: string, endDateStr?: string): string => {
  if (!dateStr) return '-';

  const arrivalDate = parsePtBrDate(dateStr);
  if (!arrivalDate) return '-';

  if (timeStr) {
    const timeParts = timeStr.split(':');
    if (timeParts.length >= 2) {
      arrivalDate.setHours(parseInt(timeParts[0]), parseInt(timeParts[1]));
    }
  } else {
    arrivalDate.setHours(0, 0, 0);
  }

  let end = new Date();
  
  if (endDateStr) {
    const dischargeDate = parsePtBrDate(endDateStr);
    if (dischargeDate) {
      end = dischargeDate; 
    }
  }

  const diffMs = end.getTime() - arrivalDate.getTime();
  if (diffMs < 0) return '-';

  const totalMinutes = Math.floor(diffMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;

  return `${hours.toString().padStart(2, '0')}h${minutes.toString().padStart(2, '0')}`;
};

/**
 * Calculates difference in days between two dates.
 */
export const calculateDaysDifference = (startDateStr: string, endDateStr: string): number | 'invalid' | 'pending' => {
  if (!startDateStr || !endDateStr) return 'pending';
  
  // If endDateStr is "AGUARDANDO" or text, return pending
  if (endDateStr.toUpperCase().includes('AGUARDANDO')) return 'pending';

  const start = parsePtBrDate(startDateStr);
  const end = parsePtBrDate(endDateStr);
  
  if (!start || !end) return 'pending';
  
  start.setHours(12, 0, 0, 0);
  end.setHours(12, 0, 0, 0);
  
  const diffTime = end.getTime() - start.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24)); 
  
  if (diffDays < 0) return 'invalid';
  
  return diffDays;
};

/**
 * Format helper for dates
 */
export const formatDate = (value: any): string => {
  if (!value) return '';
  
  let date: Date | null = null;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'number') {
    date = new Date(Math.round((value - 25569) * 86400 * 1000));
  } else if (typeof value === 'string') {
    if (value.toUpperCase().includes('AGUARDANDO')) return value;
    const ptBrMatch = value.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (ptBrMatch) {
      date = new Date(`${ptBrMatch[3]}-${ptBrMatch[2]}-${ptBrMatch[1]}`);
    } else {
      const parsed = Date.parse(value);
      if (!isNaN(parsed)) date = new Date(parsed);
    }
  }

  if (date && !isNaN(date.getTime())) {
    return new Intl.DateTimeFormat('pt-BR').format(date);
  }
  
  return String(value);
};

/**
 * Reads an Excel file and returns headers and raw data.
 */
export const readExcelFile = (file: File): Promise<{ headers: string[], data: RawRow[] }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        const json = XLSX.utils.sheet_to_json<RawRow>(worksheet, { header: 1 });
        if (!json || json.length === 0) throw new Error("Planilha vazia");
        
        const headers = json[0] as string[];
        const rows = XLSX.utils.sheet_to_json<RawRow>(worksheet);

        resolve({ headers, data: rows });
      } catch (err) {
        console.error("Erro ao ler Excel:", err);
        reject(err);
      }
    };
    reader.onerror = (err) => {
      console.error("Erro no FileReader:", err);
      reject(err);
    };
    reader.readAsArrayBuffer(file);
  });
};

/**
 * Maps raw data to the application structure using the provided mapping.
 */
export const processData = (rawData: RawRow[], mapping: ColumnMapping[]): TransportRow[] => {
  const batchId = Date.now().toString(36) + Math.random().toString(36).substr(2, 5);
  
  return rawData.map((row, index) => {
    const newRow: any = { 
      id: `row-${batchId}-${index}`, 
      originalData: row,
      observacaoDevolucao: '', 
      notaDevolucao: '',
      anexos: [] 
    };
    
    mapping.forEach(map => {
      const val = row[map.source];
      if (map.target === 'valorDescarga' || map.target === 'previsaoValorDescarga') {
        newRow[map.target] = typeof val === 'number' ? val : parseFloat(String(val).replace('R$', '').replace('.', '').replace(',', '.')) || 0;
      } else if (map.target === 'horarioChegada') {
        newRow[map.target] = formatTime(val);
      } else if (['dataExpedicao', 'agenda', 'dataChegada', 'dataDescarga'].includes(map.target)) {
        newRow[map.target] = formatDate(val);
      } else {
        newRow[map.target] = val !== undefined ? String(val) : '';
      }
    });

    newRow.status = calculateStatus(
      newRow.motivoPendente,
      newRow.dataChegada,
      newRow.horarioChegada,
      newRow.dataDescarga,
      newRow.agenda
    );

    return newRow as TransportRow;
  });
};

/**
 * Exports data to Excel
 */
export const exportExcel = (data: TransportRow[], filename: string) => {
  const exportData = data.map(row => {
    const exportRow: any = {};
    
    REQUIRED_COLUMNS.forEach(col => {
      exportRow[col.label] = row[col.key];
    });

    exportRow['Observação da devolução'] = row.observacaoDevolucao || '';
    exportRow['Nota da devolução'] = row.notaDevolucao || '';
    // Export attachment names as a comma-separated string
    exportRow['Arquivos Anexados'] = row.anexos ? row.anexos.map(a => a.name).join(', ') : '';
    exportRow['Status (Calculado)'] = row.status;

    return exportRow;
  });

  const ws = XLSX.utils.json_to_sheet(exportData);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Dados Filtrados");
  XLSX.writeFile(wb, `${filename}.xlsx`);
};