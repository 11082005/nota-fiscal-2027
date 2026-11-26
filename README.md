# Nota Fiscal 2027

Sistema web para pequenas empresas e condomínios emitirem **NFS-e no padrão nacional** já com os campos da reforma tributária (**IBS/CBS**, LC 214/2025), e controlarem notas recebidas, retenções e créditos.

> ⚠️ MVP em **homologação simulada**: as notas não têm valor fiscal. A emissão real exige certificado digital A1 e a ligação com a API nacional ou com um intermediário.

## Funcionalidades
- Cadastro do prestador (MEI, Simples, Presumido, Real, Condomínio) com opção pelo regime regular de IBS/CBS
- Cadastro de tomadores com validação de CPF/CNPJ
- Emissão de NFS-e: cálculo de ISS, retenções federais (IRRF, CSLL, INSS; PIS/COFINS só até 2026), CBS e IBS (UF + município) com alíquotas por ano
- Geração do XML da DPS (leiaute nacional + grupo `IBSCBS`), DANFSe para impressão, download do XML, cancelamento
- Notas recebidas: retenções a recolher e créditos de IBS/CBS
- Painel com débito, crédito e IBS/CBS estimado a pagar; exportação CSV

## Arquitetura
```
src/lib/tax.ts            cálculo de tributos e validações
src/lib/xml.ts            geração do XML da DPS
src/lib/providers/        camada fiscal plugável (FiscalProvider)
  mock.ts                 homologação simulada (padrão)
  nacional.ts             API do Sistema Nacional NFS-e (requer certificado A1)
  focusnfe.ts             intermediário Focus NFe (requer token)
src/app/api/nfse          emissão e cancelamento (servidor)
src/lib/store.ts          persistência (localStorage no MVP → trocar por Supabase)
```
Selecione o provedor com `FISCAL_PROVIDER` (`mock`, `nacional`, `focusnfe`) e `FISCAL_AMBIENTE` (`homologacao`, `producao`). Veja `.env.example`.

## Rodando
```bash
npm install
npm run dev      # http://localhost:3000
npm test         # testes de cálculo, XML e provedor
```

## Próximos passos
1. Banco e login (Supabase) com multiempresa
2. Integração real: certificado A1 + API nacional, ou intermediário
3. NF-e (produtos) reaproveitando a camada de provedor
4. Importação automática de notas recebidas pelo ADN
5. Alíquotas oficiais de IBS/CBS quando fixadas
