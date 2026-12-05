export function removeHandoffStep(list:string[],steps:Record<string,boolean>,index:number){
 const next=list.filter((_,i)=>i!==index),completed:Record<string,boolean>={}
 list.forEach((_,i)=>{if(i!==index)completed[`s${i>index?i-1:i}`]=!!steps[`s${i}`]})
 return {step_list:next,steps:completed,progress:next.length?Math.round(Object.values(completed).filter(Boolean).length/next.length*100):0}
}