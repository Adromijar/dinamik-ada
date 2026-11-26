# Dinamik Ada - sistem yardımcısı
# Windows medya oturumunu (GSMTC) ve sistem ses seviyesini okur,
# değişiklikleri stdout'a satır satır JSON olarak yazar.
# stdin'den komut alır: toggle | next | prev | vol <0..1> | mute
# Ayrıca monitörlerdeki tam ekran / büyütülmüş pencereleri bildirir.
param([int]$SelfPid = 0)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding $false

Add-Type -AssemblyName System.Runtime.WindowsRuntime

# ---------- Ses seviyesi (Core Audio COM) ----------
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IAudioEndpointVolume {
    int _RegisterControlChangeNotify(); int _UnregisterControlChangeNotify();
    int _GetChannelCount(); int _SetMasterVolumeLevel();
    int SetMasterVolumeLevelScalar(float level, ref Guid ctx);
    int _GetMasterVolumeLevel();
    int GetMasterVolumeLevelScalar(out float level);
    int _SetChannelVolumeLevel(); int _SetChannelVolumeLevelScalar();
    int _GetChannelVolumeLevel(); int _GetChannelVolumeLevelScalar();
    int SetMute([MarshalAs(UnmanagedType.Bool)] bool mute, ref Guid ctx);
    int GetMute([MarshalAs(UnmanagedType.Bool)] out bool mute);
}
[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IMMDevice {
    int Activate(ref Guid iid, int clsCtx, IntPtr p, [MarshalAs(UnmanagedType.IUnknown)] out object o);
}
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IMMDeviceEnumerator {
    int _EnumAudioEndpoints();
    int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice dev);
}
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom { }

public static class AdaVolume {
    static IAudioEndpointVolume ep;
    static DateTime fetched = DateTime.MinValue;
    static IAudioEndpointVolume Ep() {
        // Varsayılan cihaz değişebilir; birkaç saniyede bir yeniden al
        if (ep == null || (DateTime.UtcNow - fetched).TotalSeconds > 3) {
            var en = (IMMDeviceEnumerator)(new MMDeviceEnumeratorCom());
            IMMDevice dev;
            Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(0, 1, out dev));
            Guid iid = typeof(IAudioEndpointVolume).GUID;
            object o;
            Marshal.ThrowExceptionForHR(dev.Activate(ref iid, 23, IntPtr.Zero, out o));
            ep = (IAudioEndpointVolume)o;
            fetched = DateTime.UtcNow;
        }
        return ep;
    }
    public static void Reset() { ep = null; }
    public static float Level() { float v; Marshal.ThrowExceptionForHR(Ep().GetMasterVolumeLevelScalar(out v)); return v; }
    public static bool Muted() { bool m; Marshal.ThrowExceptionForHR(Ep().GetMute(out m)); return m; }
    public static void SetLevel(float v) { Guid g = Guid.Empty; Ep().SetMasterVolumeLevelScalar(Math.Max(0f, Math.Min(1f, v)), ref g); if (v > 0) { Ep().SetMute(false, ref g); } }
    public static void ToggleMute() { Guid g = Guid.Empty; Ep().SetMute(!Muted(), ref g); }
}

// Her monitörde tam ekran / büyütülmüş pencere olup olmadığını bulur
public static class AdaWin {
    delegate bool EnumWinProc(IntPtr h, IntPtr l);
    delegate bool EnumMonProc(IntPtr m, IntPtr dc, ref RECT r, IntPtr l);
    [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
    [StructLayout(LayoutKind.Sequential)] struct MONITORINFO { public int cbSize; public RECT rcMonitor, rcWork; public uint dwFlags; }
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumWinProc cb, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumDisplayMonitors(IntPtr dc, IntPtr clip, EnumMonProc cb, IntPtr l);
    [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO mi);
    [DllImport("user32.dll")] static extern IntPtr MonitorFromWindow(IntPtr h, uint flags);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsZoomed(IntPtr h);
    [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint cmd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out int pid);
    [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr v);
    [DllImport("user32.dll")] static extern bool SetProcessDPIAware();
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int size);

