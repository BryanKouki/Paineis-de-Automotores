# Perfil do motor sintetizado em tempo real (a opção "Sintetizado" do som, no controle.js) de cada motor do Engine Simulator.
# Do .mr sai a ordem de ignição, o escapamento de cada cilindro (e o volume dele) e a resposta ao impulso do escapamento; o timbre
# (passa-baixa que abre com o giro, ruído de ar, eco do tubo) é ajustado comparando o espectro com as gravações do som.js do painel.
# Grava no fim do som.js a linha SOM_MOTOR.sintese = {...}. Uso: python sintese.py [pasta do engine-sim] (sem argumento: todos os motores)
# O mesmo cálculo, amostra por amostra, está no controle.js (classe Motor): mudou um, mudar o outro.
import base64, itertools, json, math, pathlib, re, sys, wave
import numpy as np

AQUI = pathlib.Path(__file__).resolve().parent; REPO = AQUI.parent
ES = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 and sys.argv[1] != '-' else REPO.parent / 'Ferramentas/engine-sim-v0.1.14a'
MOTORES = [('corsa_16_8v.mr', 'Painel Corsa GLS Millenium Super com conta giros/som.js'), ('kadett_20_mpfi.mr', 'Painel Kadett GLS 98/som.js'),
           ('astra_20_8v.mr', 'Painel Astra 2011 Branco/som.js'), ('vectra_22_16v.mr', 'Painel Vectra B CD Challenge/som.js'),
           ('vectra_elite_24_16v.mr', 'Painel Vectra Elite/som.js'), ('silvia_sr20de.mr', 'Painel Nissan Silvia S15/som.js'),
           ('silvia_sr20det.mr', 'Painel Nissan Silvia S15/som-r.js'), ('corsa_gt_spec.mr', 'Painel Corsa GT Spec/som.js'), ('cg_125.mr', 'Painel CG 125 2000/som.js')]
FIXO = dict(evo=130, b0=.25, var=.06, jit=.08)   # abertura do escape (graus depois da explosão), pulso sem acelerador, variação e tremor (ms)

def le_mr(arq):
    s = arq.read_text(encoding='utf-8')
    # ângulo de cada fio de ignição: "(n / m) * cycle" (fração do ciclo) ou "K * A * units.deg" / "X * units.deg" (graus)
    fio = {}
    for m in re.finditer(r'connect_wire\(wires\.wire(\d+),\s*([^)]*?\)?[^)]*?)\)\s*;?\s*$', s, re.M):
        e = m[2]; f = re.fullmatch(r'\(\s*([\d.]+)\s*/\s*([\d.]+)\s*\)\s*\*\s*cycle', e.strip())
        fio[f'wire{m[1]}'] = float(f[1]) / float(f[2]) * 720 if f else eval(e.replace('units.deg', '1'))
    vol = {m[1]: (eval(v[1]) if (v := re.search(r'audio_volume:\s*([\d.\s*]+?)\s*[,)]', m[2])) else 1.) for m in re.finditer(r'exhaust_system (\w+)\((.*?impulse_response:[^,)\n]*)', s, re.S)}
    cil = [[fio.get(m[2], 0.) % 720, vol[m[1]]] for m in re.finditer(r'exhaust_system:\s*(\w+),\s*ignition_wire:\s*wires\.(\w+)', s)]
    if len(cil) == 8 and not fio:   # o 454 pega a ordem de uma peça pronta (distribuidor GM): 1-8-4-3-6-5-7-2
        ordem = [1, 8, 4, 3, 6, 5, 7, 2]; ign = [int(m) for m in re.findall(r'ignition_wire:\s*wires\.wire(\d+)', s)]
        cil = [[ordem.index(w) * 90., v] for (_, v), w in zip(cil, ign)]
    topo = max(v for _, v in cil); cil = [[a, round(v / topo, 3)] for a, v in cil]
    nome = re.search(r'impulse_response:\s*ir_lib\.(\w+)', s)[1]
    lib = (ES / 'es/sound-library/impulse_responses.mr').read_text(encoding='utf-8')
    ir = re.search(rf'output {nome}:\s*impulse_response\(filename:\s*"([^"]+)"', lib)[1]
    return cil, ES / 'es/sound-library' / ir

def le_ir(arq):
    w = wave.open(str(arq)); x = np.frombuffer(w.readframes(w.getnframes()), '<i2')
    if w.getnchannels() > 1: x = x[::w.getnchannels()]
    return x.astype(float) / 32768, w.getframerate()

