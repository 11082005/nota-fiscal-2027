import type { Empresa, NotaRecebida, Tomador } from "./types";

export const EMPRESA_EXEMPLO: Empresa = {
  cnpj: "11.222.333/0001-81",
  razaoSocial: "Condomínio Residencial Exemplo",
  nomeFantasia: "Residencial Exemplo",
  inscricaoMunicipal: "1234567",
  codigoMunicipioIBGE: "3550308",
  municipio: "São Paulo",
  uf: "SP",
  email: "sindico@exemplo.com.br",
  regime: "condominio",
  optanteRegimeRegularIbsCbs: true,
  aliquotaIssPadrao: 5,
  serieDps: "1",
  proximoNumeroDps: 1,
};

export const TOMADORES_EXEMPLO: Tomador[] = [
  { id: "exemplo-tomador-1", documento: "12.345.678/0001-95", nome: "Lanchonete Térreo Ltda", email: "contato@lanchonete.exemplo", municipio: "São Paulo", uf: "SP" },
  { id: "exemplo-tomador-2", documento: "529.982.247-25", nome: "Maria da Silva (apto 42)", email: "maria@exemplo.com.br", municipio: "São Paulo", uf: "SP" },
];

export const RECEBIDAS_EXEMPLO: NotaRecebida[] = [
  {
    id: "exemplo-recebida-1",
    numero: "1587",
    prestadorDocumento: "98.765.432/0001-98",
    prestadorNome: "Limpeza Brilho Serviços Ltda",
    dataEmissao: "2027-01-05",
    descricao: "Limpeza e conservação das áreas comuns (janeiro)",
    valor: 8000,
    issRetido: 400,
    irRetido: 80,
    pisCofinsCsllRetido: 80,
    inssRetido: 880,
    cbs: 668.8,
    ibs: 7.6,
    aproveitaCredito: true,
  },
];

/** Serviço sugerido no formulário de emissão quando o exemplo é criado. */
export const SERVICO_EXEMPLO = {
  codigoTributacaoNacional: "170101",
  descricao: "Locação de espaço do salão de festas para evento corporativo em 15/01/2027",
  valor: 1500,
  competencia: "2027-01-15",
};
