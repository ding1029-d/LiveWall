import sys, pathlib, re, threading, urllib.parse as url, http.server, webbrowser, os
root=pathlib.Path(__file__).resolve().parent
sys.path.insert(0,str(root/'lib'))
import streamlink, requests, json
base='http://127.0.0.1:18761'
sites={'live.douyin.com':'live.douyin.com','live.bilibili.com':'live.bilibili.com','www.huya.com':'www.huya.com','huya.com':'www.huya.com','www.douyu.com':'www.douyu.com','douyu.com':'www.douyu.com','m.douyu.com':'www.douyu.com','m.huya.com':'www.huya.com'}
def clean(link):
 for _ in range(5):
  u=url.urlsplit(link)
  if u.scheme not in ['http','https'] or u.hostname!=u.netloc or u.username:break
  path=u.path.strip('/')
  if u.hostname in ('www.douyin.com','douyin.com','live.douyin.com'):
   m=re.fullmatch(r'(?:[^/]+/)*live/([0-9]{1,24})',path)
   if m:return 'https://live.douyin.com/'+m[1]
  if u.hostname in ('v.douyin.com','b23.tv') and re.fullmatch('[a-zA-Z0-9_-]{3,64}',path):
   with requests.get('https://'+u.hostname+u.path,allow_redirects=False,timeout=7,stream=True) as res:
    link=url.urljoin(link,res.headers.get('Location',''))
   continue
  if u.hostname in ('www.douyin.com','webcast.amemv.com','www.iesdouyin.com','live.douyin.com'):
   rid=url.parse_qs(u.query).get('web_rid',[''])[0]
   if re.fullmatch('[0-9]{1,24}',rid):return 'https://live.douyin.com/'+rid
  if u.hostname not in sites:break
  host=sites[u.hostname]
  if host=='www.douyu.com':path=url.parse_qs(u.query).get('rid',[path])[0]
  if host=='live.bilibili.com':path=path.removeprefix('blanc/')
  if re.fullmatch(r'[a-zA-Z0-9_-]{1,50}',path):return 'https://'+host+'/'+path
  break
 raise ValueError('room')
def public_anchor(link):
 host=url.urlsplit(link).hostname
 keys={'www.huya.com':('nick','avatar'),'www.douyu.com':('owner_name','avatar_mid'),'live.bilibili.com':('uname','face'),'live.douyin.com':('nickname','avatar_thumb')}
 if host not in keys:return {}
 namekey,facekey=keys[host]
 with requests.get(link,headers={'User-Agent':'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'},stream=True,allow_redirects=False,timeout=6) as res:
  if res.status_code!=200:return {}
  body=bytearray()
  for part in res.iter_content(65536):
   body.extend(part)
   if len(body)>=3145728:break
 text=body.decode('utf8','ignore')
 if host in ('live.douyin.com','www.douyu.com'):text=text.replace(chr(92)+'"','"')
 state={}
 if host=='www.douyu.com':
  room=re.search(r'"roomInfo"\s*:\s*\{\s*"room"\s*:\s*\{([^{}]{0,4096})',text)
  if room:
   rid=url.urlsplit(link).path.strip('/')
   actual=re.search(r'"room_id"\s*:\s*"?(\d+)"?(?:\s*,|\s*$)',room[1])
   code=re.search(r'"show_status"\s*:\s*"?([12])"?(?:\s*,|\s*$)',room[1])
   if actual and code and (not rid.isdigit() or rid==actual[1]):state['offline']=code[1]=='2' 
 if host=='live.bilibili.com':text=text.partition('"anchor_info":')[2]
 decoder=json.JSONDecoder()
 for match in re.finditer('"'+namekey+r'"\s*:\s*"',text):
  try:
   name,end=decoder.raw_decode(text,match.end()-1)
   if not name or name.startswith('$') or len(name)>96:continue
   field=re.search('"'+facekey+r'"\s*:\s*',text[end:end+700])
   if not field:continue
   face,_=decoder.raw_decode(text,end+field.end())
   if isinstance(face,dict):face=face.get('url_list',[''])[0]
   if isinstance(face,str) and len(face)<2048:return {**state,'name':name,'face':face}
  except (ValueError,IndexError,TypeError):continue
 return state


def thumbnail(src):
 import io, base64
 from PIL import Image,ImageOps
 u=url.urlsplit(src)
 if len(src)>2048 or u.scheme!='https' or u.netloc!=u.hostname or not re.fullmatch(r'(?:[a-z0-9-]+\.)+(?:msstatic\.com|huyaimg\.com|douyucdn\.cn|hdslb\.com|biliimg\.com|douyinpic\.com|douyincdn\.com|byteimg\.com|xhscdn\.com)',u.hostname or ''):raise ValueError('avatar')
 with requests.get(src,allow_redirects=False,timeout=5,stream=True) as res:
  if res.status_code!=200:raise ValueError('avatar')
  body=bytearray()
  for part in res.iter_content(32768):
   body.extend(part)
   if len(body)>2097152:raise ValueError('avatar')
 with Image.open(io.BytesIO(body),formats=['JPEG','PNG','WEBP','GIF','AVIF']) as img:
  if img.width*img.height>4194304:raise ValueError('avatar')
  out=io.BytesIO()
  ImageOps.fit(img.convert('RGB'),(64,64)).save(out,'JPEG',quality=86)
  return 'data:image/jpeg;base64,'+base64.b64encode(out.getvalue()).decode('ascii')

