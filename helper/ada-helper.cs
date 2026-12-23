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
    int GetState(out int state);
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
    internal static string NameOf(IMMDevice d) {
        IPropertyStore ps; string name = null;
        if (d.OpenPropertyStore(0, out ps) == 0) {
            var k = FriendlyName; PropVariant v;
            if (ps.GetValue(ref k, out v) == 0) { if (v.vt == 31) name = Marshal.PtrToStringUni(v.p); PropVariantClear(ref v); }
        }
        return name;
    }
    internal static int StateOf(IMMDevice d) { int s; return d.GetState(out s) == 0 ? s : 0; }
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
            string name = NameOf(d) ?? id;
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

// ---------- Wi-Fi / Bluetooth radyoları (Windows.Devices.Radios) ----------
public static class AdaDevBatt {
    [DllImport("hid.dll")] static extern void HidD_GetHidGuid(out Guid g);
    [DllImport("hid.dll", CharSet = CharSet.Unicode)] static extern bool HidD_GetProductString(Microsoft.Win32.SafeHandles.SafeFileHandle h, System.Text.StringBuilder b, int len);
    [DllImport("setupapi.dll", CharSet = CharSet.Unicode)] static extern IntPtr SetupDiGetClassDevs(ref Guid g, IntPtr e, IntPtr h, int f);
    [StructLayout(LayoutKind.Sequential)] struct DID { public int cb; public Guid g; public int f; public IntPtr r; }
    [DllImport("setupapi.dll")] static extern bool SetupDiEnumDeviceInterfaces(IntPtr s, IntPtr d, ref Guid g, int i, ref DID did);
    [DllImport("setupapi.dll", CharSet = CharSet.Unicode)] static extern bool SetupDiGetDeviceInterfaceDetail(IntPtr s, ref DID did, IntPtr buf, int sz, out int req, IntPtr dd);
    [DllImport("setupapi.dll")] static extern bool SetupDiDestroyDeviceInfoList(IntPtr s);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern Microsoft.Win32.SafeHandles.SafeFileHandle CreateFile(string n, uint a, uint s, IntPtr sa, uint c, uint f, IntPtr t);

    static System.Collections.Generic.List<string> Paths() {
        var r = new System.Collections.Generic.List<string>(); Guid g; HidD_GetHidGuid(out g);
        IntPtr s = SetupDiGetClassDevs(ref g, IntPtr.Zero, IntPtr.Zero, 0x12); // PRESENT | DEVICEINTERFACE
        var did = new DID(); did.cb = Marshal.SizeOf(did);
        for (int i = 0; SetupDiEnumDeviceInterfaces(s, IntPtr.Zero, ref g, i, ref did); i++) {
            int req; SetupDiGetDeviceInterfaceDetail(s, ref did, IntPtr.Zero, 0, out req, IntPtr.Zero);
            IntPtr buf = Marshal.AllocHGlobal(req); Marshal.WriteInt32(buf, IntPtr.Size == 8 ? 8 : 6);
            if (SetupDiGetDeviceInterfaceDetail(s, ref did, buf, req, out req, IntPtr.Zero)) r.Add(Marshal.PtrToStringUni(new IntPtr(buf.ToInt64() + 4)).ToLowerInvariant());
            Marshal.FreeHGlobal(buf);
        }
        SetupDiDestroyDeviceInfoList(s); return r;
    }

    static string Product(string path) {
        using (var h = CreateFile(path, 0, 3, IntPtr.Zero, 3, 0, IntPtr.Zero)) {
            if (h.IsInvalid) return null;
            var b = new System.Text.StringBuilder(128);
            return HidD_GetProductString(h, b, 256) ? b.ToString() : null;
        }
    }

    // ASUS ROG kablosuz fare: 65 baytlık rapor 00 12 07 -> yanıtta [5]=yüzde, [10]=şarj (G-Helper'daki protokol)
    static byte[] AsusQuery(string path) {
        using (var h = CreateFile(path, 0xC0000000, 3, IntPtr.Zero, 3, 0x40000000, IntPtr.Zero)) {
            if (h.IsInvalid) return null;
            using (var fs = new FileStream(h, FileAccess.ReadWrite, 65, true)) {
                var o = new byte[65]; o[1] = 0x12; o[2] = 0x07; fs.Write(o, 0, 65);
                for (int k = 0; k < 5; k++) {
                    var b = new byte[65]; var ar = fs.BeginRead(b, 0, 65, null, null);
                    if (!ar.AsyncWaitHandle.WaitOne(500)) return null; // bekleyen okuma tutamaç kapanınca iptal olur
                    fs.EndRead(ar);
                    if (b[1] == 0x12 && b[2] == 0x07) return b;
                }
            }
        }
        return null;
    }

    static string Item(string kind, string name, int level, bool charging) {
        return "{\"kind\":\"" + kind + "\",\"name\":" + Program.J(name) + ",\"level\":" + level + ",\"charging\":" + (charging ? "true" : "false") + "}";
    }

    // Bluetooth cihazlar (kulaklık, gamepad, fare...): Windows pil yüzdesini aygıt özelliği olarak tutar
    [StructLayout(LayoutKind.Sequential)] struct DEVPROPKEY { public Guid fmtid; public uint pid; }
    [StructLayout(LayoutKind.Sequential)] struct SPDI { public int cb; public Guid g; public uint inst; public IntPtr r; }
    [DllImport("setupapi.dll", CharSet = CharSet.Unicode, EntryPoint = "SetupDiGetClassDevsW")] static extern IntPtr SetupDiGetAllDevs(IntPtr g, IntPtr e, IntPtr h, int f);
    [DllImport("setupapi.dll")] static extern bool SetupDiEnumDeviceInfo(IntPtr s, int i, ref SPDI d);
    [DllImport("setupapi.dll", CharSet = CharSet.Unicode, EntryPoint = "SetupDiGetDevicePropertyW")] static extern bool GetProp(IntPtr s, ref SPDI d, ref DEVPROPKEY k, out uint type, byte[] buf, int size, out int req, int flags);
    static readonly Guid BattKey = new Guid("104EA319-6EE2-4701-BD47-8DDBF425BBE5");
    static readonly Guid NameKey = new Guid("a45c254e-df1c-4efd-8020-67d146a850e0");

    static string Kind(string name) {
        var n = name.ToLowerInvariant();
        if (System.Text.RegularExpressions.Regex.IsMatch(n, "controller|gamepad|xbox|dualsense|dualshock|joy-con|pro con|8bitdo")) return "gamepad";
        if (System.Text.RegularExpressions.Regex.IsMatch(n, "mouse|fare|keris|harpe|viper|deathadder|basilisk|mx master|g pro|g30")) return "mouse";
        if (System.Text.RegularExpressions.Regex.IsMatch(n, "keyboard|klavye")) return "keyboard";
        if (System.Text.RegularExpressions.Regex.IsMatch(n, "shark|kraken|barracuda|nari|hammerhead|headset|headphone|kulaklık|buds|airpods|wh-|wf-|jbl|soundcore|qc|bose|beats|opus|hands-free")) return "headset";
        return "device";
    }

