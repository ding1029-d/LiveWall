(o=>{
if(o.label==='__refresh__'){
 location.reload()
 return {refreshing:true}
}
const list=[...document.getElementsByTagName('video')].filter(v=>v.videoWidth&&v.clientWidth&&v.clientHeight)
const v=list.sort((a,b)=>Number(a.paused)-Number(b.paused)||b.clientWidth*b.clientHeight-a.clientWidth*a.clientHeight)[0]
const state=window.__sameWallVideo??={attempted:new WeakSet()}
if(v&&v.paused&&o.clean&&!v.ended&&!state.attempted.has(v)){state.attempted.add(v);v.play().catch(()=>{})}
// Prefer the native player root, since the video and danmaku layers are siblings.
const roots=['#js-player-video-case','#videoContainer','#live-player','.LivePlayer_LivingPlayer','.xgplayer','.douyin-player','#PlayerLayout','.live-player-mounter']
let player=state.primary===v&&state.parent?.contains(v)?state.parent:null
if(v&&!player)for(const selector of roots){player=v.closest(selector);if(player)break}
if(v&&!player){
 const layer=[...document.querySelectorAll('[class*="danmaku" i],[class*="danmu" i],[class*="barrage" i]')].find(x=>x.clientWidth>150&&x.clientHeight>100)
 if(layer)for(let a=v.parentElement;a&&a!==document.body;a=a.parentElement){
   if(a.contains(layer)&&a.clientWidth<=v.clientWidth*1.6&&a.clientHeight<=v.clientHeight*1.6){player=a;break}
 }
}
state.primary=v;state.parent=player
const target=o.clean&&v?(player||v):null
if(state.root&&state.root!==target){
 for(const el of state.background||[])el.removeAttribute('data-wall-background')
 state.background=[]
 const root=state.root
 if(root.matches(':popover-open'))root.hidePopover()
 root.removeAttribute('data-wall-player')
 if(state.pop===null)root.removeAttribute('popover');else root.setAttribute('popover',state.pop)
 state.root=null
}
if(target){
 if(!document.getElementById('samewall-view')){
 let css=document.createElement('style');css.id='samewall-view'
 css.textContent=`
 [data-wall-player]:popover-open{display:block!important;position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;padding:0!important;margin:0!important;border:0!important;box-sizing:border-box!important;min-width:0!important;min-height:0!important;max-width:none!important;max-height:none!important;transform:none!important;overflow:hidden!important;visibility:visible!important;background:#000!important;object-fit:contain!important}
 [data-wall-player]::backdrop{background:black!important}
 html:has([data-wall-player]:popover-open){overflow:hidden!important;scrollbar-width:none!important}
 [data-wall-player]:popover-open,[data-wall-player]:popover-open *{cursor:auto!important}
 [data-wall-player]:popover-open :is(button,a,[role=button],input[type=range],[class*="button" i],[class*="btn" i]){cursor:pointer!important}
 [data-wall-player]:popover-open input[type=text]{cursor:text!important}
 [data-wall-player]:popover-open video{object-fit:contain!important}
 #videoContainer[data-wall-player]:popover-open :is(#player-wrap,#player-video){height:100%!important;max-height:none!important;bottom:0!important}
 #videoContainer[data-wall-player]:popover-open :is(#player-gift-wrap,#player-ctrl-wrap,#player-top-right-btns,#player-fullpage-right-btn,#match-replay-progress,#match-replay-item-container,.match-replay-panel){opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:none!important}
 #live-player[data-wall-player]:popover-open :is(.web-player-controller-wrap,.web-player-controller-bg,.live-web-player-controller,.web-player-video-info-panel,.web-player-icon-feedback,.web-player-icon-roomStatus,.web-player-progress,.web-player-control-bar,.web-player-progress-bar){opacity:0!important;visibility:hidden!important;pointer-events:none!important;transition:none!important}
 [data-wall-background]{content-visibility:hidden!important;contain-intrinsic-size:auto none!important}
 [data-wall-background],[data-wall-background] *{animation-play-state:paused!important}
 `
 document.head.append(css)
 }
 if(state.root!==target){
  state.background=[]
  for(let a=target;a&&a!==document.body&&a.parentElement;a=a.parentElement){
   for(const el of a.parentElement.children){
    if(el===a||!(el instanceof HTMLElement)||!['DIV','SECTION','ASIDE','NAV','MAIN','FOOTER','HEADER'].includes(el.tagName)||el.childElementCount===0||el.contains(state.guard)||el.querySelector('video,audio'))continue
    if(el.offsetWidth<60||el.offsetHeight<30)continue
    el.setAttribute('data-wall-background','');state.background.push(el)
   }
  }
  state.pop=target.getAttribute('popover');state.root=target;target.setAttribute('data-wall-player','');target.setAttribute('popover','manual')}
 if(!target.matches(':popover-open'))try{target.showPopover()}catch{}
}

function wireDanmaku(guard){
 const items='[class*="danmuItem"],[class*="danmu-item"],[class*="danmaku-item"]:not([class*="container"]),.bili-danmaku-x-dm,.danmuitem,.danmu-item,.danmaku-item,#danmudiv>*,#danmudiv2>*,.xgplayer-danmu .danmu'
 const layers='[class^="danmu-"],[class*=" danmu-"],.web-player-danmaku,.CanvasDanmakuPlugin,#danmuwrap,.xgplayer-danmu,[class*="danmaku-layer"]'
 let hover=null,anim=[],previous,raf=0,last,poll=0
 function emit(el,type,p,bubbles=true){
  el.dispatchEvent(new MouseEvent(type,{clientX:p.clientX,clientY:p.clientY,view:window,bubbles:bubbles&&!el.closest('#live-player,#videoContainer')}))
 }
 function leave(){
  if(!hover)return
  const x=hover;hover=null
  emit(x,'mouseout',last);emit(x,'mouseleave',last,false)
  for(const a of anim)if(a.playState==='paused')a.play()
  anim=[]
  if(previous){
   for(const [k,value,priority] of previous){if(value)x.style.setProperty(k,value,priority);else x.style.removeProperty(k)}
   previous=null
  }
 }
 function track(){
  raf=0
  if(!last||!state.root||!o.clean){leave();return}
  const root=state.root,{clientX:x,clientY:y}=last
  const hit=document.elementsFromPoint(x,y).filter(el=>root.contains(el))
  let item=hit.map(el=>el.closest(items)).find(el=>el&&root.contains(el))
  let layer=hit.find(el=>el.matches(layers))
  if(!item){
   const contains=el=>{const b=el.getBoundingClientRect();return b.left<=x&&b.right>=x&&b.top<=y&&b.bottom>=y&&b.width>0&&b.height>0}
   layer=layer||Array.from(root.querySelectorAll(layers)).find(contains)
   if(layer)item=Array.from(layer.querySelectorAll(items)).find(contains)
   if(!item&&layer?.querySelector('canvas'))layer=layer.querySelector('canvas')
  }
  const next=item||layer||null
  if(hover!==next){
   leave()
   if(!next)return
   hover=next
   emit(hover,'mouseover',last);emit(hover,'mouseenter',last,false)
   if(item&&item.clientWidth<root.clientWidth*.97&&item.clientHeight<root.clientHeight*.6){
    previous=['outline','background-color','border-radius'].map(k=>[k,item.style.getPropertyValue(k),item.style.getPropertyPriority(k)])
    item.style.setProperty('outline','1px solid #63e6be','important')
    item.style.setProperty('background-color','rgba(5,14,22,.72)','important')
    item.style.setProperty('border-radius','5px','important')
    anim=item.getAnimations().filter(a=>a.playState==='running')
    for(const a of anim)a.pause()
   }
  }
  if(hover)emit(hover,'mousemove',last)
 }
 guard.addEventListener('mousemove',e=>{
  last={clientX:e.clientX,clientY:e.clientY}
  if(!raf)raf=requestAnimationFrame(track)
  if(!poll)poll=setInterval(()=>{
   if(!guard.isConnected){state.clearHover();return}
   if(hover&&hover.isConnected&&hover.matches(items))return
   if(!raf&&last)raf=requestAnimationFrame(track)
  },110)
 })
 state.clearHover=()=>{clearInterval(poll);poll=0;cancelAnimationFrame(raf);raf=0;leave();last=null}
 guard.addEventListener('mouseleave',state.clearHover)
}

if(o.clean){
 if(!state.guard){
  let guard=document.createElement('div')
  guard.setAttribute('popover','manual')
  guard.setAttribute('aria-hidden','true')
  guard.style.cssText='position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;max-width:none!important;max-height:none!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important;cursor:default!important;pointer-events:auto!important;touch-action:none!important;user-select:none!important;overflow:hidden!important'
  guard.addEventListener('wheel',e=>{
   if(e.isTrusted&&e.deltaY)window.chrome?.webview?.postMessage('wheel:'+Math.round(Math.max(-600,Math.min(600,e.deltaY*(e.deltaMode===1?32:1)))))
  },{passive:true})
  wireDanmaku(guard)
  for(let type of ['mousedown','mouseup','click','dblclick','auxclick','contextmenu','wheel','dragstart','pointerdown','pointerup','pointermove','mousemove','mouseover','mouseout','touchstart','touchmove','touchend']){
   guard.addEventListener(type,e=>{
    e.stopImmediatePropagation()
    if(e.cancelable&&['mousedown','click','dblclick','auxclick','contextmenu','wheel','dragstart'].includes(type))e.preventDefault()
    if(type==='click'&&e.isTrusted&&e.button===0)state.tapAt=Date.now()
    if(type==='dblclick'){state.tapAt=0;state.zoom=true}
   },{passive:false})
  }
  state.guard=guard
 }
 const g=state.guard
 if(!g.isConnected)document.documentElement.append(g)
 if(state.lastTarget!==target&&g.matches(':popover-open')){state.clearHover?.();g.hidePopover()}
 state.lastTarget=target
 if(!g.matches(':popover-open'))try{g.showPopover()}catch{}
}else if(state.guard){
 state.clearHover?.();state.clearHover=null;state.guard.remove();state.guard=null;state.lastTarget=null;state.zoom=false;state.tapAt=0
}
let zoom=!!state.zoom;state.zoom=false
if(v){if(v.volume!==o.vol/100)v.volume=o.vol/100;if(!o.mute&&v.muted)v.muted=false}
const ts=Date.now()
// Inspect room status only. Chat messages, stream errors and paused video are not evidence.
const redRoom=location.hostname.endsWith('.xiaohongshu.com')&&location.pathname.startsWith('/livestream/')
function redFinish(){
 const panel=document.querySelector('.live-finish')
 if(!panel||!panel.offsetHeight)return null
 return panel
}
function douyuStatus(){
 const path=location.pathname
 if(state.dyPath!==path){
  state.dyPath=path;state.dyEnded=null;state.dyNext=0
  for(const script of document.scripts){
   if(script.src||!script.textContent.includes('show_status'))continue
   const value=parseDouyu(script.textContent,path)
   if(value!==null){state.dyEnded=value;state.dyNext=ts+45000;break}
  }
 }
 if(!(state.dyEnded&&o.clean)&&ts>=state.dyNext&&/^\/[\w-]+\/?$/.test(path)){
  state.dyNext=ts+45000
  fetch(path,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7500)})
   .then(res=>res.ok?res.text():'').then(text=>{
    if(state.dyPath!==path||location.pathname!==path)return
    const ended=parseDouyu(text,path)
    if(ended!==null){state.dyEnded=ended;state.nextStatus=0}
   }).catch(()=>{})
 }
 return state.dyEnded
}
function parseDouyu(text,path){
 const room=text.replace(/\\"/g,'"').match(/"roomInfo"\s*:\s*\{\s*"room"\s*:\s*\{([^{}]{0,4096})/)
 const id=room?.[1].match(/"room_id"\s*:\s*"?(\d+)"?\s*[,}]/)?.[1]
 const code=room?.[1].match(/"show_status"\s*:\s*"?([12])"?(?:\s*,|\s*$)/)?.[1]
 const rid=path.split('/')[1]
 if(!id||!code||(/^\d+$/.test(rid)&&id!==rid))return null
 return code==='2'
}

