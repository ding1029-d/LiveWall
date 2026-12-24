using System;
using System.IO;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Drawing;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Linq;
class Host:Form{
 const string Home="http://127.0.0.1:18761/";
 static string Folder=AppDomain.CurrentDomain.BaseDirectory;
 static JavaScriptSerializer json=new JavaScriptSerializer();
 static void Log(string s){System.Diagnostics.Debug.WriteLine(s);}
 WebView2 ui=new WebView2();
 CoreWebView2Environment env;
 public class Tile {public int i,x,y,w,h,vol,clipTop,clipBottom;public bool side;public string url;public bool show,mute,clean;}
 public class Msg {public string op,label;public int i;public Tile[] tiles;}
 class Pane{public WebView2 view;public Tile t;public bool busy,ready,installed;public string last;public Rectangle clip;}
 Dictionary<int,Pane> panes=new Dictionary<int,Pane>();
 static string Family(string url){
 Uri u;if(!Uri.TryCreate(url,UriKind.Absolute,out u)||u.Scheme!="https"||!u.IsDefaultPort||u.UserInfo!="")return "";
 foreach(var h in new[]{"xiaohongshu.com","xhslink.com","douyin.com","bilibili.com","huya.com","douyu.com","b23.tv"})if(u.Host==h||u.Host.EndsWith("."+h,StringComparison.OrdinalIgnoreCase))return h=="xhslink.com"?"xiaohongshu.com":h=="b23.tv"?"bilibili.com":h;
 return "";}
 static bool StartURL(string url){
 if(Family(url)=="xiaohongshu.com")return true;
 if(Family(url)=="")return false;
 return new[]{"live.douyin.com","v.douyin.com","www.douyin.com","www.huya.com","huya.com","m.huya.com","www.douyu.com","douyu.com","m.douyu.com","live.bilibili.com","b23.tv"}.Contains(new Uri(url).Host);}
 string player=File.ReadAllText(Path.Combine(Folder,"player.js"));
 Timer timer=new Timer{Interval=650};
 Host(){
 Icon=System.Drawing.Icon.ExtractAssociatedIcon(Application.ExecutablePath);
 Text="同屏   |   WebView2 多平台直播墙";BackColor=Color.FromArgb(9,13,19);MinimumSize=new Size(960,640);Size=new Size(1400,850);StartPosition=FormStartPosition.CenterScreen;
 WindowState=FormWindowState.Maximized;
 ui.Dock=DockStyle.Fill;ui.DefaultBackgroundColor=BackColor;Controls.Add(ui);
 Shown+=async(o,e)=>{try{
 string profile=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LiveWallShare");
 env=await CoreWebView2Environment.CreateAsync(null,profile);
 await ui.EnsureCoreWebView2Async(env);
 var c=ui.CoreWebView2;
 c.NavigationStarting+=(a,b)=>{if(b.Uri!=Home)b.Cancel=true;};
 c.NewWindowRequested+=(a,b)=>b.Handled=true;
 c.Settings.IsZoomControlEnabled=false;c.Settings.IsPinchZoomEnabled=false;c.Settings.AreBrowserAcceleratorKeysEnabled=false;
 c.WebMessageReceived+=(a,b)=>{if(b.Source==Home)try{Receive(json.Deserialize<Msg>(b.WebMessageAsJson));}catch(Exception ex){Log(ex.Message);}};
 c.Navigate(Home);timer.Tick+=(a,b)=>{foreach(var p in panes.Values.ToArray())TickPane(p,null);};timer.Start();
 }catch(Exception ex){MessageBox.Show(ex.Message);Close();}};
 FormClosing+=(o,e)=>timer.Stop();
 }

