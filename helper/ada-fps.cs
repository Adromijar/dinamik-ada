// Tam ekran oyunun FPS'i: Windows'un kare olaylarını (ETW, PresentMon'un yöntemi) dinler; oyuna dokunmaz, içine bir şey yüklemez.
// Yönetici ya da "Performance Log Users" üyeliği ister; yoksa Start sessizce false döner.
// shortcut: yalnızca DXGI (DX10-12) ve D3D9 sayılır, Vulkan/OpenGL oyunlarında FPS çıkmaz; gerekirse DxgKrnl Present (184) eklenir.
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Threading;

public static class AdaFps {
    const string Name = "DinamikAda-FPS";
    static readonly Guid Dxgi = new Guid("CA11C036-0102-4A2D-A6AD-F03CFED5D3C9");
    static readonly Guid D3d9 = new Guid("783ACA0A-790E-4D7F-8451-AA850511C6B9");

    [DllImport("advapi32.dll", CharSet = CharSet.Unicode)] static extern uint StartTrace(out ulong h, string name, IntPtr props);
    [DllImport("advapi32.dll", CharSet = CharSet.Unicode)] static extern uint ControlTrace(ulong h, string name, IntPtr props, uint code);
    [DllImport("advapi32.dll")] static extern uint EnableTraceEx2(ulong h, ref Guid provider, uint code, byte level, ulong any, ulong all, uint timeout, IntPtr prm);
    [DllImport("advapi32.dll", CharSet = CharSet.Unicode)] static extern ulong OpenTrace(IntPtr logfile);
    [DllImport("advapi32.dll")] static extern uint ProcessTrace(ulong[] h, uint n, IntPtr start, IntPtr end);
    [DllImport("advapi32.dll")] static extern uint CloseTrace(ulong h);
    delegate void RecordCb(IntPtr rec);
    static readonly RecordCb cb = OnRecord; // çöp toplayıcı almasın

    class Chain { public int N; public long First, Last; }
    static readonly Dictionary<long, Chain> chains = new Dictionary<long, Chain>(); // takas zinciri başına sayaç
    static volatile int pid;
    static ulong trace;

    static IntPtr Props() {
        const int size = 120 + 2 * 64;
        IntPtr p = Marshal.AllocHGlobal(size);
        for (int i = 0; i < size; i += 4) Marshal.WriteInt32(p, i, 0);
        Marshal.WriteInt32(p, 0, size);        // Wnode.BufferSize
        Marshal.WriteInt32(p, 40, 1);          // zaman kaynağı: QPC
        Marshal.WriteInt32(p, 44, 0x20000);    // WNODE_FLAG_TRACED_GUID
        Marshal.WriteInt32(p, 48, 16);         // arabellek (KB)
        Marshal.WriteInt32(p, 64, 0x100);      // EVENT_TRACE_REAL_TIME_MODE
        Marshal.WriteInt32(p, 68, 1);          // FlushTimer (sn)
        Marshal.WriteInt32(p, 116, 120);       // LoggerNameOffset
        return p;
    }

    // Yalnızca bu sürecin, yalnızca "Present başladı" olayı: süzme olayı üreten süreçte yapılır, gerisi hiç yazılmaz
    static uint Enable(ulong h, Guid provider, ushort id, int target) {
        IntPtr m = Marshal.AllocHGlobal(48 + 32 + 4 + 8);
        try {
            for (int i = 0; i < 92; i += 4) Marshal.WriteInt32(m, i, 0);
            IntPtr desc = m + 48, pidData = m + 80, idData = m + 84;
            Marshal.WriteInt32(m, 0, 2);                         // ENABLE_TRACE_PARAMETERS_VERSION_2
            Marshal.WriteIntPtr(m, 32, desc); Marshal.WriteInt32(m, 40, 2);
            Marshal.WriteInt64(desc, 0, pidData.ToInt64()); Marshal.WriteInt32(desc, 8, 4); Marshal.WriteInt32(desc, 12, unchecked((int)0x80000004)); // PID
            Marshal.WriteInt64(desc, 16, idData.ToInt64()); Marshal.WriteInt32(desc, 24, 6); Marshal.WriteInt32(desc, 28, unchecked((int)0x80000200)); // olay kimliği
            Marshal.WriteInt32(pidData, target);
            Marshal.WriteByte(idData, 0, 1); Marshal.WriteInt16(idData, 2, 1); Marshal.WriteInt16(idData, 4, (short)id);
            return EnableTraceEx2(h, ref provider, 1, 5, 0, 0, 0, m);
        } finally { Marshal.FreeHGlobal(m); }
    }

