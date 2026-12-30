const GitBackup=(()=>{
  const destinationKey=accountSettingKey('githubBackup');
  const tokenKey=accountSettingKey('githubToken');
  const pendingKey=accountSettingKey('githubBackupRevision');
  const syncedKey=accountSettingKey('githubBackupSyncedRevision');
  const backupDelay=1200,retryDelay=30_000;
  let timer,active,lastError='',onStatus=()=>{};
  const encodePath=value=>value.split('/').map(encodeURIComponent).join('/');
  const fixedDestination=OWNER_ACCOUNT==='admin'?Object.freeze({
    repository:'czmao/cuoti',branch:'cuoti-backup',path:'backups/admin.jsonl'
  }):null;

  function normalize({repository,branch,path}){
    repository=repository.trim();branch=branch.trim();path=path.trim();
    const repoName=repository.split('/')[1];
    if(!/^[\w-]+\/[\w.-]+$/.test(repository)||repoName==='.'||repoName==='..')throw new Error('仓库请填「所有者/仓库名」');
    if(!branch||branch.startsWith('-')||branch==='@'||branch.includes('..')||branch.includes('@{')||branch.endsWith('.')||
      /[\s~^:?*\[\\\x00-\x1f\x7f]/.test(branch)||branch.split('/').some(part=>!part||part.startsWith('.')||part.endsWith('.lock')))
      throw new Error('请填写有效的 GitHub 分支名');
    if(/[\\\x00-\x1f\x7f]/.test(path)||path.split('/').some(part=>!part||part==='.'||part==='..'))
      throw new Error('请填写仓库内的文件路径，例如 backups/admin.jsonl');
    return {repository,branch,path};
  }

  function destination(){
    if(fixedDestination)return fixedDestination;
    try{return normalize(JSON.parse(localStorage.getItem(destinationKey)))}catch{return null}
  }

  function target(){
    const saved=destination();
    if(!saved)throw new Error('请先保存 GitHub 备份位置');
    return {...saved,file:'/contents/'+encodePath(saved.path)};
  }

  const token=()=>localStorage.getItem(tokenKey)||'';
  const configured=()=>Boolean(destination()&&token());
  const revision=()=>localStorage.getItem(pendingKey);
  const hasPending=()=>revision()!==localStorage.getItem(syncedKey);

  async function request(target,path,{token,method='GET',body,accept='application/vnd.github+json'}={}){
    const headers={Accept:accept};
    if(token)headers.Authorization='Bearer '+token;
    if(body)headers['Content-Type']='application/json';
    return fetch('https://api.github.com/repos/'+encodePath(target.repository)+path,{
      method,headers,body:body&&JSON.stringify(body),cache:'no-store',redirect:'error',signal:AbortSignal.timeout?.(20_000)
    });
  }

  const retryable=message=>Object.assign(new Error(message),{retryable:true});
  function check(response){
    if(response.ok)return response;
    const {status}=response;
    if(status===401)throw new Error('GitHub 令牌无效或已过期，请更新令牌');
    if(status===403&&response.headers.get('x-ratelimit-remaining')==='0')throw retryable('GitHub 请求次数已达上限，请稍后再试');
    if(status===403||status===404)throw new Error('GitHub 拒绝访问，请检查令牌是否授权本仓库的 Contents 读写权限');
    if(status===409)throw retryable('GitHub 上的备份有冲突，请稍后再试');
    const message='GitHub 请求失败（'+status+'）';
    throw status===429||status>=500?retryable(message):new Error(message);
  }

  async function getFile(target,token){
    const response=await request(target,target.file+'?ref='+encodeURIComponent(target.branch),{token,accept:'application/vnd.github.object+json'});
    if(response.status===404)return null;
    const result=await check(response).json();
    if(result.type!=='file'||!result.sha)throw new Error('GitHub 备份路径上有其他内容');
    return result;
  }

  async function getBlob(target,entry,token){
    const response=check(await request(target,'/git/blobs/'+encodeURIComponent(entry.sha),{token,accept:'application/vnd.github.raw+json'}));
    return response.blob();
  }

  async function getPublicBackup(target){
    const url='https://raw.githubusercontent.com/'+encodePath(target.repository)+'/refs/heads/'+
      encodePath(target.branch)+'/'+encodePath(target.path);
    try{
      const response=await fetch(url,{cache:'no-store',redirect:'error'});
      return response.ok?response.blob():null;
    }catch{return null}
  }

  async function ensureBranch(target,token){
    const ref='/git/ref/heads/'+encodePath(target.branch);
    const existing=await request(target,ref,{token});
    if(existing.status!==404){check(existing);return}
    const repo=await check(await request(target,'',{token})).json();
    const base=await check(await request(target,'/git/ref/heads/'+encodePath(repo.default_branch),{token})).json();
    const created=await request(target,'/git/refs',{token,method:'POST',body:{ref:'refs/heads/'+target.branch,sha:base.object.sha}});
    if((created.status===409||created.status===422)&&(await request(target,ref,{token})).ok)return;
    check(created);
  }

  function base64(bytes){
    const parts=[];
    for(let i=0;i<bytes.length;i+=0x6000)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+0x6000))));
    return parts.join('');
  }

  async function upload(){
    const selected=target(),credential=token();
    if(!credential)throw new Error('请先保存 GitHub 令牌');
    let previous=await getFile(selected,credential);
    for(let attempt=0;attempt<3;attempt++){
      const existing=previous?await getBlob(selected,previous,credential):null;
      const content=base64(new Uint8Array(await (await DB.dump(existing)).arrayBuffer()));
      if(!previous)await ensureBranch(selected,credential);
      const result=await request(selected,selected.file,{token:credential,method:'PUT',body:{
        branch:selected.branch,message:'Update cuoti backup',content,sha:previous?.sha
      }});
      if(result.status!==409&&result.status!==422){check(result);return}
      const latest=await getFile(selected,credential);
      if(latest?.sha===previous?.sha)check(result);
      previous=latest;
    }
    throw retryable('其他设备正在更新备份，请稍后再试');
  }

  function runAuto(){
    if(!active&&configured()&&hasPending()&&navigator.onLine!==false)save().catch(()=>{});
  }

  function schedule(delay=backupDelay){
    clearTimeout(timer);
    if(!active&&configured()&&hasPending()&&navigator.onLine!==false)timer=setTimeout(runAuto,delay);
    onStatus();
  }

  function queue(){
    if(!configured())return;
    localStorage.setItem(pendingKey,uid());
    lastError='';
    schedule();
  }

  function save(){
    const pending=revision();
    if(active){
      return active.pending===pending?active.promise:active.promise.then(save);
    }
    clearTimeout(timer);
    const credential=token();
    lastError='';
    let retry=false;
    const promise=upload().then(()=>{
      if(pending)localStorage.setItem(syncedKey,pending);
    },error=>{
      const networkError=error.name==='TypeError'||error.name==='TimeoutError';
      retry=error.retryable||networkError;
      lastError=networkError?'暂时无法连接 GitHub':error.message;
      throw error;
    }).finally(()=>{
      active=null;
      if(!lastError||retry||credential!==token())schedule(retry?retryDelay:backupDelay);
      else onStatus();
    });
    active={pending,promise};
    onStatus();
    return promise;
  }

  function status(){
    if(!configured())return '保存 GitHub 令牌后会自动备份';
    if(active)return '正在备份到 GitHub…';
    if(!hasPending())return revision()?'改动已备份到 GitHub':'保存改动后会自动备份';
    if(navigator.onLine===false)return '改动已在本地保存，联网后将备份';
    if(lastError)return '自动备份待重试。'+lastError;
    return '改动已在本地保存，等待备份';
  }

  function startAuto(listener){
    onStatus=listener;
    window.addEventListener('online',()=>schedule(0));
    window.addEventListener('offline',()=>onStatus());
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden)runAuto();
      else schedule();
    });
    window.addEventListener('storage',event=>{
      if(event.key===pendingKey||event.key===syncedKey)onStatus();
      if(event.key===tokenKey||event.key===destinationKey)schedule();
    });
    schedule();
  }

  return {
    destination,fixedDestination,token,queue,save,status,startAuto,
    saveDestination(fields){
      if(fixedDestination)return fixedDestination;
      const saved=normalize(fields);
      localStorage.setItem(destinationKey,JSON.stringify(saved));
      schedule();
      return saved;
    },
    saveToken(value){localStorage.setItem(tokenKey,value);lastError='';schedule()},
    clearToken(){localStorage.removeItem(tokenKey);lastError='';schedule()},
    async load(){
      const selected=target();
      let entry,token,lookupError;
      try{entry=await getFile(selected)}catch(error){
        if(!fixedDestination)throw error;
        lookupError=error;
      }
      if(!entry&&fixedDestination){
        const backup=await getPublicBackup(selected);
        if(backup)return backup;
      }
      if(!entry&&(token=GitBackup.token()))entry=await getFile(selected,token);
      if(!entry)throw lookupError??new Error('这个位置还没有错题备份');
      return getBlob(selected,entry,token);
    }
  };
})();
