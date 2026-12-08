// In-browser model inference. Model assets are downloaded, not manuscript text.
// This optional engine requires the npm/Vite build; do not use third-party CDN scripts.
let extractorPromise;
let cachedSignature="", cachedVectors=[];
async function getExtractor(){
 if(!extractorPromise)extractorPromise=import("@huggingface/transformers").then(({pipeline})=>pipeline("feature-extraction","Xenova/multilingual-e5-small",{dtype:"q8",device:"wasm"})).catch(e=>{extractorPromise=undefined;throw e;});
 return extractorPromise;
}
export async function semanticSimilarities(title,roster,progress=()=>{}){
 const extract=await getExtractor();
 const profiles=roster.map(r=>r.expertise.trim());
 const signature=JSON.stringify(profiles);
 if(signature!==cachedSignature){
  const next=[];
  for(let i=0;i<profiles.length;i+=8){
   const batch=profiles.slice(i,i+8).map(x=>"passage: "+x);
   const tensor=await extract(batch,{pooling:"mean",normalize:true});
   next.push(...tensor.tolist());progress(Math.min(i+8,profiles.length),profiles.length);
  }
  cachedVectors=next;cachedSignature=signature;
 }
 const query=(await extract(["query: "+title],{pooling:"mean",normalize:true})).tolist()[0];
 return cachedVectors.map((v,i)=>profiles[i]?Math.max(0,Math.min(1,v.reduce((s,x,j)=>s+x*query[j],0))):0);
}
export function clearSemanticCache(){cachedSignature="";cachedVectors=[];}
