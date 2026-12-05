declare module 'parse-gedcom' {
  export type GedNode = { type:string; value?:string; data?:{xref_id?:string;pointer?:string}; children:GedNode[] }
  export function parse(text:string):GedNode
}