    static void Bluetooth(System.Collections.Generic.List<string> items, System.Collections.Generic.HashSet<string> seen) {
        IntPtr s = SetupDiGetAllDevs(IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0x6); // ALLCLASSES | PRESENT
        try {
            var d = new SPDI(); d.cb = Marshal.SizeOf(d);
            var bk = new DEVPROPKEY { fmtid = BattKey, pid = 2 };
            var buf = new byte[512];
            for (int i = 0; SetupDiEnumDeviceInfo(s, i, ref d); i++) {
                uint t; int req;
                if (!GetProp(s, ref d, ref bk, out t, buf, buf.Length, out req, 0) || t != 3) continue; // DEVPROP_TYPE_BYTE
                int lvl = buf[0];
                if (lvl <= 0 || lvl > 100) continue;
                string name = null;
                foreach (uint pid in new uint[] { 14, 2 }) { // FriendlyName, DeviceDesc
                    var nk = new DEVPROPKEY { fmtid = NameKey, pid = pid };
                    if (GetProp(s, ref d, ref nk, out t, buf, buf.Length, out req, 0) && t == 0x12) { name = System.Text.Encoding.Unicode.GetString(buf, 0, Math.Max(0, req - 2)); break; }
                }
                if (string.IsNullOrEmpty(name)) name = "Bluetooth";
                name = System.Text.RegularExpressions.Regex.Replace(name, @"\s*(Hands-Free( AG)?( Audio)?|Stereo|Avrcp Transport)$", "", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                if (!seen.Add(name.ToLowerInvariant())) continue; // aynı cihazın birden çok aygıt düğümü olur
                items.Add(Item(Kind(name), name, lvl, false)); // shortcut: Windows BT için şarj durumu vermiyor
            }
        } finally { SetupDiDestroyDeviceInfoList(s); }
    }

    // DualSense: pil yalnızca "gelişmiş" giriş raporunda var (BT 0x31 / USB 0x01, 64+ bayt).
    // Kumanda basit moddaysa (BT 0x01, 10 bayt) okunamaz; modu değiştirmiyoruz, DirectInput oyunlarını bozar.
    static void DualSense(System.Collections.Generic.List<string> items, System.Collections.Generic.List<string> paths) {
        foreach (var p in paths) {
            if (!p.Contains("054c_pid&0ce6") && !p.Contains("vid_054c&pid_0ce6") && !p.Contains("054c_pid&0df2") && !p.Contains("vid_054c&pid_0df2")) continue; // DualSense / Edge
            try {
                using (var h = CreateFile(p, 0x80000000, 3, IntPtr.Zero, 3, 0x40000000, IntPtr.Zero)) {
                    if (h.IsInvalid) continue;
                    using (var fs = new FileStream(h, FileAccess.Read, 100, true)) {
                        var b = new byte[100]; var ar = fs.BeginRead(b, 0, 100, null, null);
                        if (!ar.AsyncWaitHandle.WaitOne(400)) continue;
                        int n = fs.EndRead(ar), i = b[0] == 0x31 && n >= 56 ? 54 : b[0] == 0x01 && n >= 64 && p.Contains("vid_054c") ? 53 : -1; // BT basit raporu da 0x01 ama pil içermez
                        if (i < 0) continue;
                        int st = b[i] >> 4, lvl = Math.Min(100, (b[i] & 0x0F) * 10 + 5);
                        items.Add(Item("gamepad", p.Contains("0df2") ? "DualSense Edge" : "DualSense", st == 2 ? 100 : lvl, st == 1));
                        return;
                    }
                }
            } catch { }
        }
    }

    [DllImport("setupapi.dll", CharSet = CharSet.Unicode)] static extern bool SetupDiGetDeviceInstanceId(IntPtr s, ref SPDI d, System.Text.StringBuilder id, int size, out int req);

    // Eşleşmiş tüm Bluetooth cihazları (gamepad, klavye vb. dahil): her biri BTHENUM\DEV_ / BTHLE\DEV_ düğümü
    // Bağlı bir Bluetooth cihazının bağlantısını kes (eşleşme kalır). Bağlanmayı Windows uygulamalara açmıyor.
    [StructLayout(LayoutKind.Sequential)] struct FRP { public int dwSize; }
    [DllImport("bthprops.cpl")] static extern IntPtr BluetoothFindFirstRadio(ref FRP p, out IntPtr radio);
    [DllImport("bthprops.cpl")] static extern bool BluetoothFindRadioClose(IntPtr f);
    [DllImport("kernel32.dll")] static extern bool DeviceIoControl(IntPtr h, uint code, ref ulong inBuf, int inSize, IntPtr outBuf, int outSize, out int ret, IntPtr ov);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    public static bool Disconnect(string hex) {
        var p = new FRP { dwSize = 4 }; IntPtr radio;
        IntPtr f = BluetoothFindFirstRadio(ref p, out radio);
        if (f == IntPtr.Zero) return false;
        BluetoothFindRadioClose(f);
        try { ulong a = Convert.ToUInt64(hex, 16); int r; return DeviceIoControl(radio, 0x41000C /* IOCTL_BTH_DISCONNECT_DEVICE */, ref a, 8, IntPtr.Zero, 0, out r, IntPtr.Zero); }
        finally { CloseHandle(radio); }
    }

    public static string Paired() {
        var items = new System.Collections.Generic.List<string>();
        var seen = new System.Collections.Generic.HashSet<string>();
        IntPtr s = SetupDiGetAllDevs(IntPtr.Zero, IntPtr.Zero, IntPtr.Zero, 0x4); // ALLCLASSES (bağlı olmayanlar da)
        try {
            var d = new SPDI(); d.cb = Marshal.SizeOf(d);
            var id = new System.Text.StringBuilder(512); var buf = new byte[512];
            var ck = new DEVPROPKEY { fmtid = new Guid("83DA6326-97A6-4088-9453-A1923F573B29"), pid = 15 }; // DEVPKEY_Device_IsConnected
            var nk = new DEVPROPKEY { fmtid = NameKey, pid = 14 };
            for (int i = 0; SetupDiEnumDeviceInfo(s, i, ref d); i++) {
                int req; uint t;
                if (!SetupDiGetDeviceInstanceId(s, ref d, id, id.Capacity, out req)) continue;
                string iid = id.ToString().ToUpperInvariant();
                if (!iid.StartsWith(@"BTHENUM\DEV_") && !iid.StartsWith(@"BTHLE\DEV_")) continue;
                if (!GetProp(s, ref d, ref nk, out t, buf, buf.Length, out req, 0) || t != 0x12) continue;
                string name = System.Text.Encoding.Unicode.GetString(buf, 0, Math.Max(0, req - 2));
                if (name.Length == 0 || !seen.Add(name)) continue;
                bool on = GetProp(s, ref d, ref ck, out t, buf, buf.Length, out req, 0) && t == 0x11 && buf[0] != 0;
                var am = System.Text.RegularExpressions.Regex.Match(iid, @"DEV_([0-9A-F]{12})");
                items.Add("{\"name\":" + Program.J(name) + ",\"on\":" + (on ? "true" : "false") + ",\"addr\":\"" + (am.Success ? am.Groups[1].Value : "") + "\"}");
            }
        } finally { SetupDiDestroyDeviceInfoList(s); }
        return "{\"type\":\"btpaired\",\"list\":[" + string.Join(",", items) + "]}";
    }

    // Synapse kaydında yalnızca saat damgalı pil olayları gerçek; arada yazılan durum dökümleri eski değer taşıyabilir.
    //   [..] warn: [!] registeredEvent {"dataList":[{..."BATTERY_STATUS","data":{"level":74}},{..."CHARGING_STATUS","data":{"eventId":0...
    //   [..] warn: [!] BATTERY STATUS {"chargingStatus":"Charging","level":100}   (kulaklık bağlanınca)
    //   [..] warn: [!] registeredEvent {..."WIRELESS_CONNECTION_STATUS","data":{"eventId":0|1...   (kulaklık kapandı / açıldı)
    //   [..] warn: [init battery status] battery status OFF   (Synapse açılırken kulaklık kapalı)
    //   [..] info: protocolAudio.getWirelessConnectionStatus r-> {..."jsonData":{"status":0|1...
    // Durum çağrılar arasında korunur: kayıt yalnızca yeni eklenen kısmıyla beslenir.
    internal class RazerLog { public string file; public long pos; public int level = -1; public bool charging, connected; public DateTime last; }
    static readonly System.Text.RegularExpressions.Regex RazerRx = new System.Text.RegularExpressions.Regex(
        @"^\[(?<ts>\d{4}/\d\d/\d\d \d\d:\d\d:\d\d)[^\]\r\n]*\] \w+: (?:\[!\] (?:registeredEvent \{""dataList"":\[(?<ev>[^\r\n]*)|BATTERY STATUS \{""chargingStatus"":""(?<cs>\w+)"",""level"":(?<lv>\d+))|\[init battery status\] battery status (?<off>OFF)|protocolAudio\.getWirelessConnectionStatus r-> [^\r\n]*?""jsonData"":\{""status"":(?<ws>\d))",
        System.Text.RegularExpressions.RegexOptions.Multiline);
    internal static void RazerParse(string text, RazerLog s) {
        foreach (System.Text.RegularExpressions.Match m in RazerRx.Matches(text)) {
            DateTime ts;
            if (DateTime.TryParseExact(m.Groups["ts"].Value, "yyyy/MM/dd HH:mm:ss", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out ts)) s.last = ts;
            if (m.Groups["off"].Success) { s.connected = false; continue; }
            if (m.Groups["ws"].Success) { s.connected = m.Groups["ws"].Value != "0"; continue; }
            if (m.Groups["lv"].Success) { s.level = int.Parse(m.Groups["lv"].Value); s.charging = m.Groups["cs"].Value == "Charging"; s.connected = true; continue; }
            string ev = m.Groups["ev"].Value;
            int cut = ev.IndexOf("\"rawBuffer\""); if (cut > 0) ev = ev.Substring(0, cut);
            var w = System.Text.RegularExpressions.Regex.Match(ev, "\"WIRELESS_CONNECTION_STATUS\",\"data\":\\{\"eventId\":(\\d+)");
            if (w.Success) s.connected = w.Groups[1].Value != "0";
            var b = System.Text.RegularExpressions.Regex.Match(ev, "\"BATTERY_STATUS\",\"data\":\\{\"level\":(\\d+)");
            if (b.Success) { s.level = int.Parse(b.Groups[1].Value); s.connected = true; }
            var c = System.Text.RegularExpressions.Regex.Match(ev, "\"CHARGING_STATUS\",\"data\":\\{\"eventId\":(\\d+)");
            if (c.Success) s.charging = c.Groups[1].Value != "0";
        }
    }
    // Kaydın pos'tan sonraki tam satırlarını işler, yeni konumu döndürür
    static long RazerFeed(string path, long pos, RazerLog s) {
        using (var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete)) {
            if (fs.Length < pos) pos = 0;
            if (fs.Length == pos) return pos;
            fs.Seek(pos, SeekOrigin.Begin);
            var buf = new byte[fs.Length - pos]; int n = 0, r;
            while (n < buf.Length && (r = fs.Read(buf, n, buf.Length - n)) > 0) n += r;
            int end = Array.LastIndexOf(buf, (byte)'\n', n - 1);
            if (end < 0) return pos;
            RazerParse(System.Text.Encoding.UTF8.GetString(buf, 0, end + 1), s);
            return pos + end + 1;
        }
    }
    static readonly System.Collections.Generic.Dictionary<int, RazerLog> razer = new System.Collections.Generic.Dictionary<int, RazerLog>();
    // Kaydın yeni satırlarını oku; kulaklık açıldı/kapandı ya da pil değiştiyse true
    // (Synapse dosyayı açık tuttuğu için Windows yazma zamanını güncellemez; konumdan okuruz)
    public static bool RazerChanged() {
        bool changed = false;
        foreach (var s in razer.Values) {
            string before = s.connected + "|" + s.level + "|" + s.charging;
            try { s.pos = RazerFeed(s.file, s.pos, s); } catch { }
            if (before != s.connected + "|" + s.level + "|" + s.charging) changed = true;
        }
        return changed;
    }
    static int LogNum(FileInfo f) { var m = System.Text.RegularExpressions.Regex.Match(f.Name, @"\}(\d*)\.log$"); return m.Success && m.Groups[1].Value.Length > 0 ? int.Parse(m.Groups[1].Value) : 0; }

