const GitBackup=(()=>{
  const destinationKey=accountSettingKey('githubBackup');
  const tokenKey=accountSettingKey('githubToken');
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

  async function request(target,path,{token,method='GET',body,accept='application/vnd.github+json'}={}){
    const headers={Accept:accept};
    if(token)headers.Authorization='Bearer '+token;
    if(body)headers['Content-Type']='application/json';
    return fetch('https://api.github.com/repos/'+encodePath(target.repository)+path,{method,headers,body:body&&JSON.stringify(body),cache:'no-store',redirect:'error'});
  }

  function check(response){
    if(response.ok)return response;
    const {status}=response;
    if(status===401)throw new Error('GitHub 令牌无效或已过期，请更新令牌');
    if(status===403&&response.headers.get('x-ratelimit-remaining')==='0')throw new Error('GitHub 请求次数已达上限，请稍后再试');
    if(status===403||status===404)throw new Error('GitHub 拒绝访问，请检查令牌是否授权本仓库的 Contents 读写权限');
    if(status===409)throw new Error('GitHub 上的备份有冲突，请检查其他电脑的备份后再试');
    throw new Error('GitHub 请求失败（'+status+'）');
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

  return {
    destination,fixedDestination,
    saveDestination(fields){
      if(fixedDestination)return fixedDestination;
      const saved=normalize(fields);
      localStorage.setItem(destinationKey,JSON.stringify(saved));
      return saved;
    },
    token:()=>localStorage.getItem(tokenKey)||'',
    saveToken(token){localStorage.setItem(tokenKey,token)},
    clearToken(){localStorage.removeItem(tokenKey)},
    async save(){
      const selected=target();
      const token=GitBackup.token();
      if(!token)throw new Error('请先保存 GitHub 令牌');
      let previous=await getFile(selected,token);
      for(let attempt=0;attempt<3;attempt++){
        const existing=previous?await getBlob(selected,previous,token):null;
        const content=base64(new Uint8Array(await (await DB.dump(existing)).arrayBuffer()));
        if(!previous)await ensureBranch(selected,token);
        const result=await request(selected,selected.file,{token,method:'PUT',body:{
          branch:selected.branch,message:'Update cuoti backup',content,sha:previous?.sha
        }});
        if(result.status!==409&&result.status!==422){check(result);return}
        const latest=await getFile(selected,token);
        if(latest?.sha===previous?.sha)check(result);
        previous=latest;
      }
      throw new Error('其他设备正在更新备份，请稍后再试');
    },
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
