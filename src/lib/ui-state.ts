import { ptBR } from "../i18n/pt-BR";

export type DataState="loading"|"empty"|"success"|"error";
export const dataLabel=(state:DataState)=>({loading:ptBR.data.loading,empty:ptBR.data.empty,success:ptBR.data.ready,error:ptBR.data.attention}[state]);