function roomEnded(){
 const host=location.hostname
 if(location.pathname==='/'||!document.body)return false
 // A live room can offer instant replay. Only the room status signals closure.
 if(host.endsWith('.huya.com'))return document.body.classList.contains('liveStatus-off')&&!document.body.classList.contains('liveStatus-on')
 if(host.endsWith('.douyu.com')){
  const ended=douyuStatus()
  if(ended!==null)return ended
 }
 if(redRoom){
  const panel=redFinish()
  const text=(panel?.querySelector('.live-status,.live-title')||panel)?.textContent.trim()||''
  if(/(?:直播已结束|直播结束|已下播|暂未开播|未开播|未开始|正在休息)/.test(text))return true
 }
 const selector=host==='live.bilibili.com'?'.initiator .status-tag,#live-player .web-player-icon-roomStatus':
  host.endsWith('.douyin.com')?'#TipsLayout,.douyin-player [data-e2e="live-end"]':
  host.endsWith('.douyu.com')?'[class*="recommendViewDes-"] [class*="labelDes-"],#js-player-video-case [class*="endTitle"]':
  host.endsWith('.xiaohongshu.com')?'[class*="live-end"],[class*="liveEnd"],[class*="live-status"],.live-player-mounter [class*="tips"]':''
 if(!selector)return false
 return Array.from(document.querySelectorAll(selector)).some(e=>e.offsetHeight&&
  /^(?:当前|该|本场)?(?:主播|直播间|直播)?(?:暂未开播|未开播|暂未直播|未直播|直播已结束|已结束|已下播|正在休息|休息中|轮播中)/.test(e.textContent.trim()))
}
function roomAnchor(){
 const host=location.hostname, q=s=>document.querySelector(s)
 let a,img,name=''
 if(host.endsWith('.huya.com')){
  a=q('#J_roomHeader .host-name');img=q('#J_roomHeader .host-pic img')
 }else if(host.endsWith('.douyu.com')){
  a=q('h3[class*="anchorName__"],.Title-anchorName');img=q('[class*="anchorAvatar__"] img[class*="avatarPic__"],.Title-anchorPic img')
 }else if(host==='live.bilibili.com'){
  a=q('.live-profile .anchor-username,.closedown-profile .initiator a:not(.initiator-avatar)')
  img=q('.live-profile .blive-avatar-face,.closedown-profile .blive-avatar-face')
  name=a?.title||document.title.match(/ - (.+?) - 哔哩哔哩直播/)?.[1]
 }else if(host.endsWith('.douyin.com')){
  a=q('[data-e2e="live-room-nickname"]');img=q('[data-e2e="live-avatar"] img')
  if(!a&&img)name=document.title.match(/^(.+?)的抖音直播间/)?.[1]
 }else if(host.endsWith('.xiaohongshu.com')){
  const panel=redFinish()
  if(panel){
   a=panel.querySelector('.anchor-name')
   img=panel.querySelector('.avatar-img,.anchor-avatar')
  }else{
   a=q('.anchor-info-card .anchor-name,.anchor-info .anchor-name');img=q('.anchor-info img.anchor-avatar')
  }
  if(redRoom&&!a)name=document.title.match(/^(.+?)的小红书直播间/)?.[1]
 }
 name=(name||a?.textContent||'').trim().slice(0,96)
 const face=img?.currentSrc||img?.src||img?.style.backgroundImage.match(/^url\(["']?([^"')]+)/)?.[1]||''
 return name?{name,face:face.length<2048?face:''}:null
}

if(redRoom&&ts>=(state.nextRedCheck||0)){
 state.nextRedCheck=ts+1500
 const finished=!!redFinish()
 if(state.redFinished!==finished||state.redHasVideo!==!!v){ state.redHasVideo=!!v
  state.redFinished=finished;state.nextAnchor=0;state.nextStatus=0
 }
 // Retry only a visibly stuck loading screen. Never infer offline from a timeout.
 const waiting=!finished&&!v&&document.querySelector('.main-player .live-loading')?.offsetHeight
 const retryKey='sameWall:loadRetry:'+location.pathname
 if(waiting&&o.clean){
  state.loadingSince??=ts
  if(ts-state.loadingSince>12000){
   state.loadingSince=ts
   try{
    const retry=JSON.parse(sessionStorage.getItem(retryKey)||'null')
    const count=retry&&ts-retry.start<180000?retry.count:0
    if(count<2){
     sessionStorage.setItem(retryKey,JSON.stringify({start:count?retry.start:ts,count:count+1}))
     location.reload()
    }
   }catch{}
  }
 }else{
  state.loadingSince=null
  if((v||finished)&&!state.redReady){
   state.redReady=true
   try{sessionStorage.removeItem(retryKey)}catch{}
  }
 }
}
if(ts>=(state.nextAnchor||0)||state.anchorPath!==location.pathname){
 state.anchorPath=location.pathname
 state.anchor=roomAnchor()
 state.nextAnchor=ts+(state.anchor?.face?15000:2400)
}
if(ts>=(state.nextStatus||0)){
 state.nextStatus=ts+1800
 if(roomEnded()){
  state.offline=true
  state.retryAt??=ts+60000+Math.random()*6000
  if(o.clean&&ts>=state.retryAt){state.retryAt=ts+66000;location.reload()}
 }else{
  state.offline=false;state.retryAt=null
 }
}
if(state.mediaPath!==location.pathname||!o.clean||state.offline){
 state.mediaPath=location.pathname;state.progressAt=0;state.mediaTime=null;state.stalled=false
}
if(o.clean&&!state.offline){
 const broken=v&&(v.error||v.ended)
 if(v&&!broken&&!v.paused&&!v.seeking&&v.currentTime!==state.mediaTime){
  state.mediaTime=v.currentTime;state.progressAt=ts;state.stalled=false
 }else if(v&&!broken&&(v.paused||v.seeking)){
  state.progressAt=0;state.stalled=false
 }else if(state.progressAt&&ts-state.progressAt>=(broken?5000:18000)){
  state.stalled=true
 }
}

const leadTap=!!state.tapAt&&ts-state.tapAt>=380&&ts-state.tapAt<2100
if(leadTap||ts-state.tapAt>=2100)state.tapAt=0
const summary=()=>({leadTap,stalled:!!state.stalled,anchor:state.anchor,page:performance.timeOrigin,offline:!!state.offline,zoom,active:state.known||'',w:v?.videoWidth||0,h:v?.videoHeight||0,playing:!state.offline&&!!v&&!v.paused&&!v.ended&&!v.error&&(v.readyState>=2||v.played.length>0),options:state.options||[],host:location.host})
if(!o.label&&state.checked===v&&ts<state.nextCheck&&!(ts<state.probe)&&!state.lastMenu)return summary()
state.checked=v;state.nextCheck=ts+2100
const dy=document.querySelector('#js-player-video-case [class^="rate-"],[class^="rate-"] [class^="textLabel-"]')?.closest('[class^="rate-"]')
const bi=document.querySelector('#live-player')
const now=Date.now()
if(bi&&v&&state.firstProbe!==v){state.firstProbe=v;state.probe=now+3200}
if(o.label){state.probe=now+3400;state.pick=o.label==='__menu__'?null:o.label;state.lastMenu=null}
function hover(el,on){
 if(!el)return
 for(let t of on?['mousemove','mouseover','mouseenter']:['mouseout','mouseleave'])el.dispatchEvent(new MouseEvent(t,{bubbles:true,clientX:200,clientY:180}))
}
if(now<state.probe){
 if(bi&&!bi.querySelector('.quality-wrap'))hover(bi,true)
 const menu=dy||bi?.querySelector('.quality-wrap')
 if(menu&&menu!==state.lastMenu){
  hover(menu,true);hover(menu.querySelector('[class^="textLabel-"],.selected-qn'),true)
  state.lastMenu=menu
 }
}else if(state.lastMenu){
 hover(state.lastMenu,false);state.lastMenu=null;state.pick=null
}
const text=x=>x?.textContent?.replace(/\s+/g,' ').trim()||''
let active=text(document.querySelector('[data-e2e=quality],.player-videotype-cur,.xgplayer-bitrate-list .name,[class^="rate-"] [class^="textLabel-"],#live-player .selected-qn'))
const options=[],seen=new Set()
const rows=[...document.querySelectorAll('[data-e2e=quality-selector]>div,.player-videotype-list li,.xgplayer-bitrate-list li[cname],.layout-Player-video [class*="larity"] li,.live-player-mounter [class*="quality"] li,#live-player .quality-wrap .list-it'),...dy?.querySelectorAll('ul li')||[]]
const quality=/^(?:原画|高清|超清|标清|蓝光|流畅|极清|自动|[248]K|HDR|\d+P|杜比|臻彩|超高清|全高清|超高帧|智能|省流|极速)/i
for(const row of rows){
 const node=[...row.querySelectorAll('*'),row].find(n=>!n.children.length&&quality.test(text(n)))
 const label=(row.getAttribute('cname')||text(node||row)).split(/请先登录|登录即享|登录后|会员专享/)[0].trim()
 if(!quality.test(label)||label.length>24||seen.has(label))continue
 seen.add(label)
 const locked=[...row.querySelectorAll('*')].some(x=>!x.children.length&&/登录|会员专享/.test(text(x))&&x.style.visibility!=='hidden'&&x.style.display!=='none')
 const selected=active===label||row.classList.contains('on')||row.classList.contains('selected')||[...row.classList].some(c=>c.startsWith('selected-'))
 options.push({label,locked,active:selected})
 if(selected&&!active)active=label
 if(now<state.probe&&label===state.pick&&!locked){
  state.pick=null
  if(!selected)(location.hostname==='live.douyin.com'?node||row:row).click()
  state.probe=now+600
 }
}
if(active)state.known=active.slice(0,24)
state.options=options;return summary()
})
