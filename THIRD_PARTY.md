# 第三方组件

项目根目录的 MIT 许可适用于同屏直播墙自有代码。仓库保留以下播放器的发行文件与许可说明。

| 组件 | 文件 | 上游及许可 |
| --- | --- | --- |
| hls.js 1.6.13 | vendor/hls.min.js | [video-dev/hls.js](https://github.com/video-dev/hls.js) · Apache-2.0 · [声明](vendor/hls-license.txt) |
| mpegts.js 1.8.0 | vendor/mpeg.js | [xqq/mpegts.js](https://github.com/xqq/mpegts.js) · Apache-2.0 · [许可全文](vendor/mpeg-license.txt) |

构建时另行下载以下组件。再次分发二进制包时应保留相关许可与声明。

- [CPython 3.12.10 Windows 嵌入式发行版](https://www.python.org/downloads/release/python-31210/)，运行目录中的 LICENSE.txt 包含其许可。
- [Microsoft.Web.WebView2 1.0.2903.40](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.2903.40)，构建时复制包内的许可到 WebView2-LICENSE.txt。WebView2 运行时由用户的 Windows 环境提供。
- [Streamlink](https://github.com/streamlink/streamlink)、[Pillow](https://github.com/python-pillow/Pillow)、[Requests](https://github.com/psf/requests) 及其依赖。完整的 Windows x64 版本和 wheel 校验值列在 [requirements.txt](requirements.txt)，发行包的 lib 目录保留依赖的元数据及其附带的许可证。
- [NSIS](https://nsis.sourceforge.io/License) 用于制作 Windows 安装程序。
