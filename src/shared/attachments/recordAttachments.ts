import { supabase, supabaseStorageConfig } from '../../lib/supabase/client';

export type RecordAttachment={id:string;owner_user_id:string;record_type:'work_entry'|'expense_transaction'|'worker_diary';record_id:string;storage_path:string;mime_type:string;byte_size:number;created_at:string;signedUrl:string};
type RecordType=RecordAttachment['record_type'];
type UploadProgress={fileIndex:number;fileCount:number;loaded:number;total:number;percent:number;status:'compressing'|'uploading'|'complete'};
type ProgressCallback=(progress:UploadProgress)=>void;
const BUCKET='record-attachments';
const MAX_BYTES=12*1024*1024;

async function compressImage(file:File):Promise<File>{
  if(!file.type.startsWith('image/'))throw new Error('Select image files only.');
  if(file.size>MAX_BYTES)throw new Error('Each photo must be 12 MB or smaller.');
  let bitmap:ImageBitmap;
  try{bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});}
  catch{throw new Error(file.type==='image/heic'||file.type==='image/heif'?'This browser cannot decode HEIC/HEIF for compression. Convert it to JPEG first.':'This image could not be decoded for compression.');}
  try{
    const scale=Math.min(1,2560/Math.max(bitmap.width,bitmap.height));
    const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
    const context=canvas.getContext('2d');if(!context)throw new Error('Image compression is unavailable in this browser.');
    context.drawImage(bitmap,0,0,canvas.width,canvas.height);
    const outputType=file.type==='image/png'?'image/webp':'image/jpeg';
    const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Image compression failed.')),outputType,0.82));
    if(blob.size>=file.size&&scale===1)return file;
    const base=file.name.replace(/\.[^.]+$/,'')||'photo';
    const extension=blob.type==='image/webp'?'webp':'jpg';
    return new File([blob],base+'.'+extension,{type:blob.type,lastModified:file.lastModified});
  }finally{bitmap.close();}
}

function uploadWithProgress(path:string,file:File,token:string,onProgress:(loaded:number,total:number)=>void):Promise<void>{
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();
  const url= supabaseStorageConfig.url.replace(/\/$/,'')+'/storage/v1/object/'+BUCKET+'/'+path.split('/').map(encodeURIComponent).join('/');
  xhr.open('POST',url);xhr.setRequestHeader('apikey',supabaseStorageConfig.publishableKey);xhr.setRequestHeader('Authorization','Bearer '+token);xhr.setRequestHeader('Content-Type',file.type);xhr.setRequestHeader('x-upsert','false');
  xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress(e.loaded,e.total);};
  xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300)resolve();else reject(new Error(xhr.responseText||'Photo upload failed (HTTP '+xhr.status+').'));};
  xhr.onerror=()=>reject(new Error('Network error while uploading photo.'));
  xhr.onabort=()=>reject(new Error('Photo upload was cancelled.'));
  xhr.send(file);
 });
}
export async function listRecordAttachments(type:RecordType,recordId:string){const {data,error}=await supabase.from('record_attachments').select('id,owner_user_id,record_type,record_id,storage_path,mime_type,byte_size,created_at').eq('record_type',type).eq('record_id',recordId).order('created_at');if(error)throw error;const rows=(data??[]) as Omit<RecordAttachment,'signedUrl'>[];return Promise.all(rows.map(async row=>{const result=await supabase.storage.from(BUCKET).createSignedUrl(row.storage_path,3600);if(result.error)throw result.error;return {...row,signedUrl:result.data.signedUrl};}));}
export async function saveRecordAttachments(type:RecordType,recordId:string,files:File[],onProgress?:ProgressCallback){
 if(!files.length)return [];
 const {data:{session},error:userError}=await supabase.auth.getSession();if(userError)throw userError;if(!session?.user)throw new Error('Sign in to upload photos.');
 const uploaded:string[]=[];const inserted:string[]=[];
 try{
  for(let index=0;index<files.length;index++){
   onProgress?.({fileIndex:index+1,fileCount:files.length,loaded:0,total:files[index].size,percent:0,status:'compressing'});
   const file=await compressImage(files[index]);
   const extension=file.type==='image/jpeg'?'jpg':file.type==='image/png'?'png':file.type==='image/webp'?'webp':null;
   if(!extension)throw new Error('Only JPEG, PNG or WebP can be uploaded after compression.');
   const path=session.user.id+'/'+type+'/'+recordId+'/'+crypto.randomUUID()+'.'+extension;
   await uploadWithProgress(path,file,session.access_token,(loaded,total)=>onProgress?.({fileIndex:index+1,fileCount:files.length,loaded,total,percent:Math.round(loaded/Math.max(1,total)*100),status:'uploading'}));
   uploaded.push(path);
   const meta=await supabase.from('record_attachments').insert({owner_user_id:session.user.id,record_type:type,record_id:recordId,storage_path:path,mime_type:file.type,byte_size:file.size}).select('id').single();
   if(meta.error)throw meta.error;inserted.push(meta.data.id);
   onProgress?.({fileIndex:index+1,fileCount:files.length,loaded:file.size,total:file.size,percent:100,status:'complete'});
  }
  return await listRecordAttachments(type,recordId);
 }catch(error){
  if(inserted.length)await supabase.from('record_attachments').delete().in('id',inserted);
  if(uploaded.length)await supabase.storage.from(BUCKET).remove(uploaded);
  throw error;
 }
}
export async function removeRecordAttachment(attachment:RecordAttachment){const {error}=await supabase.from('record_attachments').delete().eq('id',attachment.id);if(error)throw error;const removed=await supabase.storage.from(BUCKET).remove([attachment.storage_path]);if(removed.error)throw removed.error;}