slots=threading.BoundedSemaphore(28)
class Handler(http.server.BaseHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):
  self.send_header('Access-Control-Allow-Origin',base)
  super().end_headers()
 def headers_for(self,code,mime):
  self.send_response(code)
  self.send_header('Content-Type',mime)
  self.send_header('Cache-Control','no-store')
  self.send_header('X-Frame-Options','DENY')
  self.send_header('Referrer-Policy','no-referrer')
  self.end_headers()
 def do_GET(self):
  if self.headers.get('Host')!='127.0.0.1:'+str(self.server.server_port):return self.send_error(403)
  if self.path=='/' and self.server.server_port==18761:
   self.headers_for(200,'text/html; charset=utf-8')
   self.wfile.write((root/'index.html').read_bytes());return
  if self.path=='/mpeg.js':
   self.headers_for(200,'text/javascript');self.wfile.write((root/'mpeg.js').read_bytes());return
  if self.path=='/health':
   self.headers_for(200,'text/plain');self.wfile.write(b'LiveWall-v2');return
  if not self.path.startswith(('/play?','/levels?','/anchor?','/thumbnail?')):return self.send_error(404)
  if self.headers.get('Origin',base)!=base or self.headers.get('Sec-Fetch-Site') not in ['same-origin','same-site']:return self.send_error(403)
  if not slots.acquire(False):return self.send_error(429)
  sent=False
  try:
   if self.path.startswith('/thumbnail?'):
    if self.headers.get('Sec-Fetch-Site')!='same-origin':return self.send_error(403)
    data=thumbnail(url.parse_qs(url.urlsplit(self.path).query)['src'][0])
    self.headers_for(200,'application/json')
    self.wfile.write(json.dumps(data).encode())
    return
   link=clean(url.parse_qs(url.urlsplit(self.path).query)['room'][0])
   if self.path.startswith('/anchor?'):
    data=public_anchor(link)
    self.headers_for(200,'application/json')
    self.wfile.write(json.dumps(data).encode())
    return
   session=streamlink.Streamlink()
   session.set_option('http-timeout',10)
   session.set_option('stream-timeout',15)
   streams=session.streams(link)
   if not streams:return self.send_error(404)
   options={}
   for key in streams:
    if key in ('best','worst') or key.endswith('_alt'):continue
    name=key.split('_',1)[-1] if 'huya.com/' in link else key
    options.setdefault(name,key)
   if self.path.startswith('/levels?'):
    self.headers_for(200,'application/json')
    self.wfile.write(json.dumps(list(options)).encode())
    return
   quality=url.parse_qs(url.urlsplit(self.path).query).get('quality',['best'])[0]
   if quality!='best' and quality not in options:return self.send_error(409)
   pick=options.get(quality,'best')
   if pick not in streams:pick=next(iter(streams))
   with streams[pick].open() as src:
    chunk=src.read(16384)
    if not chunk or not chunk.startswith((b'FLV',b'G')):return self.send_error(502)
    sent=True
    self.headers_for(200,'application/octet-stream')
    self.connection.settimeout(15)
    while chunk:
     self.wfile.write(chunk)
     chunk=src.read(32768)
  except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
  except Exception as e:
   if not sent:self.send_error(400 if isinstance(e,ValueError) else 502)
  finally:slots.release()
if __name__=='__main__':
 if '--check' in sys.argv:
  import subprocess,io
  from PIL import Image
  import streamlink.plugins.huya,streamlink.plugins.douyu,streamlink.plugins.douyin,streamlink.plugins.bilibili
  Image.new('RGB',(8,8)).save(io.BytesIO(),'JPEG')
  for module in [streamlink,requests,Image]:
   assert pathlib.Path(module.__file__).is_relative_to(root)
  sys.exit(subprocess.call([str(root/'LiveWall.exe'),'--check'],cwd=root))

 try:
  servers=[http.server.ThreadingHTTPServer(('127.0.0.1',port),Handler) for port in range(18761,18766)]
 except OSError:
  print('端口被占用，请先关闭其他 同屏窗口。')
  sys.exit(31)
 for server in servers:threading.Thread(target=server.serve_forever,daemon=True).start()
 import subprocess
 sys.exit(subprocess.call([str(root/'LiveWall.exe'),'--host'],cwd=root))
