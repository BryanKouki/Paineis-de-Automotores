# Grava no Engine Simulator e monta o som de cada motor Kouki (kouki_motores.py): gravar.py -> montar.py -> motores/sons/kouki_<carro>.js.
# Uso: python grava_kouki.py <pasta do engine-sim> [carros...]. Enquanto grava, não mexa no teclado e não deixe outro som tocando.
# As gravações (.wav) ficam fora do programa, em "Gravacoes engine-sim" na pasta do projeto.
import pathlib, subprocess, sys
from kouki_motores import MOTORES
AQUI = pathlib.Path(__file__).resolve().parent; ES = sys.argv[1]; SONS = AQUI / 'sons'; WAV = AQUI.parents[1] / 'Gravacoes engine-sim'
SONS.mkdir(exist_ok=True); WAV.mkdir(exist_ok=True)
LENTA = {'luxo': 650, 'v8': 750, 'muscle': 900, 'copa': 1000, 'diesel': 750, 'jipe': 750}   # marcha lenta esperada (o resto: 850)
for carro in sys.argv[2:] or MOTORES:
    corte = MOTORES[carro][5]; wav = WAV / f'kouki_{carro}.wav'
    r = subprocess.run([sys.executable, str(AQUI / 'gravar.py'), ES, str(AQUI / f'kouki_{carro}.mr'), str(wav), str(corte)], cwd=AQUI)
    if r.returncode: print('falhou a gravação de', carro); continue
    r = subprocess.run([sys.executable, str(AQUI / 'montar.py'), str(wav), str(SONS / f'kouki_{carro}.js'), str(LENTA.get(carro, 850)), str(corte), '500'], cwd=AQUI)
    print(carro, 'ok' if r.returncode == 0 else 'falhou a montagem', flush=True)
