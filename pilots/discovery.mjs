// Review a curated candidate set without touching playback, user accounts or the live ranker.
const choices=['Keep','Skip','Never show','Explore together'];
export function discovery(storage){
 const key='discovery-pilot-v1';
 const decisions=new Map(JSON.parse(storage.getItem(key)||'[]'));
 const skipped=new Set();
 return {
  choose(id,choice){
   if(!id||!choices.includes(choice))throw Error('Choose a listed action');
   if(choice==='Skip'){skipped.add(id);return}
   skipped.delete(id);
   decisions.set(id,choice);
   storage.setItem(key,JSON.stringify([...decisions]));
  },
  review(items){
   const seen=new Set(),ready=[],held=[];
   for(const item of items){
    const {id,source,rights}=item;
    if(!id||seen.has(id))continue;
    const choice=decisions.get(id);
    if(choice==='Never show'||skipped.has(id))continue;
    if(!URL.canParse(source)||new URL(source).protocol!=='https:'||
       !['original','licensed','link only'].includes(rights)||item.verified!==true){
     held.push({...item,why:'Review source and rights before showing'});continue;
    }
    seen.add(id);
    ready.push({...item,why:choice||'New suggestion for review',linkOnly:rights==='link only'});
   }
   return {ready,held};
  }
 };
}
