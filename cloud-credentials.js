// Browser-only credentials. These keys are intentionally outside project snapshots.
const ghKey='he-cloud-github-session-v1',driveKey='he-cloud-drive-session-v1';
function get(kind,key){try{return globalThis[kind].getItem(key)}catch{return null}}
function put(kind,key,value){try{globalThis[kind].setItem(key,value);return true}catch{return false}}
function remove(kind,key){try{globalThis[kind].removeItem(key)}catch{}}
export function githubToken(){return get('sessionStorage',ghKey)||get('localStorage',ghKey)||''}
export function forgetGithub(){remove('sessionStorage',ghKey);remove('localStorage',ghKey)}
export function rememberGithub(token,persist=false){
 forgetGithub();
 const session=put('sessionStorage',ghKey,token);
 return persist?(put('localStorage',ghKey,token)?'device':session?'session':'memory'):session?'session':'memory';
}
export function restoreDrive(client_id,now=Date.now()){
 try{
  const a=JSON.parse(get('sessionStorage',driveKey)||'null');
  if(!a||typeof a.token!=='string'||!a.token||!Number.isFinite(a.expires)||a.expires<=now){forgetDrive();return null}
  return a.client_id===client_id?a:null;
 }catch{forgetDrive();return null}
}
export function rememberDrive(auth){return put('sessionStorage',driveKey,JSON.stringify(auth))}
export function forgetDrive(){remove('sessionStorage',driveKey)}