    // ---- Olay tabanlı izleme (yoklama yerine) ----
    delegate void WinEventProc(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time);
    [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam, lParam; public uint time; public int x, y; }
    [DllImport("user32.dll")] static extern IntPtr SetWinEventHook(uint evMin, uint evMax, IntPtr mod, WinEventProc cb, uint pid, uint tid, uint flags);
    [DllImport("user32.dll")] static extern int GetMessage(out MSG m, IntPtr h, uint min, uint max);
    [DllImport("user32.dll")] static extern bool TranslateMessage(ref MSG m);
    [DllImport("user32.dll")] static extern IntPtr DispatchMessage(ref MSG m);
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint flags);

    static WinEventProc hookProc;                 // GC toplamasın diye statik
    static System.Threading.Timer debounce, fallback;
    static readonly object scanLock = new object();
    static string last = "";

    static void ScanAndEmit() {
        lock (scanLock) {
            string s;
            try { s = Scan(); } catch { return; }
            if (s == last) return;
            last = s;
            Console.Out.WriteLine("{\"type\":\"monitors\",\"list\":" + s + "}");
            Console.Out.Flush();
        }
    }

    static void OnEvent(IntPtr hook, uint ev, IntPtr hwnd, int idObject, int idChild, uint thread, uint time) {
        if (idObject != 0 || idChild != 0 || hwnd == IntPtr.Zero) return;      // yalnızca pencerenin kendisi
        if (ev == 0x800B && GetAncestor(hwnd, 2) != hwnd) return;                 // konum değişimi: yalnızca üst düzey pencereler
        // Olay yağmurunu tek taramada birleştir (40 ms)
        debounce.Change(40, System.Threading.Timeout.Infinite);
    }

    public static void StartWatcher() {
        debounce = new System.Threading.Timer(_ => ScanAndEmit(), null, System.Threading.Timeout.Infinite, System.Threading.Timeout.Infinite);
        // Kaçan olaylara karşı seyrek yedek tarama
        fallback = new System.Threading.Timer(_ => ScanAndEmit(), null, 0, 4000);
        var t = new System.Threading.Thread(() => {
            hookProc = OnEvent;
            uint[,] ranges = {
                { 0x0003, 0x0003 },   // ön plan değişti
                { 0x000B, 0x000B },   // taşıma/boyutlandırma bitti
                { 0x0016, 0x0017 },   // küçültme başladı/bitti
                { 0x8001, 0x8003 },   // yok edildi / gösterildi / gizlendi
                { 0x800B, 0x800B },   // konum/boyut değişti (büyütme, tam ekran)
                { 0x8017, 0x8018 },   // gizlendi/göründü (sanal masaüstü, UWP)
            };
            for (int i = 0; i < ranges.GetLength(0); i++)
                SetWinEventHook(ranges[i, 0], ranges[i, 1], IntPtr.Zero, hookProc, 0, 0, 0x0002 /* kendi sürecini atla */);
            MSG m;
            while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) { TranslateMessage(ref m); DispatchMessage(ref m); }
        });
        t.IsBackground = true;
        t.Start();
    }

    public static int SelfPid = 0;
    static readonly string[] IgnoreClass = { "Progman", "WorkerW", "Shell_TrayWnd", "Shell_SecondaryTrayWnd", "Windows.UI.Core.CoreWindow", "XamlExplorerHostIslandWindow", "TopLevelWindowForOverflowXamlIsland" };

    public static void InitDpi() {
        // Fiziksel piksel koordinatları için DPI farkındalığı (Per-Monitor v2)
        try { if (SetProcessDpiAwarenessContext(new IntPtr(-4))) return; } catch { }
        try { SetProcessDPIAware(); } catch { }
    }

    static string Esc(string s) {
        var b = new System.Text.StringBuilder();
        foreach (char c in s) {
            if (c == '"' || c == '\\') { b.Append('\\').Append(c); }
            else if (c < 32) { b.Append(' '); }
            else b.Append(c);
        }
        return b.ToString();
    }

    public static string Scan() {
        var mons = new System.Collections.Generic.List<IntPtr>();
        var info = new System.Collections.Generic.Dictionary<IntPtr, MONITORINFO>();
        var busy = new System.Collections.Generic.Dictionary<IntPtr, string>();   // "fullscreen" | "maximized"
        var who = new System.Collections.Generic.Dictionary<IntPtr, string>();
        EnumDisplayMonitors(IntPtr.Zero, IntPtr.Zero, (IntPtr m, IntPtr dc, ref RECT r, IntPtr l) => {
            var mi = new MONITORINFO(); mi.cbSize = Marshal.SizeOf(typeof(MONITORINFO));
            if (GetMonitorInfo(m, ref mi)) { mons.Add(m); info[m] = mi; }
            return true;
        }, IntPtr.Zero);

        EnumWindows((h, l) => {
            if (!IsWindowVisible(h) || IsIconic(h)) return true;
            if (GetWindow(h, 4) != IntPtr.Zero) return true;              // sahipli (açılır) pencereler
            int cloaked; if (DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
            int ex = GetWindowLong(h, -20);
            if ((ex & 0x80) != 0) return true;                             // WS_EX_TOOLWINDOW
            if ((ex & 0x20) != 0 && (ex & 0x80000) != 0) return true;      // tıklama geçirgen katmanlı (overlay)
            int pid; GetWindowThreadProcessId(h, out pid);
            if (pid == SelfPid) return true;
            var cls = new System.Text.StringBuilder(256); GetClassName(h, cls, 256);
            if (Array.IndexOf(IgnoreClass, cls.ToString()) >= 0) return true;
            RECT wr; if (!GetWindowRect(h, out wr)) return true;
            if (wr.R - wr.L < 50 || wr.B - wr.T < 50) return true;
            IntPtr mon = MonitorFromWindow(h, 2);
            if (!info.ContainsKey(mon)) return true;
            var mr = info[mon].rcMonitor;
            string kind = null;
            if (wr.L <= mr.L && wr.T <= mr.T && wr.R >= mr.R && wr.B >= mr.B) kind = "fullscreen";
            else if (IsZoomed(h)) kind = "maximized";
            if (kind == null) return true;
            string prev;
            if (!busy.TryGetValue(mon, out prev) || (prev == "maximized" && kind == "fullscreen")) {
                busy[mon] = kind;
                var t = new System.Text.StringBuilder(128); GetWindowText(h, t, 128);
                who[mon] = t.ToString() + " [" + cls + "]";
            }
            return true;
        }, IntPtr.Zero);

        var sb = new System.Text.StringBuilder("[");
        for (int i = 0; i < mons.Count; i++) {
            var m = mons[i]; var r = info[m].rcMonitor;
            string k; busy.TryGetValue(m, out k);
            string w; who.TryGetValue(m, out w);
            if (i > 0) sb.Append(',');
            sb.AppendFormat("{{\"x\":{0},\"y\":{1},\"w\":{2},\"h\":{3},\"primary\":{4},\"busy\":\"{5}\",\"by\":\"{6}\"}}",
                r.L, r.T, r.R - r.L, r.B - r.T, (info[m].dwFlags & 1) != 0 ? "true" : "false", k ?? "", Esc(w ?? ""));
        }
        return sb.Append(']').ToString();
    }
}