 void Receive(Msg m){
 if(m.op=="full"){if(FormBorderStyle==FormBorderStyle.None){FormBorderStyle=FormBorderStyle.Sizable;WindowState=FormWindowState.Maximized;}else{WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;WindowState=FormWindowState.Maximized;}return;}
 if(m.op=="pick"){Pane p;if(panes.TryGetValue(m.i,out p)&&m.label!=null&&m.label.Length<30)TickPane(p,m.label);return;}
 if(m.op!="sync"||m.tiles==null||m.tiles.Length>16)return;
 foreach(var i in panes.Keys.ToArray())if(!m.tiles.Any(t=>t.i==i&&panes[i].t.url==t.url)){panes[i].view.Dispose();panes.Remove(i);}
 foreach(var t in m.tiles){
 if(t.i<0||t.i>=16||!StartURL(t.url))continue;
 Pane p;if(!panes.TryGetValue(t.i,out p)){
 p=new Pane{t=t,view=new WebView2{DefaultBackgroundColor=BackColor,Visible=false}};panes[t.i]=p;Controls.Add(p.view);p.view.BringToFront();CreatePane(p);}
 bool update=p.t.clean!=t.clean||p.t.vol!=t.vol||p.t.mute!=t.mute;
 p.t=t;Apply(p);if(update)TickPane(p,null);
 }}
 void Apply(Pane p){
 var t=p.t;var v=p.view;
 int height=t.h-t.clipTop-t.clipBottom;
 var clip=height>0&&(t.clipTop>0||t.clipBottom>0)?new Rectangle(0,t.clipTop,t.w,height):Rectangle.Empty;
 if(clip!=p.clip){p.clip=clip;v.Region=clip.IsEmpty?null:new Region(clip);}
 v.Visible=t.show&&t.w>1&&height>1;
 if(v.Visible){var rect=new Rectangle(t.x,t.y,t.w,t.h);if(rect!=v.Bounds)v.Bounds=rect;}
 if(p.ready){bool quiet=t.mute||t.vol==0;if(v.CoreWebView2.IsMuted!=quiet)v.CoreWebView2.IsMuted=quiet;double z=Math.Max(.24,Math.Min(1,t.w/1200.0));if(v.Visible&&Math.Abs(z-v.ZoomFactor)>.01)v.ZoomFactor=z;}}
 async void CreatePane(Pane p){
 try{
 var v=p.view;await v.EnsureCoreWebView2Async(env);if(v.IsDisposed)return;var c=v.CoreWebView2;
 c.Settings.IsWebMessageEnabled=true;
 c.WebMessageReceived+=(a,b)=>{
  if(!p.t.side||!p.t.clean||!v.Visible||Family(b.Source)!=Family(p.t.url)||ui.IsDisposed)return;
  try{
   string msg=b.TryGetWebMessageAsString();int delta;
   if(msg!=null&&msg.Length<16&&msg.StartsWith("wheel:")&&int.TryParse(msg.Substring(6),out delta)&&delta>=-600&&delta<=600)
    ui.CoreWebView2.PostWebMessageAsJson(json.Serialize(new {i=p.t.i,sideWheel=delta}));
  }catch(Exception ex){Log(ex.Message);}
 };
 c.Settings.AreHostObjectsAllowed=false;c.Settings.IsPasswordAutosaveEnabled=false;c.Settings.IsGeneralAutofillEnabled=false;
 c.Settings.IsZoomControlEnabled=false;c.Settings.IsPinchZoomEnabled=false;
 string family=Family(p.t.url);
 c.NavigationStarting+=(a,b)=>{if(Family(b.Uri)!=family)b.Cancel=true;else{p.installed=false;p.last=null;}};
 c.NewWindowRequested+=(a,b)=>{b.Handled=true;if(Family(b.Uri)==family)c.Navigate(b.Uri);};
 c.DownloadStarting+=(a,b)=>b.Cancel=true;
 c.NavigationCompleted+=(a,b)=>{p.installed=false;p.last=null;if(!b.IsSuccess)Log("Navigation "+p.t.i+" "+b.WebErrorStatus);TickPane(p,null);};
 p.ready=true;Apply(p);c.Navigate(p.t.url);
 }catch(Exception e){Log(e.Message);if(!p.view.IsDisposed)MessageBox.Show("官网加载失败，试试切换到直连。"+e.Message);}
 }
 async void TickPane(Pane p,string label){
 if(!p.ready||p.view.IsDisposed||(p.busy&&label==null))return;
 var t=p.t;var c=p.view.CoreWebView2;
 if(c==null||Family(c.Source)!=Family(t.url))return;
 p.busy=true;
 try{
 string args=json.Serialize(new {clean=t.clean,vol=Math.Max(0,Math.Min(100,t.vol)),mute=t.mute,label=label});
 string result=null;
 if(p.installed)result=await c.ExecuteScriptAsync("window.__liveWallUpdate?.("+args+")");
 if(result==null||!result.StartsWith("{")){
 result=await c.ExecuteScriptAsync("(window.__liveWallUpdate="+player+")("+args+")");
 p.installed=result.StartsWith("{");
 }
 if(!p.view.IsDisposed&&!ui.IsDisposed&&result.StartsWith("{")&&(p.last!=result||label!=null||result.Contains("\"zoom\":true"))){
 p.last=result;ui.CoreWebView2.PostWebMessageAsJson("{\"i\":"+t.i+",\"info\":"+result+"}");}
 }catch(Exception ex){Log(ex.Message);}finally{p.busy=false;}
 }
 [System.Runtime.InteropServices.DllImport("user32.dll")]static extern bool SetProcessDPIAware();
 [STAThread] static void Main(string[] a){
 try {
 if(string.IsNullOrEmpty(CoreWebView2Environment.GetAvailableBrowserVersionString(null)))Environment.Exit(32);
 }catch{Environment.Exit(32);}
 if(a.Length==1&&a[0]=="--check")return;
 if(a.Length!=1||a[0]!="--host")return;
 SetProcessDPIAware();Application.EnableVisualStyles();Application.Run(new Host());}
}

