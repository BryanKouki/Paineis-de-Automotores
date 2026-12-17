# Motores dos carros inventados da linha Kouki e dos Acceleracers (dirigir.js), para o Engine Simulator v0.1.14a.
# Cada um sai de um motor de exemplo do Engine Simulator que já compila (assets/engines), com diâmetro, curso, biela e corte escolhidos
# para o carro, e a simulação a 10 kHz (a 20 kHz o programa não acompanha o tempo real num computador modesto).
# Uso: python kouki_motores.py [pasta do engine-sim] -> motores/kouki_<carro>.mr
import pathlib, re, sys
AQUI = pathlib.Path(__file__).resolve().parent
ES = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else AQUI.parents[1] / 'Ferramentas/engine-sim-v0.1.14a'
E = ES / 'assets/engines'
# carro do dirigir.js: (base, nome no Engine Simulator, diâmetro mm, curso mm, biela mm ou None = a da base, corte rpm, para que painel)
MOTORES = {
    'popular':        (AQUI / 'corsa_16_8v.mr', 'Kouki 1.0 8V [I4]', 70.0, 64.9, 121, 6400, '125cc e Pé-de-Boi'),
    'sedan':          (AQUI / 'vectra_22_16v.mr', 'Kouki 2.0 16V [I4]', 86.0, 86.0, 145, 6500, 'Arc e Natal'),
    'aspirado':       (E / 'atg-video-1/05_honda_vtec.mr', 'Kouki 1.8 VTEC [I4]', 81.0, 87.2, None, 8500, 'CS2'),
    'alemao':         (AQUI / 'vectra_22_16v.mr', 'Kouki 2.0 Turbo [I4]', 82.5, 92.8, 148, 6700, 'Autobahn e Cup 90s'),
    'diesel':         (AQUI / 'vectra_22_16v.mr', 'Kouki 2.8 Diesel [I4]', 94.0, 100.0, 160, 4300, 'Diesel e Offroad diesel'),
    'superesportivo': (E / 'atg-video-2/08_ferrari_f136_v8.mr', 'Kouki 3.9 V8 [virabrequim plano]', 86.5, 83.0, None, 7900, 'Berlinetta'),
    'v10':            (E / 'atg-video-2/10_lfa_v10.mr', 'Kouki 5.2 V10', 84.5, 92.8, 150, 8000, 'Super'),
    'luxo':           (E / 'atg-video-2/12_ferrari_412_t2.mr', 'Kouki 6.75 V12', 92.0, 84.6, 150, 6400, 'Cullinan'),
    'pista':          (E / 'atg-video-1/06_subaru_ej25.mr', 'Kouki 2.0 Boxer [H4]', 92.0, 75.0, None, 7600, 'Telemetry'),
    'copa':           (E / 'atg-video-2/07_gm_ls.mr', 'Kouki 6.2 V8 de corrida', 96.0, 92.0, None, 8500, 'Cup'),
    'jipe':           (E / 'bmw/M52B28.mr', 'Kouki 4.0 [I6]', 98.4, 86.7, None, 6200, 'Offroad gasolina'),
    'teku':           (E / 'atg-video-1/05_honda_vtec.mr', 'Kouki 2.0 VTEC [I4]', 87.0, 84.0, None, 9600, 'Teku'),
    'muscle':         (E / 'chevrolet/chev_truck_454.mr', 'Kouki 7.0 V8 de corrida', 108.0, 95.5, None, 9400, 'Metal Maniacs'),
    'v8':             (E / 'chevrolet/chev_truck_454.mr', 'Kouki 396 V8 [Big Block]', 104.0, 95.5, None, 6000, 'Kouki Muscle'),
}

def troca(s, padrao, novo, obrigatorio=True):
    s2, n = re.subn(padrao, novo, s, count=1)
    assert n or not obrigatorio, padrao
    return s2

def gera(carro):
    base, nome, d, c, b, corte, uso = MOTORES[carro]; s = base.read_text(encoding='utf-8')
    i = s.index('engine engine('); s = s[:i] + troca(s[i:], r'name: "[^"]*"', f'name: "{nome}"')
    s = troca(s, r'redline: [\d.]+ \* units\.rpm', f'redline: {corte} * units.rpm')
    s = troca(s, r'simulation_frequency: \d+', 'simulation_frequency: 10000', False)
    if 'label bore(' in s: s = troca(s, r'label bore\([^)]*\)', f'label bore({d} * units.mm)')
    else: s = troca(s, r'bore: [\d.]+ \* units\.(inch|mm)', f'bore: {d} * units.mm')
    if 'label stroke(' in s: s = troca(s, r'label stroke\([^)]*\)', f'label stroke({c} * units.mm)')
    else: s = troca(s, r'throw: [^,\n]+,', f'throw: {c} * units.mm / 2,')
    if b:
        if 'label rod_length(' in s: s = troca(s, r'label rod_length\([^)]*\)', f'label rod_length({b} * units.mm)')
    return f'// {nome}: motor do carro "{carro}" do dirigir.js ({uso}). Gerado por kouki_motores.py a partir de {base.name}; não editar à mão.\n' + s

if __name__ == '__main__':
    for carro in MOTORES:
        (AQUI / f'kouki_{carro}.mr').write_text(gera(carro), encoding='utf-8', newline='\n'); print('kouki_' + carro + '.mr')
