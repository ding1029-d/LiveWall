Unicode true
RequestExecutionLevel user
ManifestSupportedOS all
SetCompressor /SOLID lzma
SetCompressorDictSize 32
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "WinVer.nsh"
!include "x64.nsh"
!include "size.nsh"
!define NAME "同屏直播墙"
!define VER "1.1.0"
!ifdef VERIFY
 !define KEY "Software\LiveWallTest110_A52A4CC1"
 !define MENU "$EXEDIR\test-menu"
 !define LINK "$EXEDIR\test-desktop.lnk"
 !define HOME "$EXEDIR\test-install"
 OutFile "verify\test-setup.exe"
!else
 !define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\LiveWall-5CF28D36"
 !define MENU "$SMPROGRAMS\同屏直播墙"
 !define LINK "$DESKTOP\同屏直播墙.lnk"
 !define HOME "$LOCALAPPDATA\Programs\LiveWall"
 OutFile "同屏直播墙-软件版-安装程序-1.1.0-x64.exe"
!endif
Name "${NAME}"
InstallDir "${HOME}"
BrandingText "同屏直播墙   ·   Windows x64   ·   ${VER}"
VIProductVersion 1.1.0.0
VIAddVersionKey /LANG=2052 "ProductName" "${NAME}"
VIAddVersionKey /LANG=2052 "FileDescription" "同屏直播墙软件版安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${VER}"
VIAddVersionKey /LANG=2052 "ProductVersion" "${VER}"
VIAddVersionKey /LANG=2052 "LegalCopyright" "同屏直播墙"
!define MUI_ICON "wall.ico"
!define MUI_UNICON "wall.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "安装同屏直播墙"
!define MUI_WELCOMEPAGE_TEXT "在一个窗口同时观看多个直播间，可独立调整音量、画质和布局。$\r$\n$\r$\n软件将安装到当前用户的应用目录。请先关闭正在运行的同屏直播墙。$\r$\n$\r$\n需要 64 位 Windows 10 或 11 和 Microsoft Edge WebView2 运行时。若缺少运行时，首次打开时会提示下载安装。"
!insertmacro MUI_PAGE_WELCOME
!define MUI_COMPONENTSPAGE_TEXT_TOP "选择是否创建桌面快捷方式。安装完成后也可从开始菜单打开同屏直播墙和使用说明。"
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\同屏直播墙.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动同屏直播墙"
!define MUI_FINISHPAGE_SHOWREADME "$INSTDIR\使用说明.txt"
!define MUI_FINISHPAGE_SHOWREADME_TEXT "查看使用说明"
!define MUI_FINISHPAGE_SHOWREADME_NOTCHECKED
!insertmacro MUI_PAGE_FINISH
!define MUI_WELCOMEPAGE_TITLE "卸载同屏直播墙"
!define MUI_WELCOMEPAGE_TEXT "请先关闭同屏直播墙。卸载将移除程序及快捷方式，保留房间记录和内置浏览器资料。$\r$\n$\r$\n如需退出平台账号，请在卸载前从内置官网退出。安装版与软件分享版共用本机资料。"
!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "SimpChinese"
!macro EnsureClosed
 System::Call 'kernel32::OpenMutexW(i 0x100000,i 0,w "Local\LiveWallInstalledWindow-5CF28D36") p.r0'
 ${If} $0 != 0
  System::Call 'kernel32::CloseHandle(p r0)'
  MessageBox MB_OK|MB_ICONEXCLAMATION "请先退出同屏直播墙，再重新运行此程序。" /SD IDOK
  SetErrorLevel 10
  Abort
 ${EndIf}
!macroend
Function .onInit
 SetShellVarContext current
 ${IfNot} ${RunningX64}
 ${OrIfNot} ${AtLeastWin10}
  MessageBox MB_OK|MB_ICONSTOP "需要 64 位 Windows 10 或 11。" /SD IDOK
  SetErrorLevel 11
  Abort
 ${EndIf}
 StrCpy $INSTDIR "${HOME}"
 !insertmacro EnsureClosed
 IfFileExists "$INSTDIR\Uninstall.exe" done
 IfFileExists "$INSTDIR\*.*" 0 done
 MessageBox MB_OK|MB_ICONEXCLAMATION "安装目录已被其他文件占用。请先检查 $INSTDIR。" /SD IDOK
 SetErrorLevel 12
 Abort
 done:
FunctionEnd
Function un.onInit
 SetShellVarContext current
 ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
 ${If} $0 != $INSTDIR
  SetErrorLevel 13
  Abort
 ${EndIf}
 !insertmacro EnsureClosed
FunctionEnd
Section "同屏直播墙与使用说明" Main
 SectionIn RO
 SetOutPath "$INSTDIR"
 SetOverwrite on
 ClearErrors
 File /r "同屏直播墙-软件版\*.*"
 WriteUninstaller "$INSTDIR\Uninstall.exe"
 CreateDirectory "${MENU}"
 CreateShortcut "${MENU}\同屏直播墙.lnk" "$INSTDIR\同屏直播墙.exe"
 CreateShortcut "${MENU}\使用说明.lnk" "$INSTDIR\使用说明.txt"
 WriteRegStr HKCU "${KEY}" "DisplayName" "同屏直播墙"
 WriteRegStr HKCU "${KEY}" "DisplayVersion" "${VER}"
 WriteRegStr HKCU "${KEY}" "DisplayIcon" "$INSTDIR\同屏直播墙.exe,0"
 WriteRegStr HKCU "${KEY}" "InstallLocation" "$INSTDIR"
 WriteRegStr HKCU "${KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
 WriteRegStr HKCU "${KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
 WriteRegDWORD HKCU "${KEY}" "EstimatedSize" ${SIZE}
 WriteRegDWORD HKCU "${KEY}" "NoModify" 1
 WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
 IfErrors 0 installed
 MessageBox MB_ICONSTOP|MB_OK "部分文件或快捷方式未能写入。请关闭同屏并重新安装。" /SD IDOK
 SetErrorLevel 14
 Abort
 installed:
SectionEnd
Section "创建桌面快捷方式" Desktop
 SetOutPath "$INSTDIR"
 CreateShortcut "${LINK}" "$INSTDIR\同屏直播墙.exe"
SectionEnd
!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
 !insertmacro MUI_DESCRIPTION_TEXT ${Main} "包括播放器、本机直播服务和使用说明。安装位置为 $INSTDIR。"
 !insertmacro MUI_DESCRIPTION_TEXT ${Desktop} "在当前用户的桌面上创建同屏直播墙快捷方式。"
!insertmacro MUI_FUNCTION_DESCRIPTION_END
Section "Uninstall"
 SetOutPath "$TEMP"
 !ifdef VERIFY
 Delete "$INSTDIR\..\test-desktop.lnk"
 Delete "$INSTDIR\..\test-menu\同屏直播墙.lnk"
 Delete "$INSTDIR\..\test-menu\使用说明.lnk"
 RMDir "$INSTDIR\..\test-menu"
 !else
 Delete "${LINK}"
 Delete "${MENU}\同屏直播墙.lnk"
 Delete "${MENU}\使用说明.lnk"
 RMDir "${MENU}"
 !endif
 !include "files.nsh"
 DeleteRegKey HKCU "${KEY}"
 Delete "$INSTDIR\Uninstall.exe"
 RMDir "$INSTDIR"
SectionEnd
