// Dinamik Ada yardımcısı (derlenmiş): medya, ses, monitör algılama, ağ sayaçları.
// stdout'a satır satır JSON yazar, stdin'den komut alır: toggle | next | prev | vol <0..1> | mute | net | trim <pid...>
// Derleme: npm run build:helper  (Windows'taki .NET Framework csc.exe ile)
using System.IO;
using System.Threading;
using Windows.Foundation;
using Windows.Media.Control;
using Windows.Storage.Streams;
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
    int OpenPropertyStore(int access, out IPropertyStore store);
    int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
}
[Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IMMDeviceCollection {
    int GetCount(out uint n);
    int Item(uint i, out IMMDevice dev);
}
[Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IPropertyStore {
    int GetCount(out uint n);
    int GetAt(uint i, out PropKey k);
    int GetValue(ref PropKey k, out PropVariant v);
}
[StructLayout(LayoutKind.Sequential)] struct PropKey { public Guid fmt; public int pid; }
[StructLayout(LayoutKind.Sequential)] struct PropVariant { public ushort vt, r1, r2, r3; public IntPtr p, p2; }
[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IMMDeviceEnumerator {
    int EnumAudioEndpoints(int flow, int stateMask, out IMMDeviceCollection devs);
    int GetDefaultAudioEndpoint(int flow, int role, out IMMDevice dev);
}
[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")] class MMDeviceEnumeratorCom { }
// Varsayılan ses cihazını değiştirmek için Windows'un (belgelenmemiş ama Win7'den beri sabit) arayüzü
[Guid("F8679F50-850A-41CF-9C72-430F290290C8"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IPolicyConfig {
    int _a(); int _b(); int _c(); int _d(); int _e(); int _f(); int _g(); int _h(); int _i(); int _j();
    int SetDefaultEndpoint([MarshalAs(UnmanagedType.LPWStr)] string id, int role);
}
[ComImport, Guid("870AF99C-171D-4F9E-AF0D-E63DF40C2BC9")] class PolicyConfigCom { }

public static class AdaVolume {
    static IAudioEndpointVolume ep, mic;
    static DateTime fetched = DateTime.MinValue, micFetched = DateTime.MinValue;
    static IAudioEndpointVolume Open(int flow) {
        var en = (IMMDeviceEnumerator)(new MMDeviceEnumeratorCom());
        IMMDevice dev;
        Marshal.ThrowExceptionForHR(en.GetDefaultAudioEndpoint(flow, 1, out dev));
        Guid iid = typeof(IAudioEndpointVolume).GUID;
        object o;
        Marshal.ThrowExceptionForHR(dev.Activate(ref iid, 23, IntPtr.Zero, out o));
        return (IAudioEndpointVolume)o;
    }
    static IAudioEndpointVolume Ep() {
        // Varsayılan cihaz değişebilir; birkaç saniyede bir yeniden al
        if (ep == null || (DateTime.UtcNow - fetched).TotalSeconds > 3) { ep = Open(0); fetched = DateTime.UtcNow; }
        return ep;
    }
    static IAudioEndpointVolume Mic() {
        if (mic == null || (DateTime.UtcNow - micFetched).TotalSeconds > 3) { mic = Open(1); micFetched = DateTime.UtcNow; }
        return mic;
    }
    // null = mikrofon yok
    public static bool? MicMuted() { try { bool m; Marshal.ThrowExceptionForHR(Mic().GetMute(out m)); return m; } catch { mic = null; return null; } }
    public static void ToggleMic() { var m = MicMuted(); if (m == null) return; Guid g = Guid.Empty; Mic().SetMute(!m.Value, ref g); }

    static readonly PropKey FriendlyName = new PropKey { fmt = new Guid("A45C254E-DF1C-4EFD-8020-67D146A850E0"), pid = 14 };
    [DllImport("ole32.dll")] static extern int PropVariantClear(ref PropVariant v);
    // Etkin çıkış cihazları: [{id, name, def}]
    public static string OutputsJson() {
        var en = (IMMDeviceEnumerator)(new MMDeviceEnumeratorCom());
        string defId = null;
        IMMDevice d0; if (en.GetDefaultAudioEndpoint(0, 1, out d0) == 0) d0.GetId(out defId);
        IMMDeviceCollection devs; Marshal.ThrowExceptionForHR(en.EnumAudioEndpoints(0, 1 /* ACTIVE */, out devs));
        uint n; devs.GetCount(out n);
        var sb = new System.Text.StringBuilder("[");
        for (uint i = 0; i < n; i++) {
            IMMDevice d; if (devs.Item(i, out d) != 0) continue;
            string id; d.GetId(out id);
            string name = id;
            IPropertyStore ps;
            if (d.OpenPropertyStore(0, out ps) == 0) {
                var k = FriendlyName; PropVariant v;
                if (ps.GetValue(ref k, out v) == 0) { if (v.vt == 31) name = Marshal.PtrToStringUni(v.p); PropVariantClear(ref v); }
            }
            if (sb.Length > 1) sb.Append(',');
            sb.Append("{\"id\":").Append(Program.J(id)).Append(",\"name\":").Append(Program.J(name)).Append(",\"def\":").Append(id == defId ? "true" : "false").Append('}');
        }
        return sb.Append(']').ToString();
    }
    public static void SetDefaultOutput(string id) {
        var pc = (IPolicyConfig)(new PolicyConfigCom());
        for (int role = 0; role < 3; role++) pc.SetDefaultEndpoint(id, role); // konsol, multimedya, iletişim
        ep = null;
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

// Adanın arkasındaki gerçek cam: Windows.UI.Composition HostBackdropBrush + yuvarlak kırpma.
// Electron'un akriliği odak dışındayken griye düşüyor, eski SetWindowCompositionAttribute ise
// köşe yuvarlatmayı desteklemiyordu; Composition ile istenen yarıçapta (hap / çentik) kırpılır.
[ComImport, Guid("29E691FA-4567-4DCA-B319-D0F207EB6807"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface ICompositorDesktopInterop {
    void CreateDesktopWindowTarget(IntPtr hwnd, [MarshalAs(UnmanagedType.Bool)] bool topmost, [MarshalAs(UnmanagedType.IInspectable)] out object target);
}

public static class AdaGlass {
    delegate IntPtr WndProc(IntPtr h, uint m, IntPtr w, IntPtr l);
    [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
    struct WNDCLASS { public uint style; public WndProc proc; public int cls, wnd; public IntPtr inst, icon, cursor, bg; public string menu, name; }
    [StructLayout(LayoutKind.Sequential)] struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam, lParam; public uint time; public int x, y; }
    [StructLayout(LayoutKind.Sequential)] struct DQOptions { public int dwSize, threadType, apartmentType; }
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern ushort RegisterClassW(ref WNDCLASS c);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr CreateWindowExW(int ex, string cls, string title, uint style, int x, int y, int w, int h, IntPtr parent, IntPtr menu, IntPtr inst, IntPtr p);
    [DllImport("user32.dll")] static extern IntPtr DefWindowProcW(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern int GetMessage(out MSG m, IntPtr h, uint min, uint max);
    [DllImport("user32.dll")] static extern IntPtr DispatchMessage(ref MSG m);
    [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
    [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr after, int x, int y, int w, int hh, uint f);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
    [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr h, int a, ref int v, int s);
    [DllImport("CoreMessaging.dll")] static extern int CreateDispatcherQueueController(DQOptions o, [MarshalAs(UnmanagedType.IUnknown)] out object ctrl);

    const uint WM_APP = 0x8000;
    static WndProc proc; static IntPtr hwnd = IntPtr.Zero;
    static object dq; static Windows.UI.Composition.Compositor comp; static Windows.UI.Composition.CompositionTarget target;
    static Windows.UI.Composition.ContainerVisual root; static Windows.UI.Composition.SpriteVisual sprite;
    static Windows.UI.Composition.CompositionRoundedRectangleGeometry geo;
    static volatile string pending;

    static void Create() {
        var ready = new ManualResetEvent(false);
        var t = new Thread(() => {
            // Composition bir DispatcherQueue ister (Win32 süreçte kendimiz kurarız)
            CreateDispatcherQueueController(new DQOptions { dwSize = 12, threadType = 2 /* CURRENT */, apartmentType = 2 /* STA */ }, out dq);
            proc = Proc;
            var wc = new WNDCLASS { proc = proc, name = "AdaGlass" };
            RegisterClassW(ref wc);
            // POPUP; NOACTIVATE | TOOLWINDOW | TRANSPARENT (tıklamalar geçer) | TOPMOST | NOREDIRECTIONBITMAP
            hwnd = CreateWindowExW(0x08000000 | 0x80 | 0x20 | 0x8 | 0x00200000, "AdaGlass", "", 0x80000000, 0, 0, 1, 1, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, IntPtr.Zero);
            int on = 1; DwmSetWindowAttribute(hwnd, 17 /* DWMWA_USE_HOSTBACKDROPBRUSH */, ref on, 4);
            comp = new Windows.UI.Composition.Compositor();
            object tgt; ((ICompositorDesktopInterop)(object)comp).CreateDesktopWindowTarget(hwnd, false, out tgt);
            target = (Windows.UI.Composition.CompositionTarget)tgt;
            root = comp.CreateContainerVisual();
            sprite = comp.CreateSpriteVisual();
            sprite.Brush = comp.CreateHostBackdropBrush();
            root.Children.InsertAtTop(sprite);
            geo = comp.CreateRoundedRectangleGeometry();
            root.Clip = comp.CreateGeometricClip(geo);
            target.Root = root;
            ready.Set();
            MSG m; while (GetMessage(out m, IntPtr.Zero, 0, 0) > 0) DispatchMessage(ref m);
        });
        t.IsBackground = true; t.SetApartmentState(ApartmentState.STA); t.Start();
        ready.WaitOne();
    }

    // Composition nesneleri yalnızca kendi iş parçacığında değiştirilir: stdin → PostMessage → burası
    static IntPtr Proc(IntPtr h, uint msg, IntPtr w, IntPtr l) {
        if (msg == WM_APP) {
            try { Apply(pending); } catch (Exception e) { Program.Emit("{\"type\":\"error\",\"where\":\"glass\",\"message\":" + Program.J(e.Message) + "}"); }
            return IntPtr.Zero;
        }
        return DefWindowProcW(h, msg, w, l);
    }

    static void Apply(string line) {
        var a = (line ?? "").Split(' ');
        if (a.Length < 6) { ShowWindow(hwnd, 0); return; }
        int x = int.Parse(a[2]), y = int.Parse(a[3]), w = int.Parse(a[4]), hh = int.Parse(a[5]);
        float r = a.Length > 6 ? float.Parse(a[6], System.Globalization.CultureInfo.InvariantCulture) : 0;
        bool notch = a.Length > 7 && a[7] == "1";
        // Cam saydamlığı: bulanık katman şeffaflaştıkça arkadaki net görüntü görünür
        sprite.Opacity = a.Length > 8 ? Math.Max(0.1f, Math.Min(1f, float.Parse(a[8], System.Globalization.CultureInfo.InvariantCulture))) : 1f;
        sprite.Size = new System.Numerics.Vector2(w, hh);
        root.Size = sprite.Size;
        geo.CornerRadius = new System.Numerics.Vector2(r, r);
        // Çentik: üst köşeler düz — yuvarlak dikdörtgeni yarıçap kadar yukarı taşırıp pencere kenarıyla kes
        geo.Offset = new System.Numerics.Vector2(0, notch ? -r : 0);
        geo.Size = new System.Numerics.Vector2(w, notch ? hh + r : hh);
        // Adanın hemen altına yerleştir: üstünde ada, altında diğer her şey
        SetWindowPos(hwnd, new IntPtr(long.Parse(a[1])), x, y, w, hh, 0x0010 | 0x0040);
    }

    // "glass off"  |  "glass <adaHwnd> x y w h <yarıçap> <çentik 0|1> <opaklık 0..1>" (fiziksel piksel)
    public static void Command(string line) {
        if (line.Split(' ').Length < 6 && hwnd == IntPtr.Zero) return;
        if (hwnd == IntPtr.Zero) Create();
        pending = line;
        PostMessage(hwnd, WM_APP, IntPtr.Zero, IntPtr.Zero);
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
                while ((line = r.ReadLine()) != null) {
                    // Cam komutları animasyonu takip etmeli: 200 ms'lik döngüyü beklemeden hemen uygula
                    if (line.StartsWith("glass")) { try { AdaGlass.Command(line); } catch { } }
                    else q.Enqueue(line);
                }
            } catch { }
            Closed = true;
        });
        t.IsBackground = true;
        t.Start();
    }
    public static string Next() { string s; return q.TryDequeue(out s) ? s : null; }
}

// ---------- Ana program: medya (GSMTC), ses, ağ, bellek boşaltma, stdin komutları ----------
public static class Program {
    static GlobalSystemMediaTransportControlsSessionManager mgr;
    static string chosenId, lastMedia = "", lastVol = "", lastArtKey;
    static volatile bool forceMedia = true;

    // WinRT işlemini bekle (System.Runtime.WindowsRuntime'ın AsTask'ı tek parça Windows.winmd istiyor)
    static T Await<T>(IAsyncOperation<T> op) {
        using (var done = new ManualResetEvent(false)) {
            op.Completed = (a, st) => done.Set();
            if (!done.WaitOne(5000)) throw new TimeoutException("WinRT zaman aşımı");
        }
        if (op.Status != AsyncStatus.Completed) throw op.ErrorCode ?? new Exception("WinRT: " + op.Status);
        return op.GetResults();
    }

    public static string J(string s) {
        if (s == null) return "null";
        var b = new System.Text.StringBuilder("\"");
        foreach (char c in s) {
            if (c == '"' || c == '\\') b.Append('\\').Append(c);
            else if (c < 32) b.AppendFormat("\\u{0:x4}", (int)c);
            else b.Append(c);
        }
        return b.Append('"').ToString();
    }
    static string N(double d) { return d.ToString("0.###", System.Globalization.CultureInfo.InvariantCulture); }
    public static void Emit(string json) { lock (Console.Out) { Console.Out.WriteLine(json); Console.Out.Flush(); } }

    static GlobalSystemMediaTransportControlsSession GetSession() {
        var sessions = mgr.GetSessions();
        if (sessions.Count == 0) { chosenId = null; return null; }
        GlobalSystemMediaTransportControlsSession pick = null, keep = null;
        foreach (var s in sessions) {
            if (s.GetPlaybackInfo().PlaybackStatus != GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing) continue;
            if (pick == null) pick = s;
            if (s.SourceAppUserModelId == chosenId) keep = s; // çalan sekme değişmesin
        }
        if (keep != null) pick = keep;
        if (pick == null) {
            foreach (var s in sessions) if (s.SourceAppUserModelId == chosenId) pick = s;
            if (pick == null) pick = mgr.GetCurrentSession() ?? sessions[0];
        }
        chosenId = pick.SourceAppUserModelId;
        return pick;
    }

    static string ArtDataUrl(GlobalSystemMediaTransportControlsSessionMediaProperties p) {
        if (p.Thumbnail == null) return null;
        var ras = Await(p.Thumbnail.OpenReadAsync());
        if (ras.Size == 0 || ras.Size > 8 * 1024 * 1024) return null;
        using (var reader = new DataReader(ras)) {
            uint n = Await(reader.LoadAsync((uint)ras.Size));
            var bytes = new byte[n];
            reader.ReadBytes(bytes);
            return "data:" + (string.IsNullOrEmpty(ras.ContentType) ? "image/png" : ras.ContentType) + ";base64," + Convert.ToBase64String(bytes);
        }
    }

    static void PollMedia() {
        var s = GetSession();
        string json;
        if (s == null) { json = "{\"type\":\"media\",\"active\":false}"; lastArtKey = null; }
        else {
            var p = Await(s.TryGetMediaPropertiesAsync());
            var pb = s.GetPlaybackInfo();
            var tl = s.GetTimelineProperties();
            string artKey = s.SourceAppUserModelId + "|" + p.Title + "|" + p.Artist;
            if (artKey != lastArtKey) {
                lastArtKey = artKey;
                string art = null;
                try { art = ArtDataUrl(p); } catch { }
                Emit("{\"type\":\"art\",\"key\":" + J(artKey) + ",\"data\":" + J(art) + "}");
            }
            json = "{\"type\":\"media\",\"active\":true,\"app\":" + J(s.SourceAppUserModelId) + ",\"title\":" + J(p.Title) + ",\"artist\":" + J(p.Artist) +
                ",\"album\":" + J(p.AlbumTitle) + ",\"status\":" + J(pb.PlaybackStatus.ToString()) +
                ",\"canNext\":" + (pb.Controls.IsNextEnabled ? "true" : "false") + ",\"canPrev\":" + (pb.Controls.IsPreviousEnabled ? "true" : "false") +
                ",\"position\":" + N(tl.Position.TotalSeconds) + ",\"duration\":" + N((tl.EndTime - tl.StartTime).TotalSeconds) +
                ",\"updatedAt\":" + tl.LastUpdatedTime.ToUnixTimeMilliseconds() + "}";
        }
        if (json != lastMedia) { lastMedia = json; Emit(json); }
    }

    static void PollVolume() {
        try {
            string v = N(Math.Round(AdaVolume.Level(), 3)) + "|" + AdaVolume.Muted();
            if (v == lastVol) return;
            lastVol = v;
            Emit("{\"type\":\"volume\",\"level\":" + N(Math.Round(AdaVolume.Level(), 3)) + ",\"muted\":" + (AdaVolume.Muted() ? "true" : "false") + "}");
        } catch { AdaVolume.Reset(); }
    }

    static string lastMic = "";
    static void PollMic() {
        var m = AdaVolume.MicMuted();
        string s = m == null ? "none" : m.Value ? "muted" : "on";
        if (s == lastMic) return;
        lastMic = s;
        Emit("{\"type\":\"mic\",\"has\":" + (m != null ? "true" : "false") + ",\"muted\":" + (m == true ? "true" : "false") + "}");
    }

    [DllImport("powrprof.dll")] static extern bool SetSuspendState(bool hibernate, bool force, bool wakeupEventsDisabled);

    // Windows'un yerleşik OCR'ı; dil paketi yoksa İngilizce dener
    static void Ocr(string path) {
        string text = null, err = null;
        try {
            var file = Await(Windows.Storage.StorageFile.GetFileFromPathAsync(path));
            var stream = Await(file.OpenAsync(Windows.Storage.FileAccessMode.Read));
            var dec = Await(Windows.Graphics.Imaging.BitmapDecoder.CreateAsync(stream));
            var bmp = Await(dec.GetSoftwareBitmapAsync());
            var eng = Windows.Media.Ocr.OcrEngine.TryCreateFromUserProfileLanguages()
                ?? Windows.Media.Ocr.OcrEngine.TryCreateFromLanguage(new Windows.Globalization.Language("en-US"));
            if (eng == null) err = "Windows'ta OCR dili yüklü değil";
            else {
                var res = Await(eng.RecognizeAsync(bmp));
                var sb = new System.Text.StringBuilder();
                foreach (var l in res.Lines) { if (sb.Length > 0) sb.Append('\n'); sb.Append(l.Text); }
                text = sb.ToString();
            }
            stream.Dispose();
        } catch (Exception e) { err = e.Message; }
        Emit("{\"type\":\"ocr\",\"text\":" + J(text) + ",\"error\":" + J(err) + "}");
    }

    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("psapi.dll")] static extern bool EmptyWorkingSet(IntPtr h);

    static void Command(string line) {
        line = line.Trim();
        if (line == "net") {
            long rx = 0, tx = 0;
            foreach (var n in System.Net.NetworkInformation.NetworkInterface.GetAllNetworkInterfaces()) {
                if (n.OperationalStatus != System.Net.NetworkInformation.OperationalStatus.Up || n.NetworkInterfaceType == System.Net.NetworkInformation.NetworkInterfaceType.Loopback) continue;
                if (n.GetIPProperties().GatewayAddresses.Count == 0) continue; // yalnızca internete çıkan bağdaştırıcılar
                var st = n.GetIPStatistics(); rx += st.BytesReceived; tx += st.BytesSent;
            }
            Emit("{\"type\":\"net\",\"rx\":" + rx + ",\"tx\":" + tx + "}");
            return;
        }
        if (line.StartsWith("trim")) {
            // Boştayken çalışma kümesini boşalt (Görev Yöneticisi'ndeki bellek düşer; gerekince sayfalar geri gelir)
            foreach (var part in line.Substring(4).Split(new[] { ' ', ',' }, StringSplitOptions.RemoveEmptyEntries)) {
                int pid; if (!int.TryParse(part, out pid)) continue;
                IntPtr h = OpenProcess(0x0100 | 0x0400, false, pid); // SET_QUOTA | QUERY_INFORMATION
                if (h != IntPtr.Zero) { EmptyWorkingSet(h); CloseHandle(h); }
            }
            GC.Collect();
            EmptyWorkingSet(System.Diagnostics.Process.GetCurrentProcess().Handle);
            return;
        }
        if (line == "mute") { AdaVolume.ToggleMute(); forceMedia = true; return; }
        if (line == "micmute") { AdaVolume.ToggleMic(); PollMic(); return; }
        if (line == "outs") { Emit("{\"type\":\"outputs\",\"list\":" + AdaVolume.OutputsJson() + "}"); return; }
        if (line.StartsWith("out ")) {
            AdaVolume.SetDefaultOutput(line.Substring(4));
            Emit("{\"type\":\"outputs\",\"list\":" + AdaVolume.OutputsJson() + "}");
            return;
        }
        if (line == "sleep") { SetSuspendState(false, false, false); return; }
        if (line.StartsWith("ocr ")) { Ocr(line.Substring(4)); return; }
        if (line.StartsWith("vol ")) {
            float v; if (float.TryParse(line.Substring(4), System.Globalization.NumberStyles.Float, System.Globalization.CultureInfo.InvariantCulture, out v)) AdaVolume.SetLevel(v);
            return;
        }
        var s = GetSession();
        if (s != null) {
            if (line == "toggle") Await(s.TryTogglePlayPauseAsync());
            else if (line == "next") Await(s.TrySkipNextAsync());
            else if (line == "prev") Await(s.TrySkipPreviousAsync());
        }
        forceMedia = true;
    }

    public static int Main(string[] args) {
        Console.OutputEncoding = new System.Text.UTF8Encoding(false);
        for (int i = 0; i < args.Length - 1; i++) if (args[i] == "-SelfPid") int.TryParse(args[i + 1], out AdaWin.SelfPid);
        AdaWin.InitDpi(); // cam penceresi fiziksel pikselle konumlanır; stdin okunmadan önce
        AdaInput.Start();
        AdaWin.StartWatcher();
        mgr = Await(GlobalSystemMediaTransportControlsSessionManager.RequestAsync());
        Emit("{\"type\":\"ready\"}");
        for (int tick = 0; ; tick++) {
            string line;
            while ((line = AdaInput.Next()) != null) {
                try { Command(line); } catch (Exception e) { Emit("{\"type\":\"error\",\"where\":\"command\",\"message\":" + J(e.Message) + "}"); }
            }
            if (AdaInput.Closed) return 0; // Electron kapandı
            PollVolume();
            if (tick % 5 == 0) PollMic(); // Discord vb. başka yerden susturursa da adada görünsün
            if (forceMedia || tick % 5 == 0) {
                forceMedia = false;
                try { PollMedia(); } catch (Exception e) { Emit("{\"type\":\"error\",\"where\":\"media\",\"message\":" + J(e.Message) + "}"); }
            }
            Thread.Sleep(200);
        }
    }
}