    [DllImport("kernel32.dll")] static extern ulong GetTickCount64();
    static DateTime BootTime() { return DateTime.Now - TimeSpan.FromMilliseconds(GetTickCount64()); }

    // Fare uykuya geçince yanıt vermez ya da %0 der: son iyi değeri bir süre göster
    static readonly System.Collections.Generic.Dictionary<string, KeyValuePairStr> mouseCache = new System.Collections.Generic.Dictionary<string, KeyValuePairStr>();
    class KeyValuePairStr { public string item; public DateTime at; }
    // Ada yeniden başlayınca fare uykudaysa da son değer görünsün: önbellek diskte (yol \t öğe \t zaman)
    static readonly string mouseFile = Path.Combine(Path.GetTempPath(), "dinamik-ada-mouse.txt");
    static void LoadMouseCache() {
        try {
            foreach (var l in File.ReadAllLines(mouseFile)) {
                var f = l.Split('\t'); long ticks;
                if (f.Length == 3 && long.TryParse(f[2], out ticks)) mouseCache[f[0]] = new KeyValuePairStr { item = f[1], at = new DateTime(ticks) };
            }
        } catch { }
    }
    static bool mouseLoaded; static DateTime mouseSaved;
    static void SaveMouseCache() {
        mouseSaved = DateTime.Now;
        try {
            var lines = new System.Collections.Generic.List<string>();
            foreach (var kv in mouseCache) lines.Add(kv.Key + "\t" + kv.Value.item + "\t" + kv.Value.at.Ticks);
            File.WriteAllLines(mouseFile, lines);
        } catch { }
    }

