import { parse, type GedNode } from 'parse-gedcom'
export type OfficePerson={id:string;name:string;gender:string;born:string;died:string;notes:string;photo:string;parents:string[];spouses:string[]}
export function importTree(text:string):OfficePerson[]{
 const root=parse(text),value=(node:GedNode,type:string)=>node.children.find(c=>c.type===type)?.value||'',date=(node:GedNode,type:string)=>node.children.find(c=>c.type===type)?.children.find(c=>c.type==='DATE')?.value||''
 const people=root.children.filter(n=>n.type==='INDI').map(n=>({id:n.data?.xref_id||crypto.randomUUID(),name:value(n,'NAME').replace(/\//g,'').trim(),gender:value(n,'SEX'),born:date(n,'BIRT'),died:date(n,'DEAT'),notes:value(n,'NOTE'),photo:'',parents:[] as string[],spouses:[] as string[]}))
 for(const family of root.children.filter(n=>n.type==='FAM')){const parents=family.children.filter(n=>n.type==='HUSB'||n.type==='WIFE').map(n=>n.data?.pointer||'').filter(id=>people.some(p=>p.id===id));for(const id of parents){const p=people.find(p=>p.id===id);if(p)p.spouses=parents.filter(x=>x!==id)}for(const c of family.children.filter(n=>n.type==='CHIL')){const p=people.find(p=>p.id===c.data?.pointer);if(p)p.parents=parents}}
 return people
}
export function exportTree(people:OfficePerson[]){
 const ids=Object.fromEntries(people.map((p,i)=>[p.id,`@I${i+1}@`])),clean=(s:string)=>s.replace(/[\r\n]/g,' '),families=new Map<string,{parents:string[];children:string[]}>()
 for(const p of people){if(p.parents.length){const parents=p.parents.filter(id=>ids[id]).slice(0,2),key=[...parents].sort().join('|');if(!families.has(key))families.set(key,{parents,children:[]});families.get(key)?.children.push(p.id)}for(const spouse of p.spouses.filter(id=>ids[id])){const parents=[p.id,spouse].sort(),key=parents.join('|');if(!families.has(key))families.set(key,{parents,children:[]})}}
 const familyRows=[...families.values()]
 return ['0 HEAD','1 SOUR TruHeirs','1 GEDC','2 VERS 5.5.1','2 FORM LINEAGE-LINKED','1 CHAR UTF-8',...people.flatMap(p=>[`0 ${ids[p.id]} INDI`,`1 NAME ${clean(p.name)}`,`1 SEX ${clean(p.gender||'U')}`,...(p.born?['1 BIRT',`2 DATE ${clean(p.born)}`]:[]),...(p.died?['1 DEAT',`2 DATE ${clean(p.died)}`]:[]),...(p.notes?[`1 NOTE ${clean(p.notes)}`]:[]),...familyRows.flatMap((f,i)=>f.parents.includes(p.id)?[`1 FAMS @F${i+1}@`]:f.children.includes(p.id)?[`1 FAMC @F${i+1}@`]:[])]),...familyRows.flatMap((f,i)=>[`0 @F${i+1}@ FAM`,...f.parents.map((id,j)=>`1 ${j?'WIFE':'HUSB'} ${ids[id]}`),...f.children.map(id=>`1 CHIL ${ids[id]}`)]),'0 TRLR'].join('\n')
}