class Motor:   # igual à classe Motor do controle.js
    def __init__(s, fs, p, semente=1):
        s.fs, s.p, s.th, s.rpm, s.carga = fs, p, 0., 0., 0.; s.rng = np.random.default_rng(semente)
        s.tremor = [0.] * len(p['cil']); s.lp = [0.] * 4; s.en = [0.] * 4; s.hn = [0., 0.]; s.dc = [0., 0.]
        s.eco = np.zeros(max(1, int(round(p['tubo'] * fs / 1000)))); s.ie = 0
    def coef(s, fc):
        w = 2 * math.pi * min(fc, s.fs * .45) / s.fs; a = math.sin(w) / (2 * .7071); c = math.cos(w); a0 = 1 + a
        return ((1 - c) / 2 / a0, (1 - c) / a0, (1 - c) / 2 / a0, -2 * c / a0, (1 - a) / a0)
    def render(s, n, rpm, carga, forca=1.):
        p, fs, out = s.p, s.fs, np.zeros(n); s.rpm, s.carga = rpm, carga
        en = s.coef(300); an = math.exp(-2 * math.pi * 1800 / fs); ad = math.exp(-2 * math.pi * 20 / fs)
        for i in range(n):
            if i % 64 == 0: c = s.coef(max(60., p['fc'] * (max(s.rpm, 1) / 3000) ** p['alfa']))
            dth = s.rpm * 6 / fs; x = 0.
            for k, (a, v) in enumerate(p['cil']):
                d = (a + p['evo'] + s.tremor[k] - s.th) % 720
                if d < dth:
                    x += v * (p['b0'] + (1 - p['b0']) * s.carga) * (1 + p['var'] * s.rng.standard_normal()) * forca * (p.get('giroRef', 3000) / max(s.rpm, 300)) ** .7
                    s.tremor[k] = p['jit'] * s.rng.standard_normal() * s.rpm * 6 / 1000
            s.th = (s.th + dth) % 720
            L = s.lp; y = c[0] * x + c[1] * L[0] + c[2] * L[1] - c[3] * L[2] - c[4] * L[3]; L[1], L[0], L[3], L[2] = L[0], x, L[2], y
            E = s.en; ax = abs(x); e = en[0] * ax + en[1] * E[0] + en[2] * E[1] - en[3] * E[2] - en[4] * E[3]; E[1], E[0], E[3], E[2] = E[0], ax, E[2], e
            r = s.rng.uniform(-1, 1) * 1.732; H = s.hn; h = an * (H[1] + r - H[0]); H[0], H[1] = r, h
            v = y + h * e * p['ruido']
            if p['g']: v += p['g'] * s.eco[s.ie]; s.eco[s.ie] = v; s.ie = (s.ie + 1) % len(s.eco)
            D = s.dc; o = ad * (D[1] + v - D[0]); D[0], D[1] = v, o
            out[i] = o * p['ganho']
        return out

def bandas(x, fs):
    N = 8192; f = np.fft.rfftfreq(N, 1 / fs); P = np.zeros(len(f)); k = 0
    for i in range(0, len(x) - N, 1024): P += np.abs(np.fft.rfft(x[i:i + N] * np.hanning(N))) ** 2; k += 1
    cent = 80 * 2 ** np.arange(0, 6.9, 1 / 6); b = np.array([10 * np.log10(P[(f >= c / 2 ** (1 / 12)) & (f < c * 2 ** (1 / 12))].mean() / max(k, 1) + 1e-12) for c in cent])
    return b - b.mean()

def ouve(p, ir, rpm, fs=44100, seg=1.6):
    m = Motor(fs, p); m.rpm = rpm; seco = m.render(int(seg * fs), rpm, 1.)
    return np.convolve(seco, ir)[:len(seco)]

def preparo(p, rpm, fs=44100, seg=1.6):
    """trem de pulsos e ruído de ar (já multiplicado pelo envelope), com o rpm parado: o que não muda com o timbre"""
    m = Motor(fs, {**p, 'fc': 1e4, 'alfa': 0, 'ruido': 0, 'g': 0, 'tubo': 1, 'ganho': 1}); m.rpm = rpm; n = int(seg * fs)
    x = np.zeros(n); ne = np.zeros(n); en = m.coef(300); an = math.exp(-2 * math.pi * 1800 / fs); E = [0.] * 4; H = [0., 0.]
    for i in range(n):
        dth = rpm * 6 / fs; v = 0.
        for k, (a, vol) in enumerate(p['cil']):
            if (a + p['evo'] + m.tremor[k] - m.th) % 720 < dth:
                v += vol * (1 + p['var'] * m.rng.standard_normal()); m.tremor[k] = p['jit'] * m.rng.standard_normal() * rpm * 6 / 1000
        m.th = (m.th + dth) % 720; x[i] = v
        ax = abs(v); e = en[0] * ax + en[1] * E[0] + en[2] * E[1] - en[3] * E[2] - en[4] * E[3]; E[1], E[0], E[3], E[2] = E[0], ax, E[2], e
        r = m.rng.uniform(-1, 1) * 1.732; h = an * (H[1] + r - H[0]); H[0], H[1] = r, h; ne[i] = h * e
    return x, ne

