# 同屏直播墙 · LiveWall

在一个 Windows 窗口里同时观看 1～16 路直播。支持抖音、斗鱼、虎牙、哔哩哔哩、小红书，以及 HLS、MP4 和 WebM 媒体地址。各平台的可用画质、登录要求和弹幕能力取决于平台播放器和账号权限。

## 使用

1. 启动「同屏直播墙」，在顶部选择路数。
2. 点击空格中的「添加直播间」，选择播放方式并粘贴链接。公开房间可先尝试直连。需要登录或查看弹幕时可切换到内置官网，小红书通过内置官网打开。
3. 各路可独立切换画质、音量和静音。拖动标题栏换位，双击放大或还原。重新启动后，点击「重新连接」恢复观看。

| 布局 | 操作 |
| --- | --- |
| 等分 | 固定网格，适合比较多个画面 |
| 自适应 | 横竖屏按列排列，超过可用高度就开新列，宽度不足时换行。拖动右下角双斜线只改变当前格的大小 |
| 主次 | 以第 1 格为主画面，可选自动排列或右侧滚动，单击小画面切换主位 |

自适应模式下，标题栏四角框恢复单路尺寸，右上角「恢复尺寸」恢复整组。太阳和月亮图标切换深浅主题。详见 [软件版使用说明](docs/使用说明.txt)。

## 从源码构建

需要 Windows 10/11 x64、64 位 Python 3.12 或 3.13 和 pip、Windows 自带的 .NET Framework 4.x C# 编译器，以及 [Microsoft Edge WebView2 常青版运行时](https://developer.microsoft.com/microsoft-edge/webview2/)。构建安装包还需要 [NSIS 3](https://nsis.sourceforge.io/Download)，已测试 3.13。

在仓库根目录的 PowerShell 中运行，按实际环境选择 Python 版本。

~~~powershell
py -3.13 build.py
~~~

首次构建会从 Python.org 和 NuGet 下载运行组件，并通过 pip 安装 requirements.txt 中带哈希的 Windows x64 依赖。每次构建都会创建独立的 build 子目录，完成自检后打印可运行的「同屏直播墙.exe」路径。

生成当前用户安装版时运行以下命令。若 makensis.exe 已在 PATH 中，可省略 --nsis 及其路径。

~~~powershell
py -3.13 build.py --installer --nsis "C:\Program Files (x86)\NSIS\makensis.exe"
~~~

输出位于 dist 目录。构建脚本不执行数字签名。安装或更新前请退出已运行的同屏直播墙。

## 源码和测试

- `src/Launcher.cs` 启动本机服务，`src/Host.cs` 管理 WebView2 窗口。
- `src/server.py` 提供本机播放和主播资料接口。
- `src/index.html` 包含界面、布局和播放逻辑。构建时会插入本地 hls.js。
- `src/player.js` 在内置平台页面中管理画面、音量和画质。
- installer 目录包含 NSIS 安装脚本与图标。

如已安装 Node.js 18 或更高版本，在仓库根目录执行下列命令运行离线布局测试。

~~~powershell
node --test tests/layout.test.cjs
~~~

## 隐私和使用范围

本机服务监听 127.0.0.1 的 18761～18765 端口。房间、布局、历史记录和内置浏览器登录状态保存在当前 Windows 用户的 %LOCALAPPDATA%\LiveWallShare，卸载时保留。请勿提交或分享此目录、带私人令牌的链接或登录资料。

项目仅用于观看自己有权访问的直播。平台页面或接口变动可能导致暂时无法播放。请遵守各平台的使用条款和内容授权。

## 许可证

项目自有代码采用 [MIT 许可证](LICENSE)。第三方播放器和构建依赖适用各自的许可，见 [第三方组件](THIRD_PARTY.md)。
