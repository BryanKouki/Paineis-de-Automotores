// Launcher dos Painéis de Automotores: abre o seletor (index.html) numa janela própria e serve de ponte entre a
// multimídia dos painéis e o que está tocando no Windows (a mesma informação do controle de mídia do sistema). Também abre o Engine
// Simulator ao vivo (engine-sim\bin\engine-sim-app.exe, compilado com a escuta local) e repassa para ele o giro e o acelerador do painel.
// Para compilar no Windows 10/11, sem instalar nada: launcher\compilar.cmd
using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Sockets;
using System.Text;
using System.Threading;
using System.Windows.Forms;
using Windows.Foundation;
using Windows.Media.Control;
using Windows.Storage.Streams;

static class Launcher
{
    const string Nome = "Painéis de Automotores";
    static readonly CultureInfo Ponto = CultureInfo.InvariantCulture; // números do JSON com ponto, não vírgula
    static GlobalSystemMediaTransportControlsSessionManager gerente;

    [MTAThread]
    static void Main()
    {
        string index = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "index.html");
        if (!File.Exists(index))
        {
            MessageBox.Show("Não encontrei o index.html. O executável precisa ficar na mesma pasta dos painéis.", Nome, MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return;
        }

        // ponte da multimídia: um servidor que só este computador enxerga; a página recebe a porta pelo endereço (?ponte=)
        HttpListener ponte = null;
        int porta = 0;
        for (int p = 47613; p < 47623 && ponte == null; p++)
        {
            var l = new HttpListener();
            l.Prefixes.Add("http://localhost:" + p + "/");
            try { l.Start(); ponte = l; porta = p; } catch (HttpListenerException) { } // porta ocupada: tenta a próxima
        }
        Abrir(new Uri(index).AbsoluteUri + (ponte == null ? "" : "?ponte=" + porta));
        if (ponte == null) return; // sem ponte os painéis abrem do mesmo jeito, só sem a música do Windows

        // atende até a página avisar que fechou (/sair) ou ficar 3 minutos sem pedir nada
        while (true)
        {
            IAsyncResult pedido = ponte.BeginGetContext(null, null);
            if (!pedido.AsyncWaitHandle.WaitOne(180000)) break;
            HttpListenerContext c = ponte.EndGetContext(pedido);
            bool sair = c.Request.Url.AbsolutePath == "/sair";
            try { if (!sair) Atender(c); } catch (Exception) { try { c.Response.StatusCode = 500; } catch (Exception) { } }
            try { c.Response.Close(); } catch (Exception) { }
            if (sair) break;
        }
        ponte.Stop();
        FechaMotor();
    }

