// 单一主帐号使用固定的备份文件。
const GitBackup=(()=>{
  const api='https://api.github.com/repos/czmao/cuoti';
  const branch='cuoti-backup';
  const file='/contents/backups/'+OWNER_ACCOUNT+'.jsonl';
  const tokenName='cuoti.githubToken';
  localStorage.removeItem('cuoti.backupPassword'); // 清除本地预览版留下的密码

  async function request(path,{token,method='GET',body,accept='application/vnd.github+json'}={}){
    const headers={Accept:accept};
    if(token)headers.Authorization='Bearer '+token;
    if(body)headers['Content-Type']='application/json';
    return fetch(api+path,{method,headers,body:body&&JSON.stringify(body),cache:'no-store',redirect:'error'});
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

  async function getFile(file,token){
    const response=await request(file+'?ref='+branch,{token,accept:'application/vnd.github.object+json'});
    if(response.status===404)return null;
    const result=await check(response).json();
    if(result.type!=='file'||!result.sha)throw new Error('GitHub 备份路径上有其他内容');
    return result;
  }

  async function ensureBranch(token){
    const ref='/git/ref/heads/'+branch;
    const existing=await request(ref,{token});
    if(existing.status!==404){check(existing);return}
    const main=await check(await request('/git/ref/heads/main',{token})).json();
    const created=await request('/git/refs',{token,method:'POST',body:{ref:'refs/heads/'+branch,sha:main.object.sha}});
    if((created.status===409||created.status===422)&&(await request(ref,{token})).ok)return;
    check(created);
  }

  function base64(bytes){
    const parts=[];
    for(let i=0;i<bytes.length;i+=0x6000)parts.push(btoa(String.fromCharCode(...bytes.subarray(i,i+0x6000))));
    return parts.join('');
  }

  return {
    token:()=>localStorage.getItem(tokenName)||'',
    saveToken(token){localStorage.setItem(tokenName,token)},
    clearToken(){localStorage.removeItem(tokenName)},
    async save(){
      const token=GitBackup.token();
      if(!token)throw new Error('请先保存 GitHub 令牌');
      const previous=await getFile(file,token);
      const content=base64(new Uint8Array(await (await DB.dump()).arrayBuffer()));
      if(!previous)await ensureBranch(token);
      const result=await request(file,{token,method:'PUT',body:{
        branch,message:'Update cuoti backup',content,sha:previous?.sha
      }});
      if(result.status===422&&(await getFile(file,token))?.sha!==previous?.sha)throw new Error('其他设备已更新备份，请检查后再试');
      check(result);
    },
    async load(){
      let entry=await getFile(file);
      const earlierId=localStorage.getItem('cuoti.backupId');
      if(!entry&&earlierId!==OWNER_ACCOUNT&&/^[a-z0-9_-]{1,64}$/.test(earlierId??''))entry=await getFile('/contents/backups/'+earlierId+'.jsonl');
      if(!entry)throw new Error('这个仓库还没有主帐号的错题备份');
      const response=check(await request('/git/blobs/'+entry.sha,{accept:'application/vnd.github.raw+json'}));
      return response.blob();
    }
  };
})();