def espectro(p, F, rpm, fs=44100):
    """a mesma cadeia do Motor, no domínio da frequência (filtros lineares): passa-baixa no pulso, ruído, eco do tubo, corte da média, resposta ao impulso.
    F = (X, NE, IR, n, z, tamanho): as transformadas já feitas uma vez por giro (preparo_f)"""
    X, NE, IRf, n, z, m = F
    b0, b1, b2, a1, a2 = Motor(fs, {**p, 'tubo': 1}).coef(max(60., p['fc'] * (rpm / 3000) ** p['alfa']))
    Hlp = (b0 + b1 * z + b2 * z * z) / (1 + a1 * z + a2 * z * z); d = max(1, int(round(p['tubo'] * fs / 1000)))
    Hc = 1 / (1 - p['g'] * z ** d) if p['g'] else 1; ad = math.exp(-2 * math.pi * 20 / fs); Hd = ad * (1 - z) / (1 - ad * z)
    return np.fft.irfft((X * Hlp + p['ruido'] * NE) * Hc * Hd * IRf, n)[:m]

def preparo_f(x, ne, ir, fs=44100):
    n = 1 << int(np.ceil(np.log2(len(x) + len(ir)))); z = np.exp(-1j * 2 * np.pi * np.fft.rfftfreq(n, 1 / fs) / fs)
    return np.fft.rfft(x, n), np.fft.rfft(ne, n), np.fft.rfft(ir, n), n, z, len(x)

if __name__ == '__main__':
    so = sys.argv[2:]   # nomes de .mr para refazer só esses
    for mr, som in MOTORES:
        if so and mr not in so: continue
        cil, arq_ir = le_mr(AQUI / mr); ir, taxa_ir = le_ir(arq_ir); assert taxa_ir == 44100, arq_ir
        js = (REPO / som).read_text(encoding='utf-8'); js = re.sub(r'\n// motor no Engine Simulator ao vivo.*\nSOM_MOTOR\.mr = .*;\n?', '\n', js); js = re.sub(r'\n// motor sintetizado em tempo real.*\nSOM_MOTOR\.sintese = .*\n?$', '\n', js)
        taxa = int(re.search(r'taxa:\s*(\d+)', js)[1]); grav = {int(g): np.frombuffer(base64.b64decode(b), '<i2') / 32768 for g, b in re.findall(r'\[(\d+), "([^"]+)"\]', js)}
        giros = sorted(grav); alvos = [giros[round(q * (len(giros) - 1))] for q in (.3, .55, .85)]
        base = {**FIXO, 'cil': cil, 'giroRef': alvos[1]}; prep = {r: preparo_f(*preparo(base, r), ir) for r in alvos}; alvo = {g: bandas(grav[g], taxa) for g in alvos}
        melhor = None
        for fc, alfa, ruido, (tubo, g) in itertools.product((150, 200, 300, 450, 650, 900), (.3, .6, .9), (.1, .2, .3, .5, .8), ((1, 0), (2, .4), (3, .6), (4.5, .4), (6, .5))):
            p = {**base, 'fc': fc, 'alfa': alfa, 'ruido': ruido, 'tubo': tubo, 'g': g, 'ganho': 1}
            e = np.mean([np.sqrt(np.mean((bandas(espectro(p, prep[r], r)[::44100 // taxa], taxa) - alvo[r]) ** 2)) for r in alvos])
            if melhor is None or e < melhor[0]: melhor = (e, p)
        e, p = melhor; meio = alvos[1]
        exato = ouve(p, ir, meio); e2 = np.sqrt(np.mean((bandas(exato[::44100 // taxa], taxa) - alvo[meio]) ** 2))   # conferência amostra por amostra
        p['ganho'] = float(np.sqrt(np.mean(grav[meio] ** 2)) / np.sqrt(np.mean(exato ** 2)))
        q = np.clip(np.round(ir / np.abs(ir).max() * 32767), -32768, 32767).astype('<i2'); p['ganho'] = round(p['ganho'] * np.abs(ir).max() * .6, 6)   # 60%: o pulso tem picos mais altos que a gravação nivelada
        p = {**p, 'ir': base64.b64encode(q.tobytes()).decode(), 'irTaxa': taxa_ir}
        (REPO / som).write_text(js.rstrip('\n') + '\n// motor sintetizado em tempo real (motores/sintese.py): ordem de ignição, escapamentos e timbre ajustado a este som\nSOM_MOTOR.sintese = ' + json.dumps(p, separators=(',', ':')) + f";\n// motor no Engine Simulator ao vivo (o launcher abre este .mr da pasta motores)\nSOM_MOTOR.mr = '{mr}';\n", encoding='utf-8', newline='\n')
        print(f'{mr}: {len(cil)} cil, erro {e:.1f} dB (exato no meio {e2:.1f}), fc {p["fc"]} alfa {p["alfa"]} ruido {p["ruido"]} tubo {p["tubo"]}/{p["g"]} ganho {p["ganho"]}', flush=True)
