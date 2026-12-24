Name "XPlay"
OutFile "/root/project-vision-xplay/dist/XPlay-Setup-1.0.0.exe"
InstallDir "$LOCALAPPDATA\XPlay"
RequestExecutionLevel user
Page directory
Page instfiles
UninstPage uninstConfirm
UninstPage instfiles

Section "XPlay"
  SetOutPath "$INSTDIR"
  File /r "/root/project-vision-xplay/dist/win-unpacked\*.*"
  CreateShortcut "$DESKTOP\XPlay.lnk" "$INSTDIR\XPlay.exe"
  CreateShortcut "$SMPROGRAMS\XPlay.lnk" "$INSTDIR\XPlay.exe"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\XPlay.lnk"
  Delete "$SMPROGRAMS\XPlay.lnk"
  RMDir /r "$INSTDIR"
SectionEnd
