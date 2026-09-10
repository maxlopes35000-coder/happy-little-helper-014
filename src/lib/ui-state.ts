export type DataState="loading"|"empty"|"success"|"error";
export const dataLabel=(state:DataState)=>({loading:"Loading",empty:"No data yet",success:"Ready",error:"Needs attention"}[state]);