# Grava o som de um motor no Engine Simulator compilado do programa (pasta engine-sim), sem teclado e sem tocar nada: o motor é comandado
# pela mesma conexão do modo ao vivo (UDP 127.0.0.1:47640) e o som sai direto num arquivo (PAINEIS_GRAVA, com PAINEIS_MUDO=1).
# Faz o mesmo roteiro do gravar.py (partida, marcha lenta, subida de giro com o acelerador no fundo, acelerador solto) e grava o .wav e o
# .json das etapas que o montar.py usa. A janela abre minimizada e não precisa ficar na frente. O roteiro anda no relógio do som
# (o tamanho do arquivo), porque com motor pesado o simulador gera o som mais devagar que o tempo real.
# Uso: python grava_aovivo.py <motor.mr> <saida.wav> <giro máximo> [marcha lenta]
import json, os, pathlib, shutil, socket, subprocess, sys, tempfile, time, wave
import numpy as np
AQUI = pathlib.Path(__file__).resolve().parent; ES = AQUI.parent / 'engine-sim'; TAXA = 44100
motor, saida, giro_max = pathlib.Path(sys.argv[1]), sys.argv[2], float(sys.argv[3]); lenta = float(sys.argv[4]) if len(sys.argv) > 4 else 850

destino = ES / 'assets' / 'engines' / 'paineis'; destino.mkdir(parents=True, exist_ok=True); shutil.copy(motor, destino / motor.name)
(ES / 'bin' / 'session_info.tmp').write_text(os.path.join('..', 'assets', 'engines', 'paineis', motor.name))   # o motor que ele abre
bruto = pathlib.Path(tempfile.mkdtemp()) / 'som.raw'
ambiente = {**os.environ, 'PAINEIS_GRAVA': str(bruto), 'PAINEIS_MUDO': '1'}
si = subprocess.STARTUPINFO(); si.dwFlags |= subprocess.STARTF_USESHOWWINDOW; si.wShowWindow = 7   # minimizada, sem roubar o foco
app = subprocess.Popen([str(ES / 'bin' / 'engine-sim-app.exe')], cwd=str(ES / 'bin'), env=ambiente, startupinfo=si)
u = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
agora = lambda: (bruto.stat().st_size // 2) / TAXA if bruto.exists() else 0.0   # posição no som (s): o tamanho do arquivo
def manda(rpm, acel, liga, seg):   # segura o comando por 'seg' segundos DE SOM (o simulador pode andar mais devagar que o relógio)
    fim = agora() + seg; limite = time.time() + 30 + 20 * seg
    while agora() < fim:
        if time.time() > limite or app.poll() is not None: raise SystemExit(f'o som parou de sair (em {agora():.1f} s)')
        u.sendto(f'{rpm:.0f} {acel:.3f} {1 if liga else 0}'.encode(), ('127.0.0.1', 47640)); time.sleep(.02)
try:
    for _ in range(300):
        time.sleep(.1)
        if app.poll() is not None: raise SystemExit(f'o Engine Simulator fechou (código {app.returncode})')
        if agora() > 1: break
    time.sleep(5)                                                  # o motor carrega e o som estabiliza
    marcas = {}; t0 = agora()
    manda(0, 0, False, 1)
    marcas['partida'] = agora() - t0; manda(240, 0, True, 1.6)      # motor de partida: o dinamômetro gira o motor devagar
    manda(lenta, .02, True, 5); marcas['lenta'] = agora() - t0; manda(lenta, .02, True, 6)   # marcha lenta
    marcas['subida'] = agora() - t0; rpm = lenta                    # acelerador no fundo, subindo 500 rpm por segundo até o limite
    while rpm < giro_max: manda(rpm, 1, True, .05); rpm += 25
    manda(giro_max, 1, True, .8)
    marcas['solta'] = agora() - t0                                  # acelerador solto: o giro cai até a lenta
    while rpm > lenta: manda(rpm, 0, True, .05); rpm -= 75
    manda(lenta, .02, True, 2.5); marcas['fim'] = agora() - t0
finally:
    try: u.sendto(b'0 0 0', ('127.0.0.1', 47640))
    except OSError: pass
    app.terminate()
    try: app.wait(5)
    except subprocess.TimeoutExpired: app.kill()
som = np.frombuffer(bruto.read_bytes(), '<i2').astype(float)[int(t0 * TAXA):int((t0 + marcas['fim']) * TAXA)]
pico = float(np.abs(som).max()) or 1
with wave.open(saida, 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(TAXA); w.writeframes((som / pico * 32000).astype('<i2').tobytes())
json.dump({k: round(v, 2) for k, v in marcas.items()}, open(saida[:-4] + '.json', 'w'))
print('gravado', saida, round(len(som) / TAXA, 1), 's', {k: round(v, 2) for k, v in marcas.items()})