    static void OnRecord(IntPtr r) {
        if (Marshal.ReadInt32(r, 12) != pid) return;
        int len = (ushort)Marshal.ReadInt16(r, 86);
        if (len < 12) return;
        IntPtr data = Marshal.ReadIntPtr(r, 96);
        if (Marshal.ReadInt16(r, 40) == 42 && (Marshal.ReadInt32(data, 8) & 1) != 0) return; // DXGI_PRESENT_TEST: kare değil (D3D9'da aynı bit başka anlamda)
        long key = Marshal.ReadInt64(data), t = Marshal.ReadInt64(r, 16);
        lock (chains) {
            Chain c;
            if (!chains.TryGetValue(key, out c)) { chains[key] = new Chain { First = t, Last = t }; return; }
            c.N++; c.Last = t;
        }
    }

    public static uint LastError;
    public static int Target { get { return pid; } }

    public static bool Start(int target) {
        Stop(); // önceki oyun ya da çökmeden kalan oturum
        IntPtr p = Props(), log = IntPtr.Zero, name = IntPtr.Zero;
        try {
            ulong h;
            if ((LastError = StartTrace(out h, Name, p)) != 0) return false;
            uint a = Enable(h, Dxgi, 42, target), b = Enable(h, D3d9, 1, target);
            if (a != 0 && b != 0) { LastError = a; Stop(); return false; }
            log = Marshal.AllocHGlobal(448);
            for (int i = 0; i < 448; i += 4) Marshal.WriteInt32(log, i, 0);
            name = Marshal.StringToHGlobalUni(Name);
            Marshal.WriteIntPtr(log, 8, name);
            Marshal.WriteInt32(log, 28, 0x10000100); // gerçek zamanlı + EVENT_RECORD
            Marshal.WriteIntPtr(log, 424, Marshal.GetFunctionPointerForDelegate(cb));
            ulong t = OpenTrace(log);
            if (t == ulong.MaxValue) { LastError = (uint)Marshal.GetLastWin32Error(); Stop(); return false; }
            pid = target; trace = t;
            new Thread(() => ProcessTrace(new[] { t }, 1, IntPtr.Zero, IntPtr.Zero)) { IsBackground = true }.Start();
            return true;
        } finally { Marshal.FreeHGlobal(p); if (log != IntPtr.Zero) Marshal.FreeHGlobal(log); if (name != IntPtr.Zero) Marshal.FreeHGlobal(name); }
    }

    public static void Stop() {
        pid = 0;
        IntPtr p = Props();
        try { ControlTrace(0, Name, p, 1); } finally { Marshal.FreeHGlobal(p); }
        if (trace != 0) { CloseTrace(trace); trace = 0; }
        lock (chains) chains.Clear();
    }

    // Son okumadan beri en çok kare üreten zincirin FPS'i; kare yoksa 0
    public static int Read() {
        double best = 0;
        lock (chains) {
            foreach (var c in chains.Values) {
                if (c.N > 0 && c.Last > c.First) best = Math.Max(best, c.N * 1e7 / (c.Last - c.First));
                c.First = c.Last; c.N = 0;
            }
        }
        return (int)Math.Round(best);
    }
}