// stdin'i arka plan iş parçacığında okur (PowerShell 5.1'de async okuma bloklar)
public static class AdaInput {
    static readonly System.Collections.Concurrent.ConcurrentQueue<string> q = new System.Collections.Concurrent.ConcurrentQueue<string>();
    public static volatile bool Closed = false;
    public static void Start() {
        var t = new System.Threading.Thread(() => {
            try {
                var r = new System.IO.StreamReader(Console.OpenStandardInput(), new System.Text.UTF8Encoding(false));
                string line;
                while ((line = r.ReadLine()) != null) q.Enqueue(line);
            } catch { }
            Closed = true;
        });
        t.IsBackground = true;
        t.Start();
    }
    public static string Next() { string s; return q.TryDequeue(out s) ? s : null; }
}
'@

# ---------- WinRT async yardımcıları ----------
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and
    $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await($op, [Type]$resultType) {
    $task = $asTaskGeneric.MakeGenericMethod($resultType).Invoke($null, @($op))
    $task.Wait(-1) | Out-Null
    $task.Result
}

[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IInputStream, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
[Windows.Storage.Streams.IContentTypeProvider, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null

$mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) `
    ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])

function Emit($obj) {
    [Console]::Out.WriteLine(($obj | ConvertTo-Json -Compress -Depth 4))
    [Console]::Out.Flush()
}

# PowerShell WinRT akış nesnelerini arayüz türlerine dönüştüremiyor;
# bu yüzden metotları yansıma (reflection) ile çağırıyoruz.
$asStreamForRead = [System.IO.WindowsRuntimeStreamExtensions].GetMethod('AsStreamForRead', [Type[]]@([Windows.Storage.Streams.IInputStream]))
$contentTypeProp = [Windows.Storage.Streams.IContentTypeProvider].GetProperty('ContentType')

function Get-ArtDataUrl($props) {
    if ($null -eq $props.Thumbnail) { return $null }
    $ras = Await ($props.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    $stream = $asStreamForRead.Invoke($null, @($ras))
    $ms = New-Object System.IO.MemoryStream
    $stream.CopyTo($ms)
    $stream.Dispose()
    if ($ms.Length -eq 0) { return $null }
    $ct = $null
    try { $ct = $contentTypeProp.GetValue($ras) } catch { }
    if (-not $ct) { $ct = 'image/png' }
    return "data:$ct;base64," + [Convert]::ToBase64String($ms.ToArray())
}

# Birden çok oturum varsa (Chrome + Spotify gibi) çalanı tercih et
$script:chosenId = $null
function Get-Session {
    $sessions = @($mgr.GetSessions())
    if ($sessions.Count -eq 0) { $script:chosenId = $null; return $null }
    $playing = @($sessions | Where-Object { $_.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing' })
    if ($playing.Count -gt 0) {
        # Zaten seçili olan hâlâ çalıyorsa ona sadık kal (iki sekme arasında zıplamasın)
        $keep = $playing | Where-Object { $_.SourceAppUserModelId -eq $script:chosenId } | Select-Object -First 1
        $s = if ($keep) { $keep } else { $playing[0] }
    } else {
        $s = $sessions | Where-Object { $_.SourceAppUserModelId -eq $script:chosenId } | Select-Object -First 1
        if (-not $s) { $s = $mgr.GetCurrentSession() }
        if (-not $s) { $s = $sessions[0] }
    }
    $script:chosenId = $s.SourceAppUserModelId
    return $s
}

function Invoke-Command-Line([string]$line) {
    $line = $line.Trim()
    $s = Get-Session
    switch -Regex ($line) {
        '^toggle$' { if ($s) { Await ($s.TryTogglePlayPauseAsync()) ([bool]) | Out-Null } }
        '^next$'   { if ($s) { Await ($s.TrySkipNextAsync()) ([bool]) | Out-Null } }
        '^prev$'   { if ($s) { Await ($s.TrySkipPreviousAsync()) ([bool]) | Out-Null } }
        '^mute$'   { [AdaVolume]::ToggleMute(); $script:forceMedia = $true }
        '^net$'    {
            # Varsayılan ağ geçidi olan (gerçek internete çıkan) bağdaştırıcıların toplam bayt sayacı
            $rx = [long]0; $tx = [long]0
            foreach ($n in [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces()) {
                if ($n.OperationalStatus -ne 'Up' -or $n.NetworkInterfaceType -eq 'Loopback') { continue }
                if ($n.GetIPProperties().GatewayAddresses.Count -eq 0) { continue }
                $st = $n.GetIPStatistics(); $rx += $st.BytesReceived; $tx += $st.BytesSent
            }
            [Console]::Out.WriteLine('{"type":"net","rx":' + $rx + ',"tx":' + $tx + '}'); [Console]::Out.Flush()
            return
        }
        '^vol (.+)$' { [AdaVolume]::SetLevel([float]::Parse($Matches[1], [Globalization.CultureInfo]::InvariantCulture)) }
    }
    $script:forceMedia = $true
}

[AdaInput]::Start()
[AdaWin]::InitDpi()
[AdaWin]::SelfPid = $SelfPid
[AdaWin]::StartWatcher()
$lastMedia = ''; $lastVol = ''; $lastArtKey = $null
$tick = 0; $forceMedia = $true

Emit @{ type = 'ready' }

while ($true) {
    # --- komutlar ---
    while ($null -ne ($line = [AdaInput]::Next())) {
        try { Invoke-Command-Line $line } catch { Emit @{ type = 'error'; where = 'command'; message = "$_" } }
    }
    if ([AdaInput]::Closed) { exit 0 }   # Electron kapandı

    # --- ses ---
    try {
        $v = @{ type = 'volume'; level = [math]::Round([AdaVolume]::Level(), 3); muted = [AdaVolume]::Muted() }
        $key = "$($v.level)|$($v.muted)"
        if ($key -ne $lastVol) { $lastVol = $key; Emit $v }
    } catch { [AdaVolume]::Reset() }

    # --- medya (yaklaşık her 1 sn; komut sonrası hemen) ---
    if ($forceMedia -or ($tick % 5 -eq 0)) {
        $forceMedia = $false
        try {
            $s = Get-Session
            if ($null -eq $s) {
                $m = @{ type = 'media'; active = $false }
            } else {
                $props = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
                $pb = $s.GetPlaybackInfo()
                $tl = $s.GetTimelineProperties()
                $m = @{
                    type      = 'media'; active = $true
                    app       = $s.SourceAppUserModelId
                    title     = $props.Title; artist = $props.Artist; album = $props.AlbumTitle
                    status    = $pb.PlaybackStatus.ToString()
                    canNext   = $pb.Controls.IsNextEnabled; canPrev = $pb.Controls.IsPreviousEnabled
                    position  = [math]::Round($tl.Position.TotalSeconds, 1)
                    duration  = [math]::Round(($tl.EndTime - $tl.StartTime).TotalSeconds, 1)
                    updatedAt = $tl.LastUpdatedTime.ToUnixTimeMilliseconds()
                }
                $artKey = "$($s.SourceAppUserModelId)|$($props.Title)|$($props.Artist)"
                if ($artKey -ne $lastArtKey) {
                    $lastArtKey = $artKey
                    $art = $null
                    try { $art = Get-ArtDataUrl $props } catch { }
                    Emit @{ type = 'art'; key = $artKey; data = $art }
                }
            }
            $json = $m | ConvertTo-Json -Compress
            if ($json -ne $lastMedia) {
                $lastMedia = $json
                if (-not $m.active) { $lastArtKey = $null }
                [Console]::Out.WriteLine($json); [Console]::Out.Flush()
            }
        } catch { Emit @{ type = 'error'; where = 'media'; message = "$_" } }
    }

    # Monitör taraması AdaWin olay izleyicisinde (ayrı iş parçacığı) yapılıyor.

    $tick++
    Start-Sleep -Milliseconds 200
}