    public static string Json() {
        var items = new System.Collections.Generic.List<string>();
        var paths = Paths();
        foreach (var p in paths) {
            if (!p.Contains("vid_0b05&") || !p.Contains("&mi_00")) continue;
            string got = null;
            for (int t = 0; t < 2 && got == null; t++) {
                try {
                    var b = AsusQuery(p);
                    if (b != null && b[5] > 0 && b[5] <= 100) got = Item("mouse", Product(p) ?? "Fare", b[5], b[10] > 0); // 0 = uykuda / kapalı
                } catch { }
            }
            KeyValuePairStr c;
            if (!mouseLoaded) { mouseLoaded = true; LoadMouseCache(); }
            if (got != null) { bool changed = !mouseCache.TryGetValue(p, out c) || c.item != got; mouseCache[p] = new KeyValuePairStr { item = got, at = DateTime.Now }; if (changed || (DateTime.Now - mouseSaved).TotalMinutes > 10) SaveMouseCache(); }
            else if (mouseCache.TryGetValue(p, out c) && (DateTime.Now - c.at).TotalHours < 3) got = c.item;
            if (got != null) items.Add(got);
        }
        // Razer kulaklıklar pili kendiliğinden bildirir; Synapse bunu kaydına yazar. Son değeri oradan al.
        try {
            string dir = Path.Combine(Environment.GetEnvironmentVariable("LOCALAPPDATA"), @"Razer\RazerAppEngine\User Data\Logs");
            if (Directory.Exists(dir)) {
                // Synapse kaydı ~5 MB'ta yeni dosyaya geçer: ürün başına en yeniden eskiye
                var files = new System.Collections.Generic.Dictionary<int, System.Collections.Generic.List<FileInfo>>();
                foreach (var f in new DirectoryInfo(dir).GetFiles("products_*_mw*.log")) {
                    var m = System.Text.RegularExpressions.Regex.Match(f.Name, @"^products_(\d+)_mw");
                    int pid; if (!m.Success || !int.TryParse(m.Groups[1].Value, out pid) || f.Length == 0) continue;
                    if (!files.ContainsKey(pid)) files[pid] = new System.Collections.Generic.List<FileInfo>();
                    files[pid].Add(f);
                }
                foreach (var kv in files) {
                    string dev = paths.Find(p => p.Contains("vid_1532&pid_" + kv.Key.ToString("x4")));
                    if (dev == null) continue; // alıcı takılı değil
                    kv.Value.Sort((x, y) => LogNum(y).CompareTo(LogNum(x))); // ~5 MB'ta yeni numaralı dosyaya geçer
                    RazerLog st;
                    if (!razer.TryGetValue(kv.Key, out st) || st.file != kv.Value[0].FullName) {
                        st = new RazerLog { file = kv.Value[0].FullName };
                        if (kv.Value.Count > 1) RazerFeed(kv.Value[1].FullName, 0, st); // son olay bir önceki dosyada olabilir
                        razer[kv.Key] = st;
                    }
                    st.pos = RazerFeed(st.file, st.pos, st);
                    if (st.level < 0 || !st.connected || st.last < BootTime()) continue; // kulaklık kapalı / bu oturumda hiç bağlanmadı
                    int level = st.level; bool charging = st.charging;
                    string name = Product(dev) ?? "Razer";
                    string kind = System.Text.RegularExpressions.Regex.IsMatch(name, "shark|kraken|barracuda|nari|hammerhead|headset|opus", System.Text.RegularExpressions.RegexOptions.IgnoreCase) ? "headset" : "device";
                    items.Add(Item(kind, name, level, charging));
                }
            }
        } catch { }
        try {
            var seen = new System.Collections.Generic.HashSet<string>();
            foreach (var it in items) { var m = System.Text.RegularExpressions.Regex.Match(it, "\"name\":\"([^\"]*)\""); if (m.Success) seen.Add(m.Groups[1].Value.ToLowerInvariant()); }
            if (!seen.Contains("dualsense wireless controller")) DualSense(items, paths);
            Bluetooth(items, seen);
        } catch { }
        return "{\"type\":\"devbatt\",\"list\":[" + string.Join(",", items) + "]}";
    }
}

public static class AdaRadios {
    static System.Collections.Generic.IReadOnlyList<Windows.Devices.Radios.Radio> radios;
    static DateTime fetched = DateTime.MinValue;
    static System.Collections.Generic.IReadOnlyList<Windows.Devices.Radios.Radio> List() {
        // Radyo listesi nadiren değişir (adaptör takılıp çıkarılınca); durumu nesneden canlı okunur
        if (radios == null || (DateTime.UtcNow - fetched).TotalSeconds > 60) {
            try { Program.AwaitOp(Windows.Devices.Radios.Radio.RequestAccessAsync()); } catch { }
            radios = Program.AwaitOp(Windows.Devices.Radios.Radio.GetRadiosAsync());
            fetched = DateTime.UtcNow;
        }
        return radios;
    }
    static Windows.Devices.Radios.Radio Find(Windows.Devices.Radios.RadioKind k) {
        foreach (var r in List()) if (r.Kind == k) return r;
        return null;
    }
    static string St(Windows.Devices.Radios.Radio r) { return r == null ? "none" : r.State == Windows.Devices.Radios.RadioState.On ? "on" : "off"; }
    public static string Json() {
        return "{\"type\":\"radios\",\"wifi\":\"" + St(Find(Windows.Devices.Radios.RadioKind.WiFi)) + "\",\"bt\":\"" + St(Find(Windows.Devices.Radios.RadioKind.Bluetooth)) + "\"}";
    }
    // "radio wifi|bt on|off"
    public static void Set(string kind, bool on) {
        var r = Find(kind == "bt" ? Windows.Devices.Radios.RadioKind.Bluetooth : Windows.Devices.Radios.RadioKind.WiFi);
        if (r != null) Program.AwaitOp(r.SetStateAsync(on ? Windows.Devices.Radios.RadioState.On : Windows.Devices.Radios.RadioState.Off));
    }
}

