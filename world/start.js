(async function voyage(plan){
 const pane=document.querySelector('#load,#wait'),label=pane.querySelector('span')
 const links=document.createElement('nav'),bar=document.createElement('progress')
 bar.max=1;bar.value=0;bar.className='voyageBar';bar.setAttribute('aria-label','场景下载进度')
 links.className='voyageLinks';pane.append(bar,links)
 const link=(title,url)=>{
   const node=document.createElement('a')
   node.href=url;node.textContent=title;links.appendChild(node)
 }
 const quick=()=>{if(plan.kind==='island')link('轻量看景','lite.html#H');link('返回港口','index.html')}
 const error=(message)=>{
   label.textContent=message;bar.hidden=true;links.replaceChildren()
   const reload=document.createElement('button')
   reload.type='button';reload.onclick=()=>location.reload();reload.textContent='重新载入'
   links.append(reload);quick()
 }
 quick()
 if(location.protocol==='file:'){error('请在线打开，或使用离线包。');link('前往在线版','https://478201622.github.io/mont-maree/');return}
 if(!window.DecompressionStream||!window.WebGL2RenderingContext){error('请使用支持 WebGL 2 的新版浏览器，或直接观赏影片。');return}
 const total=plan.files.reduce((t,it)=>t+it[1],0),prefix=[]
 plan.files.forEach(([,size],k)=>prefix.push(k?prefix[k-1]+plan.files[k-1][1]:0))
 let data=new Uint8Array(total),index=0
 const progress=new Array(plan.files.length).fill(0)
 let shown=-1
 function drawProgress(){
   const fraction=progress.reduce((n,q)=>n+q,0)/total
   const percent=Math.floor(100*fraction)
   if(shown===percent)return
   shown=percent;bar.value=fraction
   label.textContent='载入'+({island:'全岛',quay:'小港',lite:'轻量版'}[plan.kind])+'　'+percent+'%　/　'+(total/1048576).toFixed(1)+' MB'
 }
 async function job(k){
   const [url,length]=plan.files[k]
   for(let turn=0;turn<3;turn++){
     progress[k]=0
     const abort=new AbortController()
     let timer
     function reset(){clearTimeout(timer);timer=setTimeout(()=>abort.abort(),35000)}
     try{
       reset()
       const rsp=await fetch(url,{signal:abort.signal,cache:turn?'reload':'default'})
       if(!rsp.ok||!rsp.body)throw Error('HTTP '+rsp.status)
       const reader=rsp.body.getReader()
       while(true){
         const {done,value}=await reader.read()
         if(done)break
         reset()
         if(value.length+progress[k]>length)throw Error('size')
         data.set(value,prefix[k]+progress[k])
         progress[k]+=value.length;drawProgress()
       }
       if(progress[k]!==length)throw Error('incomplete')
       return
     }catch(err){
       abort.abort()
       if(turn>=2)throw err
       await new Promise(done=>setTimeout(done,(turn+1)*600))
     }finally{clearTimeout(timer)}
   }
 }
 async function worker(){
   while(index<plan.files.length)await job(index++)
 }
 try{
   drawProgress()
   await Promise.all(Array.from({length:Math.min(4,plan.files.length)},worker))
   label.textContent='正在展开场景…'
   const meta=new Blob([data.subarray(0,plan.meta)]).stream().pipeThrough(new DecompressionStream('deflate'))
   const model=await new Response(meta).json()
   const geometry=data.slice(plan.meta)
   data=null
   if(geometry.length!==total-plan.meta)throw Error('mesh')
   const script=document.createElement('script')
   script.src=plan.script
   await new Promise((yes,no)=>{script.onload=yes;script.onerror=no;document.head.appendChild(script)})
   bar.hidden=true
   await enterMaree(model,geometry,plan.audio)
 }catch(err){console.error(err);error('场景未能完整载入，请检查连接或改用轻量版。')}
})(MAREE_FILES)
