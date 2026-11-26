export type RegimeTributario =
  | "simples_nacional"
  | "mei"
  | "lucro_presumido"
  | "lucro_real"
  | "condominio";

export interface Empresa {
  cnpj: string;
  razaoSocial: string;
  nomeFantasia?: string;
  inscricaoMunicipal?: string;
  codigoMunicipioIBGE: string; // 7 dígitos
  municipio: string;
  uf: string;
  email?: string;
  regime: RegimeTributario;
  /** LC 214/2025: condomínios e optantes do Simples podem optar pelo regime regular de IBS/CBS */
  optanteRegimeRegularIbsCbs: boolean;
  aliquotaIssPadrao: number; // %
  serieDps: string;
  proximoNumeroDps: number;
}

export interface Tomador {
  id: string;
  documento: string; // CPF ou CNPJ
  nome: string;
  email?: string;
  codigoMunicipioIBGE?: string;
  municipio?: string;
  uf?: string;
}

export interface Retencoes {
  issRetido: boolean;
  ir: number; // %
  pis: number;
  cofins: number;
  csll: number;
  inss: number;
}

export interface AliquotasIbsCbs {
  cbs: number; // %
  ibsUf: number; // %
  ibsMun: number; // %
}

export interface ItemServico {
  codigoTributacaoNacional: string; // cTribNac (6 dígitos, LC 116)
  codigoNbs?: string; // Nomenclatura Brasileira de Serviços
  descricao: string;
  valor: number;
  desconto: number;
}

export interface DadosEmissao {
  tomador: Tomador;
  servico: ItemServico;
  competencia: string; // YYYY-MM-DD
  aliquotaIss: number;
  retencoes: Retencoes;
  aliquotasIbsCbs: AliquotasIbsCbs;
  /** Classificação tributária IBS/CBS (cClassTrib) */
  cClassTrib: string;
}

export interface CalculoTributos {
  valorServico: number;
  desconto: number;
  baseCalculo: number;
  iss: number;
  issRetido: boolean;
  retencoesFederais: { ir: number; pis: number; cofins: number; csll: number; inss: number; total: number };
  ibsCbs: {
    base: number;
    cbs: number;
    ibsUf: number;
    ibsMun: number;
    ibsTotal: number;
    total: number;
    /** No Simples Nacional sem opção pelo regime regular, IBS/CBS é recolhido no DAS (informativo) */
    informativo: boolean;
  };
  valorLiquido: number;
}

export type StatusNota = "autorizada" | "cancelada" | "rejeitada" | "processando";

export interface NotaEmitida {
  id: string;
  numeroDps: number;
  serie: string;
  numeroNfse?: string;
  chaveAcesso?: string;
  status: StatusNota;
  ambiente: "homologacao" | "producao";
  provedor: string;
  emitidaEm: string;
  dados: DadosEmissao;
  emitente: Empresa;
  calculo: CalculoTributos;
  xmlDps: string;
  mensagem?: string;
}

export interface NotaRecebida {
  id: string;
  chaveAcesso?: string;
  numero: string;
  prestadorDocumento: string;
  prestadorNome: string;
  dataEmissao: string;
  descricao: string;
  valor: number;
  issRetido: number;
  irRetido: number;
  pisCofinsCsllRetido: number;
  inssRetido: number;
  cbs: number;
  ibs: number;
  /** crédito de IBS/CBS aproveitável (regime regular) */
  aproveitaCredito: boolean;
}
