import { FocusNfeProvider } from "./focusnfe";
import { MockProvider } from "./mock";
import { NacionalProvider } from "./nacional";
import type { Ambiente, FiscalProvider } from "./types";

export function getFiscalProvider(): FiscalProvider {
  const ambiente: Ambiente = process.env.FISCAL_AMBIENTE === "producao" ? "producao" : "homologacao";
  switch (process.env.FISCAL_PROVIDER) {
    case "nacional":
      return new NacionalProvider(ambiente);
    case "focusnfe":
      return new FocusNfeProvider(ambiente, process.env.FOCUSNFE_TOKEN);
    default:
      return new MockProvider("homologacao");
  }
}
export type { FiscalProvider } from "./types";