    // janela própria (sem abas nem barra de endereço) no Edge ou no Chrome; sem eles, abre no navegador padrão
    static void Abrir(string url)
    {
        var bases = new[] { Environment.GetEnvironmentVariable("ProgramFiles(x86)"), Environment.GetEnvironmentVariable("ProgramFiles"), Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) };
        foreach (string programa in new[] { @"Microsoft\Edge\Application\msedge.exe", @"Google\Chrome\Application\chrome.exe" })
            foreach (string b in bases)
            {
                if (string.IsNullOrEmpty(b)) continue;
                string exe = Path.Combine(b, programa);
                if (!File.Exists(exe)) continue;
                Process.Start(exe, "--app=\"" + url + "\" --window-size=1366,820");
                return;
            }
        Process.Start(url);
    }

    static void Atender(HttpListenerContext c)
    {
        HttpListenerResponse r = c.Response;
        r.AddHeader("Access-Control-Allow-Origin", "*"); // a página vem de file://
        r.AddHeader("Cache-Control", "no-store");
        string rota = c.Request.Url.AbsolutePath;
        r.StatusCode = 204; // comandos não devolvem conteúdo
        if (rota == "/vivo") return;
        if (rota.StartsWith("/motor")) { Motor(c, rota); return; }

        if (gerente == null) gerente = Esperar(GlobalSystemMediaTransportControlsSessionManager.RequestAsync());
        GlobalSystemMediaTransportControlsSession s = gerente.GetCurrentSession(); // o programa que o Windows considera o tocador atual
        if (s == null)
        {
            if (rota == "/agora") Texto(r, "{\"titulo\":\"\",\"artista\":\"\",\"tocando\":false,\"pos\":0,\"dur\":0,\"capa\":\"\"}");
            return;
        }
        switch (rota)
        {
            case "/agora": Texto(r, Agora(s)); break;
            case "/capa": Capa(s, r); break;
            case "/tocar": Esperar(s.TryTogglePlayPauseAsync()); break;
            case "/proxima": Esperar(s.TrySkipNextAsync()); break;
            case "/anterior": Esperar(s.TrySkipPreviousAsync()); break;
            case "/posicao":
                double t;
                if (double.TryParse(c.Request.QueryString["t"], NumberStyles.Float, Ponto, out t)) Esperar(s.TryChangePlaybackPositionAsync(TimeSpan.FromSeconds(t).Ticks));
                break;
            default: r.StatusCode = 404; break;
        }
    }

    // ---- Engine Simulator ao vivo ----
    // /motor/abre?mr=nome.mr: copia o motor da pasta motores para o engine-sim e o abre (minimizado) com ele; /motor?rpm=&acel=&liga=&vol=:
    // repassa por UDP para 127.0.0.1:47640, onde o engine-sim compilado escuta; /motor/fecha: fecha o engine-sim que a ponte abriu
    static Process motor;
    static string motorMr;
    static readonly UdpClient udp = new UdpClient();
    static void Motor(HttpListenerContext c, string rota)
    {
        HttpListenerResponse r = c.Response;
        string raiz = AppDomain.CurrentDomain.BaseDirectory, pasta = Path.Combine(raiz, "engine-sim"), bin = Path.Combine(pasta, "bin"), exe = Path.Combine(bin, "engine-sim-app.exe");
        if (rota == "/motor/abre")
        {
            string mr = Path.GetFileName(c.Request.QueryString["mr"] ?? ""); // só o nome do arquivo: a página não escolhe pasta
            string origem = Path.Combine(raiz, "motores", mr);
            if (!File.Exists(exe) || !mr.EndsWith(".mr") || !File.Exists(origem)) { Texto(r, "{\"ok\":false}"); return; }
            if (motor != null && !motor.HasExited && motorMr == mr) { Texto(r, "{\"ok\":true}"); return; }
            FechaMotor();
            string destino = Path.Combine(pasta, "assets", "engines", "paineis");
            Directory.CreateDirectory(destino);
            File.Copy(origem, Path.Combine(destino, mr), true);
            File.WriteAllText(Path.Combine(bin, "session_info.tmp"), Path.Combine("..", "assets", "engines", "paineis", mr)); // o engine-sim abre o motor da última sessão
            motor = Process.Start(new ProcessStartInfo(exe) { WorkingDirectory = bin, WindowStyle = ProcessWindowStyle.Minimized, UseShellExecute = true });
            motorMr = mr;
            Texto(r, "{\"ok\":true}");
            return;
        }
        if (rota == "/motor/fecha") { FechaMotor(); return; }
        double rpm, acel, vol;
        if (!double.TryParse(c.Request.QueryString["rpm"], NumberStyles.Float, Ponto, out rpm) || !double.TryParse(c.Request.QueryString["acel"], NumberStyles.Float, Ponto, out acel)) { r.StatusCode = 400; return; }
        byte[] b = Encoding.ASCII.GetBytes(Math.Max(0, Math.Min(20000, rpm)).ToString("0", Ponto) + " " + Math.Max(0, Math.Min(1, acel)).ToString("0.000", Ponto) + " " + (c.Request.QueryString["liga"] == "1" ? "1" : "0")
            + (double.TryParse(c.Request.QueryString["vol"], NumberStyles.Float, Ponto, out vol) ? " " + Math.Max(0, Math.Min(1, vol)).ToString("0.00", Ponto) : ""));
        udp.Send(b, b.Length, "127.0.0.1", 47640);
    }

    static void FechaMotor()
    {
        try { if (motor != null && !motor.HasExited) { motor.CloseMainWindow(); if (!motor.WaitForExit(2000)) motor.Kill(); } } catch (Exception) { }
        motor = null; motorMr = null;
    }

    static string Agora(GlobalSystemMediaTransportControlsSession s)
    {
        var m = Esperar(s.TryGetMediaPropertiesAsync());
        var t = s.GetTimelineProperties();
        bool tocando = s.GetPlaybackInfo().PlaybackStatus == GlobalSystemMediaTransportControlsSessionPlaybackStatus.Playing;
        double dur = (t.EndTime - t.StartTime).TotalSeconds, pos = (t.Position - t.StartTime).TotalSeconds;
        // a posição vale para o instante em que o programa a informou; se está tocando, soma o tempo que passou desde então
        double desde = (DateTimeOffset.Now - t.LastUpdatedTime).TotalSeconds;
        if (tocando && desde > 0 && desde < 86400) pos += desde;
        pos = dur > 0 ? Math.Max(0, Math.Min(pos, dur)) : 0; // nem todo programa informa a duração
        string capa = m.Thumbnail == null ? "" : (m.Title + "|" + m.Artist).GetHashCode().ToString("x"); // muda quando muda a música
        return "{\"titulo\":" + Json(m.Title) + ",\"artista\":" + Json(m.Artist) + ",\"tocando\":" + (tocando ? "true" : "false") +
            ",\"pos\":" + pos.ToString("0.0", Ponto) + ",\"dur\":" + dur.ToString("0.0", Ponto) + ",\"capa\":\"" + capa + "\"}";
    }

    static void Capa(GlobalSystemMediaTransportControlsSession s, HttpListenerResponse r)
    {
        IRandomAccessStreamReference miniatura = Esperar(s.TryGetMediaPropertiesAsync()).Thumbnail;
        if (miniatura == null) { r.StatusCode = 404; return; }
        using (IRandomAccessStreamWithContentType fluxo = Esperar(miniatura.OpenReadAsync()))
        using (var leitor = new DataReader(fluxo))
        {
            var bytes = new byte[fluxo.Size];
            Esperar(leitor.LoadAsync((uint)fluxo.Size));
            leitor.ReadBytes(bytes);
            r.StatusCode = 200;
            r.ContentType = fluxo.ContentType;
            r.OutputStream.Write(bytes, 0, bytes.Length);
        }
    }

    // as chamadas do Windows são assíncronas; aqui basta esperar o resultado
    static T Esperar<T>(IAsyncOperation<T> op)
    {
        while (op.Status == AsyncStatus.Started) Thread.Sleep(5);
        return op.GetResults();
    }

    static void Texto(HttpListenerResponse r, string json)
    {
        byte[] bytes = Encoding.UTF8.GetBytes(json);
        r.StatusCode = 200;
        r.ContentType = "application/json; charset=utf-8";
        r.OutputStream.Write(bytes, 0, bytes.Length);
    }

    static string Json(string s)
    {
        var sb = new StringBuilder("\"");
        foreach (char ch in s ?? "")
        {
            if (ch == '"' || ch == '\\') sb.Append('\\').Append(ch);
            else if (ch < ' ') sb.Append("\\u").Append(((int)ch).ToString("x4"));
            else sb.Append(ch);
        }
        return sb.Append('"').ToString();
    }
}
