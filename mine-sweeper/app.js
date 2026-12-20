import {digest,save} from '/record-store.js';
const $=id=>document.getElementById(id);
let photo,url,version=0;
function clear(){
 version++;
 if(url)URL.revokeObjectURL(url);
 url=photo=null;
 $('result').hidden=true;
 $('photo').value=$('notes').value=$('status').textContent='';
 $('preview').removeAttribute('src');$('download').removeAttribute('href');
 $('answer').textContent='No analysis requested.';
 $('analyze').disabled=false;
}
$('clear').onclick=clear;
$('photo').onchange=async()=>{
 const file=$('photo').files[0];
 if(!file)return;
 clear();
 const token=version;
 try{
  if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10485760)throw Error();
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,2400/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));
  canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext('2d');
  context.fillStyle='white';context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  const clean=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.91));
  const hash=await digest(clean);
  if(version!==token)return;
  photo=clean;url=URL.createObjectURL(photo);
  $('preview').src=$('download').href=url;
  $('hash').textContent='SHA-256 '+hash;
  $('result').hidden=false;
 }catch{if(version===token)$('status').textContent='Could not read the photo. Try a supported image under 10 MB.'}
};
$('save').onclick=async()=>{
 const token=version;
 try{
  const added=await save(photo,Date.now(),$('notes').value);
  if(version===token)$('status').textContent=added?'Saved on this device.':'Photo already saved. Existing notes kept.';
 }catch{if(version===token)$('status').textContent='Unable to save. Check browser storage.'}
};
$('analyze').onclick=async()=>{
 const token=version;
 $('analyze').disabled=true;
 $('answer').textContent='Reading the photo…';
 try{
  const text=await window.PhiVisualRender.inspect(photo);
  if(version===token)$('answer').textContent=text||'No description returned.';
 }catch{
  if(version===token)$('answer').textContent='Reader unavailable. Your photo and notes remain here.';
 }finally{if(version===token)$('analyze').disabled=false}
};
