using System;
using System.IO;
using System.Diagnostics;
using System.Windows.Forms;
[assembly:System.Reflection.AssemblyTitle("同屏直播墙")]
[assembly:System.Reflection.AssemblyProduct("同屏直播墙")]
[assembly:System.Reflection.AssemblyVersion("1.1.0.0")]
static class Launcher {
 [STAThread] static int Main(string[] args) {
  bool check=args.Length==1&&args[0]=="--check";
  using(var running=new System.Threading.Mutex(false,@"Local\LiveWallInstalledWindow-5CF28D36"))
  try {
   string folder=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"程序文件");
   string python=Path.Combine(folder,@"runtime\python.exe");
   foreach(string name in new[]{@"runtime\python.exe","server.py","LiveWall.exe","WebView2Loader.dll","player.js","index.html","mpeg.js"})
    if(!File.Exists(Path.Combine(folder,name)))throw new IOException("请重新运行安装程序修复。缺少文件 "+name);
   var psi=new ProcessStartInfo(python,"-B -I -S -X utf8 server.py"+(check?" --check":"")){WorkingDirectory=folder,UseShellExecute=false,CreateNoWindow=true};
   using(var proc=Process.Start(psi)){
    proc.WaitForExit();
    int code=proc.ExitCode;
    if(code!=0&&!check){
     if(code==32){
      if(MessageBox.Show("此电脑缺少 Microsoft Edge WebView2 运行时。是否打开微软官网下载页面？请选择常青版引导程序，安装后重新启动同屏。","同屏直播墙",MessageBoxButtons.YesNo,MessageBoxIcon.Information)==DialogResult.Yes)
       Process.Start("https://developer.microsoft.com/zh-cn/microsoft-edge/webview2/#download");
     }else MessageBox.Show(code==31?"本机端口 18761 至 18765 已占用。请先关闭已打开的同屏窗口。":"启动失败，请重新安装并确认使用 64 位 Windows 10 或 11。错误码 "+code,"同屏直播墙");
    }
    return code;
   }
  }catch(Exception e){if(!check)MessageBox.Show(e.Message,"同屏直播墙");return 1;}
 }
}
