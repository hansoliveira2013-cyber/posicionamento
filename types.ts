
export enum Status {
  PENDENTE = 'Pendente',
  AGUARDANDO = 'Aguardando no cliente',
  EM_ROTA = 'Em rota',
  ENTREGUE = 'Entregue',
  INDEFINIDO = 'Indefinido'
}

export const PENDING_REASONS = [
  "Devolução de carga",
  "Sinistro",
  "Nota fiscal divergente",
  "Devolução de produto"
] as const;

export interface RawRow {
  [key: string]: any;
}

export interface Attachment {
  name: string;
  url: string; // Base64 or Blob URL for preview
  type: string;
}

export interface TransportRow {
  id: string; // Unique ID for React keys
  cte: string;
  motorista: string;
  destino: string;
  cliente: string;
  pm: string;
  notaFiscal: string;
  placa: string;
  dataExpedicao: string;
  agenda: string;
  horarioChegada: string;
  dataChegada: string;
  dataDescarga: string;
  valorDescarga: number;
  previsaoValorDescarga: number; // New field
  complementarOTM: string;
  cteComplementar: string;
  senhaEntrega: string;
  motivoPendente: string;
  // New fields for specific pending reasons
  observacaoDevolucao?: string;
  notaDevolucao?: string;
  anexos?: Attachment[]; // Photos and files
  // Calculated fields
  status: Status;
  originalData: RawRow; // Keep original data for export if needed
}

export interface ColumnMapping {
  target: keyof Omit<TransportRow, 'id' | 'status' | 'originalData' | 'observacaoDevolucao' | 'notaDevolucao' | 'anexos'>;
  label: string;
  source: string; // Header from Excel
}

export const REQUIRED_COLUMNS: { 
  key: keyof Omit<TransportRow, 'id' | 'status' | 'originalData' | 'observacaoDevolucao' | 'notaDevolucao' | 'anexos'>; 
  label: string;
  aliases: string[]; // List of accepted synonyms
}[] = [
  { 
    key: 'cte', 
    label: 'CTRC', 
    aliases: ['cte', 'conhecimento', 'num cte', 'n do cte', 'documento', 'número do cte'] 
  },
  { 
    key: 'motorista', 
    label: 'Motorista', 
    aliases: ['nome do motorista', 'motorista', 'condutor', 'nome motorista', 'mot'] 
  },
  { 
    key: 'destino', 
    label: 'Destino', 
    aliases: ['cidade destino', 'local entrega', 'cidade', 'mun destino'] 
  },
  { 
    key: 'cliente', 
    label: 'Cliente', 
    aliases: ['cliente', 'destinatario', 'recebedor', 'nome cliente', 'cliente para entrega'] 
  },
  { 
    key: 'pm', 
    label: 'Pedido', 
    aliases: ['pm', 'protocolo', 'protocolo de montagem', 'prot montagem', 'montagem', 'pedido'] 
  },
  { 
    key: 'notaFiscal', 
    label: 'Nota fiscal', 
    aliases: ['nf', 'nfe', 'nota', 'num nota', 'numero nf'] 
  },
  { 
    key: 'placa', 
    label: 'Placa', 
    aliases: ['placa veiculo', 'placa do veiculo', 'cavalo', 'carreta'] 
  },
  { 
    key: 'dataExpedicao', 
    label: 'Saída', 
    aliases: ['expedicao', 'data exp', 'dt expedicao', 'saida', 'data saida', 'data da expedição'] 
  },
  { 
    key: 'agenda', 
    label: 'Agenda', 
    aliases: ['data agenda', 'agendamento', 'previsao entrega'] 
  },
  { 
    key: 'horarioChegada', 
    label: 'Horário de chegada', 
    aliases: ['hr chegada', 'hora chegada', 'chegada', 'h. chegada'] 
  },
  { 
    key: 'dataChegada', 
    label: 'Chegada', 
    aliases: ['dt chegada', 'dia chegada', 'data de chegada', 'data chegada'] 
  },
  { 
    key: 'dataDescarga', 
    label: 'Data da descarga', 
    aliases: ['descarga', 'dt descarga', 'data entrega', 'dt entrega', 'realizado'] 
  },
  { 
    key: 'valorDescarga', 
    label: 'Valor da descarga', 
    aliases: ['valor', 'vlr descarga', 'custo descarga', 'r$ descarga'] 
  },
  { 
    key: 'previsaoValorDescarga', 
    label: 'Previsão Valor Descarga', 
    aliases: ['prev valor', 'previsao valor', 'valor previsto', 'custo previsto'] 
  },
  { 
    key: 'complementarOTM', 
    label: 'Número de complementar no OTM', 
    aliases: ['complementar otm', 'comp otm', 'otm complementar'] 
  },
  { 
    key: 'cteComplementar', 
    label: 'CTE complementar', 
    aliases: ['comp cte', 'cte comp', 'complemento cte'] 
  },
  { 
    key: 'senhaEntrega', 
    label: 'Senha de entrega', 
    aliases: ['senha', 'codigo entrega', 'token'] 
  },
  { 
    key: 'motivoPendente', 
    label: 'Motivo do carro pendente', 
    aliases: ['motivo pendente', 'pendencia', 'obs pendencia', 'justificativa', 'status manual'] 
  },
];
