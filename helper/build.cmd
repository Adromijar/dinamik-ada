@echo off
rem Yardımcıyı Windows ile gelen .NET Framework derleyicisiyle derler (ek kurulum gerekmez)
set FW=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319
set WM=%WINDIR%\System32\WinMetadata
"%FW%\csc.exe" /nologo /target:exe /platform:x64 /optimize+ /out:"%~dp0ada-helper.exe" ^
  /r:"%WM%\Windows.Foundation.winmd" /r:"%WM%\Windows.Media.winmd" /r:"%WM%\Windows.Storage.winmd" /r:"%WM%\Windows.UI.winmd" /r:"%WM%\Windows.Graphics.winmd" /r:"%WM%\Windows.Globalization.winmd" /r:"%WM%\Windows.Devices.winmd" /r:"%WM%\Windows.Networking.winmd" /r:"%WM%\Windows.Security.winmd" /r:"%FW%\System.Numerics.Vectors.dll" /r:"%FW%\System.Numerics.dll" ^
  /r:"%FW%\System.Runtime.WindowsRuntime.dll" /r:"%FW%\System.Runtime.dll" /r:"%FW%\System.Threading.Tasks.dll" ^
  /r:"%FW%\System.Runtime.InteropServices.WindowsRuntime.dll" "%~dp0ada-helper.cs" "%~dp0ada-fps.cs"