// ---------- Monitör başına duvar kâğıdı (IDesktopWallpaper) ----------
[ComImport, Guid("B92B56A9-8B55-4E14-9A89-0199BBB6F93B"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IDesktopWallpaper {
    void SetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorID, [MarshalAs(UnmanagedType.LPWStr)] string wallpaper);
    [return: MarshalAs(UnmanagedType.LPWStr)] string GetWallpaper([MarshalAs(UnmanagedType.LPWStr)] string monitorID);
    [return: MarshalAs(UnmanagedType.LPWStr)] string GetMonitorDevicePathAt(uint monitorIndex);
    uint GetMonitorDevicePathCount();
}
[ComImport, Guid("C2CF3110-460E-4fc1-B9D0-8A1C0C9CC4BD")] class DesktopWallpaperCom { }

public static class AdaWallpaper {
    // {"type":"wallpapers","list":[{"id":"\\?\DISPLAY#AOCB403#...","model":"AOCB403","file":"C:\...jpg"}]}
    public static string Json() {
        var items = new System.Collections.Generic.List<string>();
        var dw = (IDesktopWallpaper)new DesktopWallpaperCom();
        try {
            uint n = dw.GetMonitorDevicePathCount();
            for (uint i = 0; i < n; i++) {
                string id = dw.GetMonitorDevicePathAt(i), file = null;
                try { file = dw.GetWallpaper(id); } catch { } // bağlı olmayan monitörde hata verir
                var m = System.Text.RegularExpressions.Regex.Match(id ?? "", @"DISPLAY#([^#]+)#", System.Text.RegularExpressions.RegexOptions.IgnoreCase);
                items.Add("{\"id\":" + Program.J(id) + ",\"model\":" + Program.J(m.Success ? m.Groups[1].Value.ToUpperInvariant() : null) + ",\"file\":" + Program.J(file) + "}");
            }
        } finally { Marshal.ReleaseComObject(dw); }
        return "{\"type\":\"wallpapers\",\"list\":[" + string.Join(",", items) + "]}";
    }
    public static void Set(string id, string file) {
        var dw = (IDesktopWallpaper)new DesktopWallpaperCom();
        try { dw.SetWallpaper(id, file); } finally { Marshal.ReleaseComObject(dw); }
    }
}

// ---------- Wi-Fi ağları: tara, bağlan, bağlantıyı kes ----------
public static class AdaWifi {
    static Windows.Devices.WiFi.WiFiAdapter ad;
    static System.Collections.Generic.List<Windows.Devices.WiFi.WiFiAvailableNetwork> nets = new System.Collections.Generic.List<Windows.Devices.WiFi.WiFiAvailableNetwork>();

    static Windows.Devices.WiFi.WiFiAdapter Adapter() {
        if (ad == null) {
            if (Program.AwaitOp(Windows.Devices.WiFi.WiFiAdapter.RequestAccessAsync()) != Windows.Devices.WiFi.WiFiAccessStatus.Allowed)
                throw new Exception("location");
            var l = Program.AwaitOp(Windows.Devices.WiFi.WiFiAdapter.FindAllAdaptersAsync());
            if (l.Count > 0) ad = l[0];
        }
        return ad;
    }

    static string Current(Windows.Devices.WiFi.WiFiAdapter a) {
        try { var p = Program.AwaitOp(a.NetworkAdapter.GetConnectedProfileAsync()); return p == null ? null : p.ProfileName; } catch { return null; }
    }

    public static string Scan() {
        string err = null, cur = null;
        var items = new System.Collections.Generic.List<string>();
        try {
            var a = Adapter();
            if (a == null) err = "Wi-Fi bağdaştırıcısı bulunamadı";
            else {
                cur = Current(a);
                Program.AwaitAct(a.ScanAsync(), 10000);
                var list = new System.Collections.Generic.List<Windows.Devices.WiFi.WiFiAvailableNetwork>(a.NetworkReport.AvailableNetworks);
                list.Sort((x, y) => y.NetworkRssiInDecibelMilliwatts.CompareTo(x.NetworkRssiInDecibelMilliwatts));
                var seen = new System.Collections.Generic.HashSet<string>();
                nets.Clear();
                foreach (var n in list) {
                    if (string.IsNullOrEmpty(n.Ssid) || !seen.Add(n.Ssid)) continue; // gizli ağlar ve aynı ağın diğer erişim noktaları
                    nets.Add(n);
                    var auth = n.SecuritySettings.NetworkAuthenticationType;
                    bool secure = auth != Windows.Networking.Connectivity.NetworkAuthenticationType.Open80211 && auth != Windows.Networking.Connectivity.NetworkAuthenticationType.None;
                    items.Add("{\"ssid\":" + Program.J(n.Ssid) + ",\"bars\":" + n.SignalBars + ",\"secure\":" + (secure ? "true" : "false") + ",\"on\":" + (n.Ssid == cur ? "true" : "false") + "}");
                }
            }
        } catch (Exception e) { err = e.Message; }
        return "{\"type\":\"wifi\",\"connected\":" + Program.J(cur) + ",\"error\":" + Program.J(err) + ",\"list\":[" + string.Join(",", items) + "]}";
    }

    // Kayıtlı profil varsa şifresiz bağlanır; yoksa ve ağ şifreliyse "InvalidCredential" döner, arayüz şifre sorar
    public static string Connect(string ssid, string pass) {
        string st;
        try {
            var a = Adapter();
            var n = nets.Find(x => x.Ssid == ssid);
            if (a == null || n == null) st = "NotFound";
            else {
                var kind = Windows.Devices.WiFi.WiFiReconnectionKind.Automatic;
                var r = string.IsNullOrEmpty(pass)
                    ? Program.AwaitOp(a.ConnectAsync(n, kind), 20000)
                    : Program.AwaitOp(a.ConnectAsync(n, kind, new Windows.Security.Credentials.PasswordCredential { Password = pass }), 20000);
                st = r.ConnectionStatus.ToString();
            }
        } catch (Exception e) { st = "Error: " + e.Message; }
        return "{\"type\":\"wificonn\",\"ssid\":" + Program.J(ssid) + ",\"status\":" + Program.J(st) + "}";
    }

    public static void Disconnect() { try { var a = Adapter(); if (a != null) a.Disconnect(); } catch { } }
}

// ---------- Bluetooth ses cihazlarına bağlan / bağlantıyı kes ----------
// Windows'un herkese açık bir "bağlan" API'si yok; ses sürücüsünün KSPROPERTY_ONESHOT_RECONNECT /
// DISCONNECT özelliği kullanılır (ToothTray ile aynı yöntem). Yalnızca eşleşmiş ses cihazları.
[Guid("2A07407E-6497-4A18-9787-32F79BD0D98F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IDeviceTopology {
    int GetConnectorCount(out uint n);
    int GetConnector(uint i, out IConnector c);
}
[Guid("9C2C4058-23F5-41DE-877A-DF3AF236A09E"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IConnector {
    int _GetType(); int _GetDataFlow(); int _ConnectTo(); int _Disconnect(); int _IsConnected();
    int GetConnectedTo(out IConnector c);
    int _GetConnectorIdConnectedTo();
    int GetDeviceIdConnectedTo([MarshalAs(UnmanagedType.LPWStr)] out string id);
}
[Guid("AE2DE0E4-5BCA-4F2D-AA46-5D13F8FDB3A9"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IPart {
    int _GetName(); int _GetLocalId(); int _GetGlobalId(); int _GetPartType(); int _GetSubType();
    int _GetControlInterfaceCount(); int _GetControlInterface(); int _EnumPartsIncoming(); int _EnumPartsOutgoing(); int _GetTopologyObject();
    int Activate(int clsCtx, ref Guid iid, [MarshalAs(UnmanagedType.IUnknown)] out object o);
}
[Guid("28F54685-06FD-11D2-B27A-00A0C9223196"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown), ComImport]
interface IKsControl {
    int KsProperty(ref KsProp p, int len, IntPtr data, int dataLen, out int ret);
}
[StructLayout(LayoutKind.Sequential)] struct KsProp { public Guid Set; public int Id; public int Flags; }

public static class AdaBt {
    class Dev { public string name, key; public bool connected; public IKsControl ks; }
    static System.Collections.Generic.List<Dev> devs = new System.Collections.Generic.List<Dev>();

    static System.Collections.Generic.List<Dev> Scan() {
        var list = new System.Collections.Generic.List<Dev>();
        var en = (IMMDeviceEnumerator)(new MMDeviceEnumeratorCom());
        IMMDeviceCollection col;
        // Bağlı olmayan BT cihazları "takılı değil" durumunda kalır; hepsini tara
        if (en.EnumAudioEndpoints(0, 0xF, out col) != 0) return list;
        uint n; col.GetCount(out n);
        for (uint i = 0; i < n; i++) {
            try {
                IMMDevice d; if (col.Item(i, out d) != 0) continue;
                Guid iid = typeof(IDeviceTopology).GUID; object o;
                if (d.Activate(ref iid, 23, IntPtr.Zero, out o) != 0) continue;
                var topo = (IDeviceTopology)o;
                IConnector c; if (topo.GetConnector(0, out c) != 0) continue;
                string filter; if (c.GetDeviceIdConnectedTo(out filter) != 0 || filter == null) continue;
                // Yalnızca stereo (A2DP) uç: BTHENUM. Eller serbest (BTHHFENUM) aynı cihazın ikinci ucu.
                if (filter.IndexOf("bthenum", StringComparison.OrdinalIgnoreCase) < 0) continue;
                IConnector other; if (c.GetConnectedTo(out other) != 0) continue;
                Guid ksId = typeof(IKsControl).GUID; object kso;
                if (((IPart)other).Activate(23, ref ksId, out kso) != 0) continue;
                string id; d.GetId(out id);
                string name = AdaVolume.NameOf(d) ?? id;
                // "Kulaklık (WH-1000XM4)" → "WH-1000XM4"
                int p = name.IndexOf('('); if (p >= 0 && name.EndsWith(")")) name = name.Substring(p + 1, name.Length - p - 2);
                bool active = AdaVolume.StateOf(d) == 1;
                var ex = list.Find(x => x.key == filter);
                if (ex != null) { ex.connected |= active; continue; }
                list.Add(new Dev { name = name, key = filter, connected = active, ks = (IKsControl)kso });
            } catch { }
        }
        return list;
    }
    public static string Json() {
        devs = Scan();
        var sb = new System.Text.StringBuilder("{\"type\":\"btdevs\",\"list\":[");
        for (int i = 0; i < devs.Count; i++) {
            if (i > 0) sb.Append(',');
            sb.Append("{\"i\":").Append(i).Append(",\"name\":").Append(Program.J(devs[i].name)).Append(",\"on\":").Append(devs[i].connected ? "true" : "false").Append('}');
        }
        return sb.Append("]}").ToString();
    }
    // "bt <sıra> on|off"
    public static void Connect(int i, bool on) {
        if (i < 0 || i >= devs.Count) return;
        var prop = new KsProp { Set = new Guid("7FA06C40-B8F6-4C7E-8556-E8C33A12E54D"), Id = on ? 0 : 1, Flags = 1 /* GET */ };
        int ret; devs[i].ks.KsProperty(ref prop, Marshal.SizeOf(prop), IntPtr.Zero, 0, out ret);
    }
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
            AdaApps.EmitTasks(); // aynı pencere olayları mini görev çubuğunu da günceller
            string s;
            try { s = Scan(); } catch { return; }
            if (s == last) return;
            last = s;
            Program.Emit("{\"type\":\"monitors\",\"list\":" + s + "}");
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
    public static volatile int FullPid = 0; // en üstteki tam ekran pencerenin süreci (FPS için), yoksa 0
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
        int full = 0;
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
            if (full == 0 && kind == "fullscreen") full = pid;
            string prev;
            if (!busy.TryGetValue(mon, out prev) || (prev == "maximized" && kind == "fullscreen")) {
                busy[mon] = kind;
                var t = new System.Text.StringBuilder(128); GetWindowText(h, t, 128);
                who[mon] = t.ToString() + " [" + cls + "]";
            }
            return true;
        }, IntPtr.Zero);

        FullPid = mons.Count > 1 ? full : 0; // tek ekranda oyun açıkken ada zaten görünmez, boşuna ölçme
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

// ---------- Uygulamalar (Başlat'taki tüm uygulamalar) ve açık pencereler (mini görev çubuğu) ----------
[ComImport, Guid("bcc18b79-ba16-442f-80c4-8a59c30c463b"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IShellItemImageFactory { [PreserveSig] int GetImage(AdaApps.SIZE size, int flags, out IntPtr hbm); }

public static class AdaApps {
    [StructLayout(LayoutKind.Sequential)] public struct SIZE { public int cx, cy; }
    [StructLayout(LayoutKind.Sequential)] struct BITMAP { public int bmType, bmWidth, bmHeight, bmWidthBytes; public ushort bmPlanes, bmBitsPixel; public IntPtr bmBits; }
    [StructLayout(LayoutKind.Sequential)] struct BITMAPINFOHEADER { public int biSize, biWidth, biHeight; public short biPlanes, biBitCount; public int biCompression, biSizeImage, biXPelsPerMeter, biYPelsPerMeter, biClrUsed, biClrImportant; }
    [DllImport("shell32.dll", CharSet = CharSet.Unicode)] static extern int SHCreateItemFromParsingName(string path, IntPtr pbc, ref Guid riid, [MarshalAs(UnmanagedType.Interface)] out object item);
    [DllImport("shell32.dll", EntryPoint = "#261", CharSet = CharSet.Unicode)] static extern int SHGetUserPicturePath(string user, uint flags, System.Text.StringBuilder path, int len);
    [DllImport("gdi32.dll")] static extern int GetObject(IntPtr h, int n, ref BITMAP b);
    [DllImport("gdi32.dll")] static extern int GetDIBits(IntPtr dc, IntPtr hbm, uint start, uint lines, byte[] bits, ref BITMAPINFOHEADER bmi, uint usage);
    [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetDC(IntPtr h);
    [DllImport("user32.dll")] static extern int ReleaseDC(IntPtr h, IntPtr dc);

    delegate bool EnumWinProc(IntPtr h, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumWinProc cb, IntPtr l);
    [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, EnumWinProc cb, IntPtr l);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
    [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
    [DllImport("user32.dll")] static extern IntPtr GetWindow(IntPtr h, uint cmd);
    [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
    [DllImport("user32.dll")] static extern IntPtr GetForegroundWindow();
    [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint flags);
    [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr h);
    [DllImport("user32.dll")] static extern bool BringWindowToTop(IntPtr h);
    [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr h, int cmd);
    [DllImport("user32.dll")] static extern void SwitchToThisWindow(IntPtr h, bool altTab);
    [DllImport("user32.dll")] static extern bool AttachThreadInput(uint a, uint b, bool attach);
    [DllImport("kernel32.dll")] static extern uint GetCurrentThreadId();
    [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out int pid);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, System.Text.StringBuilder s, int n);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, System.Text.StringBuilder s, int n);
    [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int size);
    [DllImport("kernel32.dll")] static extern IntPtr OpenProcess(uint access, bool inherit, int pid);
    [DllImport("kernel32.dll")] static extern bool CloseHandle(IntPtr h);
    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern bool QueryFullProcessImageName(IntPtr h, int flags, System.Text.StringBuilder s, ref int size);

    // Kabuk simgesi (paketli uygulamalar dahil) → saydam PNG data URL
    static string IconUrl(string parsing, int px) {
        object o = null; IntPtr hbm = IntPtr.Zero;
        Guid iid = typeof(IShellItemImageFactory).GUID;
        try {
            if (SHCreateItemFromParsingName(parsing, IntPtr.Zero, ref iid, out o) != 0 || o == null) return null;
            if (((IShellItemImageFactory)o).GetImage(new SIZE { cx = px, cy = px }, 0x4 /* yalnızca simge */, out hbm) != 0) return null;
            var bm = new BITMAP(); GetObject(hbm, Marshal.SizeOf(typeof(BITMAP)), ref bm);
            int w = bm.bmWidth, h = bm.bmHeight;
            var bmi = new BITMAPINFOHEADER { biSize = 40, biWidth = w, biHeight = -h, biPlanes = 1, biBitCount = 32 };
            var bits = new byte[w * h * 4];
            IntPtr dc = GetDC(IntPtr.Zero); GetDIBits(dc, hbm, 0, (uint)h, bits, ref bmi, 0); ReleaseDC(IntPtr.Zero, dc);
            bool anyAlpha = false; for (int i = 3; i < bits.Length; i += 4) if (bits[i] != 0) { anyAlpha = true; break; }
            if (!anyAlpha) for (int i = 3; i < bits.Length; i += 4) bits[i] = 255; // alfa kanalı olmayan eski simgeler
            using (var bmp = new System.Drawing.Bitmap(w, h, System.Drawing.Imaging.PixelFormat.Format32bppPArgb)) {
                var d = bmp.LockBits(new System.Drawing.Rectangle(0, 0, w, h), System.Drawing.Imaging.ImageLockMode.WriteOnly, System.Drawing.Imaging.PixelFormat.Format32bppPArgb);
                Marshal.Copy(bits, 0, d.Scan0, bits.Length); bmp.UnlockBits(d);
                using (var ms = new MemoryStream()) { bmp.Save(ms, System.Drawing.Imaging.ImageFormat.Png); return "data:image/png;base64," + Convert.ToBase64String(ms.ToArray()); }
            }
        } catch { return null; }
        finally { if (hbm != IntPtr.Zero) DeleteObject(hbm); if (o != null) Marshal.ReleaseComObject(o); }
    }

    static object Call(object o, string name, System.Reflection.BindingFlags kind, params object[] args) {
        return o.GetType().InvokeMember(name, kind, null, o, args);
    }

    // {"type":"apps","pic":"C:\..\user.bmp","list":[{"id":"<AppsFolder kimliği>","name":"..","exe":"C:\..\x.exe"|null,"icon":"data:.."}]}
    // Kabuk nesneleri STA ister ve ~1-3 sn sürer: ayrı iş parçacığında, bittiğinde yayınlar
    static int busy = 0;
    public static void ListAsync() {
        if (Interlocked.Exchange(ref busy, 1) == 1) return;
        var t = new Thread(() => {
            try { Program.Emit(List()); } catch (Exception e) { Program.Emit("{\"type\":\"error\",\"where\":\"apps\",\"message\":" + Program.J(e.Message) + "}"); }
            finally { busy = 0; }
        });
        t.SetApartmentState(ApartmentState.STA); t.IsBackground = true; t.Start();
    }
    static string List() {
        var M = System.Reflection.BindingFlags.InvokeMethod; var G = System.Reflection.BindingFlags.GetProperty;
        object sh = Activator.CreateInstance(Type.GetTypeFromProgID("Shell.Application"));
        object items = Call(Call(sh, "NameSpace", M, "shell:AppsFolder"), "Items", M);
        int n = (int)Call(items, "Count", G);
        var parts = new System.Collections.Generic.List<string>();
        var seen = new System.Collections.Generic.HashSet<string>();
        for (int i = 0; i < n; i++) {
            object it = Call(items, "Item", M, i);
            string name = Call(it, "Name", G) as string, id = Call(it, "Path", G) as string;
            if (string.IsNullOrEmpty(name) || string.IsNullOrEmpty(id) || !seen.Add(id)) continue;
            string exe = null;
            try { exe = Call(it, "ExtendedProperty", M, "System.Link.TargetParsingPath") as string; } catch { }
            if (exe == null && id.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) && id.Contains("\\")) exe = id;
            parts.Add("{\"id\":" + Program.J(id) + ",\"name\":" + Program.J(name) + ",\"exe\":" + Program.J(exe) + ",\"icon\":" + Program.J(IconUrl("shell:AppsFolder\\" + id, 48)) + "}");
        }
        var pic = new System.Text.StringBuilder(260);
        string picUrl = null; // hesap resmi BMP gelir; Electron BMP okuyamadığı için PNG'ye çevir
        try {
            if (SHGetUserPicturePath(null, 0x80000000, pic, 260) == 0 && File.Exists(pic.ToString()))
                using (var img = System.Drawing.Image.FromFile(pic.ToString()))
                using (var bmp = new System.Drawing.Bitmap(img, 96, 96))
                using (var ms = new MemoryStream()) { bmp.Save(ms, System.Drawing.Imaging.ImageFormat.Png); picUrl = "data:image/png;base64," + Convert.ToBase64String(ms.ToArray()); }
        } catch { }
        return "{\"type\":\"apps\",\"pic\":" + Program.J(picUrl) + ",\"list\":[" + string.Join(",", parts) + "]}";
    }

    public static void Launch(string id) {
        if (id.IndexOfAny(new[] { '"', '\r', '\n' }) >= 0) return;
        System.Diagnostics.Process.Start("explorer.exe", "\"shell:AppsFolder\\" + id + "\"");
    }

    // ---- Açık pencereler: görev çubuğundaki gibi (görünür, sahipsiz, araç penceresi değil, gizlenmemiş) ----
    static readonly System.Collections.Generic.Dictionary<int, string> exeCache = new System.Collections.Generic.Dictionary<int, string>();
    static string ExeOf(int pid) {
        string s;
        if (exeCache.TryGetValue(pid, out s)) return s;
        IntPtr h = OpenProcess(0x1000, false, pid); // QUERY_LIMITED_INFORMATION
        if (h != IntPtr.Zero) {
            var b = new System.Text.StringBuilder(1024); int size = b.Capacity;
            if (QueryFullProcessImageName(h, 0, b, ref size)) s = b.ToString();
            CloseHandle(h);
        }
        if (exeCache.Count > 500) exeCache.Clear();
        return exeCache[pid] = s;
    }
    static string lastTasks = "";
    public static void EmitTasks(bool force = false) {
        string j;
        try { j = Tasks(); } catch { return; }
        if (!force && j == lastTasks) return;
        lastTasks = j; Program.Emit(j);
    }
    static string Tasks() {
        var parts = new System.Collections.Generic.List<string>();
        IntPtr fg = GetAncestor(GetForegroundWindow(), 3); // GA_ROOTOWNER
        EnumWindows((h, l) => {
            if (!IsWindowVisible(h) || GetWindow(h, 4) != IntPtr.Zero) return true;
            int ex = GetWindowLong(h, -20);
            if ((ex & 0x80) != 0 && (ex & 0x40000) == 0) return true;   // araç penceresi (APPWINDOW değilse)
            int cloaked; if (DwmGetWindowAttribute(h, 14, out cloaked, 4) == 0 && cloaked != 0) return true;
            var title = new System.Text.StringBuilder(256);
            if (GetWindowText(h, title, 256) == 0) return true;
            int pid; GetWindowThreadProcessId(h, out pid);
            if (pid == AdaWin.SelfPid) return true;
            var cls = new System.Text.StringBuilder(128); GetClassName(h, cls, 128);
            string c = cls.ToString();
            if (c == "Progman" || c == "WorkerW" || c == "Shell_TrayWnd") return true;
            string exe = ExeOf(pid), aumid = null;
            if (exe != null && exe.EndsWith("\\ApplicationFrameHost.exe", StringComparison.OrdinalIgnoreCase)) {
                // UWP (Ayarlar, Hesap Makinesi): asıl uygulama alt pencerenin sürecinde; küçültülünce alt pencere ayrılır
                string inner = null;
                EnumChildWindows(h, (ch, l2) => { int cp; GetWindowThreadProcessId(ch, out cp); if (cp != pid) { inner = ExeOf(cp); return false; } return true; }, IntPtr.Zero);
                aumid = WindowAumid(h);
                if (inner == null && aumid == null) return true;
                exe = inner ?? exe;
            }
            parts.Add("{\"h\":\"" + h.ToInt64() + "\",\"exe\":" + Program.J(exe) + ",\"aumid\":" + Program.J(aumid) + ",\"title\":" + Program.J(title.ToString()) + ",\"min\":" + (IsIconic(h) ? "true" : "false") + "}");
            return true;
        }, IntPtr.Zero);
        return "{\"type\":\"tasks\",\"fg\":\"" + fg.ToInt64() + "\",\"list\":[" + string.Join(",", parts) + "]}";
    }

    [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr h, ref Guid iid, [MarshalAs(UnmanagedType.Interface)] out IPropertyStore store);
    [DllImport("ole32.dll")] static extern int PropVariantClear(ref PropVariant v);
    static string WindowAumid(IntPtr h) {
        Guid iid = typeof(IPropertyStore).GUID; IPropertyStore ps;
        if (SHGetPropertyStoreForWindow(h, ref iid, out ps) != 0 || ps == null) return null;
        string s = null;
        try {
            var k = new PropKey { fmt = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"), pid = 5 }; PropVariant v; // PKEY_AppUserModel_ID
            if (ps.GetValue(ref k, out v) == 0) { if (v.vt == 31) s = Marshal.PtrToStringUni(v.p); PropVariantClear(ref v); }
        } finally { Marshal.ReleaseComObject(ps); }
        return string.IsNullOrEmpty(s) ? null : s;
    }

    public static void Activate(IntPtr h) {
        if (IsIconic(h)) ShowWindow(h, 9); // SW_RESTORE
        int dummy;
        uint fgThread = GetWindowThreadProcessId(GetForegroundWindow(), out dummy), me = GetCurrentThreadId();
        // Ön plana getirme kısıtı: ön plandaki iş parçacığının girdisine bağlanınca izin verilir
        bool attached = fgThread != me && AttachThreadInput(me, fgThread, true);
        SetForegroundWindow(h); BringWindowToTop(h);
        if (attached) AttachThreadInput(me, fgThread, false);
        if (GetAncestor(GetForegroundWindow(), 3) != h) SwitchToThisWindow(h, true);
    }
    public static void Minimize(IntPtr h) { ShowWindow(h, 6); }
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
    public static T AwaitOp<T>(IAsyncOperation<T> op, int ms = 5000) { return Await(op, ms); }
    public static void AwaitAct(IAsyncAction op, int ms) {
        using (var done = new ManualResetEvent(false)) {
            op.Completed = (a, st) => done.Set();
            if (!done.WaitOne(ms)) throw new TimeoutException("WinRT zaman aşımı");
        }
        if (op.Status != AsyncStatus.Completed) throw op.ErrorCode ?? new Exception("WinRT: " + op.Status);
    }
    static T Await<T>(IAsyncOperation<T> op, int ms = 5000) {
        using (var done = new ManualResetEvent(false)) {
            op.Completed = (a, st) => done.Set();
            if (!done.WaitOne(ms)) throw new TimeoutException("WinRT zaman aşımı");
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

    static string lastRadios = "";
    static void PollRadios() {
        try { string j = AdaRadios.Json(); if (j != lastRadios) { lastRadios = j; Emit(j); } } catch { }
    }

    static string lastDevBatt = "";
    static void PollDevBatt() {
        try { string j = AdaDevBatt.Json(); if (j != lastDevBatt) { lastDevBatt = j; Emit(j); } } catch { }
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

    static volatile bool hidden = false; // ada gizliyken (tam ekran) ses/mikrofon/radyo/medya yoklaması durur
    static void Command(string line) {
        line = line.Trim();
        if (line == "hidden 1" || line == "hidden 0") { hidden = line == "hidden 1"; forceMedia = true; return; }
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
        if (line.StartsWith("trim ")) { // "trimall" aşağıda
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
        if (line == "trimall") {
            // Tüm süreçlerin çalışma kümesini boşalt (erişilebilenler; yönetici süreçleri atlanır).
            // Sayfalar bekleme listesine geçer; gerekince geri gelir, veri kaybı olmaz.
            int n = 0;
            foreach (var p in System.Diagnostics.Process.GetProcesses()) {
                try {
                    IntPtr h = OpenProcess(0x0100 | 0x0400, false, p.Id);
                    if (h != IntPtr.Zero) { if (EmptyWorkingSet(h)) n++; CloseHandle(h); }
                } catch { }
                finally { p.Dispose(); }
            }
            Emit("{\"type\":\"trimmed\",\"count\":" + n + "}");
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
        if (line.StartsWith("radio ")) {
            var a = line.Split(' ');
            if (a.Length == 3) AdaRadios.Set(a[1], a[2] == "on");
            lastRadios = ""; PollRadios();
            return;
        }
        if (line == "btdevs") { Emit(AdaBt.Json()); Emit(AdaDevBatt.Paired()); return; }
        if (line == "radios") { lastRadios = ""; PollRadios(); return; }
        if (line == "wifi scan") { Emit(AdaWifi.Scan()); return; }
        if (line == "wpget") { Emit(AdaWallpaper.Json()); return; }
        if (line.StartsWith("wpset ")) { // wpset <base64 monitör kimliği> <base64 dosya>
            var a = line.Split(' ');
            if (a.Length == 3) AdaWallpaper.Set(System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(a[1])), System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(a[2])));
            return;
        }
        if (line == "wifi disconnect") { AdaWifi.Disconnect(); Thread.Sleep(800); Emit(AdaWifi.Scan()); return; }
        if (line.StartsWith("wifi connect ")) { // wifi connect <base64 ssid> [base64 şifre]
            var a = line.Split(' ');
            Func<string, string> d = x => System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(x));
            Emit(AdaWifi.Connect(d(a[2]), a.Length > 3 ? d(a[3]) : null));
            Emit(AdaWifi.Scan());
            return;
        }
        if (line == "devbatt") { lastDevBatt = ""; PollDevBatt(); return; }
        if (line == "apps") { AdaApps.ListAsync(); return; }
        if (line == "tasks") { AdaApps.EmitTasks(true); return; }
        if (line.StartsWith("launch ")) { AdaApps.Launch(System.Text.Encoding.UTF8.GetString(Convert.FromBase64String(line.Substring(7)))); return; }
        if (line.StartsWith("activate ") || line.StartsWith("minimize ")) {
            long hw; if (!long.TryParse(line.Substring(9), out hw)) return;
            if (line[0] == 'a') AdaApps.Activate(new IntPtr(hw)); else AdaApps.Minimize(new IntPtr(hw));
            return;
        }
        if (line.StartsWith("btdisc ")) {
            bool ok = AdaDevBatt.Disconnect(line.Substring(7));
            Emit("{\"type\":\"btdisc\",\"ok\":" + (ok ? "true" : "false") + "}");
            Thread.Sleep(1200); Emit(AdaDevBatt.Paired());
            return;
        }
        if (line.StartsWith("bt ")) {
            var a = line.Split(' '); int i;
            if (a.Length == 3 && int.TryParse(a[1], out i)) AdaBt.Connect(i, a[2] == "on");
            return;
        }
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

    // Yalnızca tam ekran pencere varken ölçer. game: o pencere en az bir kare üretti (video/tarayıcı değil, oyun);
    // yükleme ekranında FPS 0 olsa da pencere kapanana dek true kalır, ada gidip gelmesin
    static int fpsPid = 0, fpsLast = 0; static bool fpsGame = false, gameLast = false;
    static void PollFps() {
        int want = AdaWin.FullPid, v = 0;
        if (want != fpsPid) { fpsPid = want; fpsGame = false; if (want == 0) AdaFps.Stop(); else AdaFps.Start(want); }
        else if (want != 0) v = AdaFps.Read();
        if (v > 0) fpsGame = true;
        if (v != fpsLast || fpsGame != gameLast) { fpsLast = v; gameLast = fpsGame; Emit("{\"type\":\"fps\",\"v\":" + v + ",\"game\":" + (fpsGame ? "true" : "false") + "}"); }
    }

    public static int Main(string[] args) {
        Console.OutputEncoding = new System.Text.UTF8Encoding(false);
        for (int i = 0; i < args.Length - 1; i++) if (args[i] == "-SelfPid") int.TryParse(args[i + 1], out AdaWin.SelfPid);
        AdaWin.InitDpi(); // cam penceresi fiziksel pikselle konumlanır; stdin okunmadan önce
        AdaFps.Stop(); // zorla kapatılmışsa önceki dinleme oturumu Windows'ta açık kalır
        AdaInput.Start();
        AdaWin.StartWatcher();
        mgr = Await(GlobalSystemMediaTransportControlsSessionManager.RequestAsync());
        Emit("{\"type\":\"ready\"}");
        for (int tick = 0; ; tick++) {
            string line;
            while ((line = AdaInput.Next()) != null) {
                try { Command(line); } catch (Exception e) { Emit("{\"type\":\"error\",\"where\":\"command\",\"message\":" + J(e.Message) + "}"); }
            }
            if (AdaInput.Closed) { AdaFps.Stop(); return 0; } // Electron kapandı
            if (tick % 10 == 0) PollFps();
            if (!hidden) {
                PollVolume();
                if (tick % 5 == 0) PollMic(); // Discord vb. başka yerden susturursa da adada görünsün
                if (tick % 10 == 0) PollRadios(); // Wi-Fi / Bluetooth başka yerden açılıp kapanırsa
            }
            if (tick % 150 == 0) PollDevBatt(); // kablosuz fare / kulaklık pili, 30 sn'de bir
            else if (tick % 25 == 0 && AdaDevBatt.RazerChanged()) PollDevBatt(); // kulaklık açılıp kapanınca hemen
            if (forceMedia || (!hidden && tick % 5 == 0)) {
                forceMedia = false;
                try { PollMedia(); } catch (Exception e) { Emit("{\"type\":\"error\",\"where\":\"media\",\"message\":" + J(e.Message) + "}"); }
            }
            Thread.Sleep(200);
        }
    }
}
