/**
 * Traduce el texto de una señal de Juego limpio. El backend lo escribe en español y lo guarda así, de modo que aquí se
 * reconoce cada forma conocida, se sacan sus números y se vuelve a armar con las plantillas `integrity.detail.*` del
 * idioma activo. Un texto que no coincida con ninguna forma se muestra tal cual (nunca se pierde información).
 */

const METRIC_BY_LABEL = {
  'Suministros ganados': 'total_supply',
  'Energía ganada': 'total_energy',
  'Experiencia de mando': 'command_xp',
}

const N = '([\\d.,]+)'

const RULES = [
  [new RegExp(`^${N} suministros a los ${N} s \\(se empieza con 600\\)$`), 'integrity.detail.openingSupply',
    (m) => ({ n: m[1], s: m[2] })],
  [new RegExp(`^${N} de energía a los ${N} s \\(se empieza con 400\\)$`), 'integrity.detail.openingEnergy',
    (m) => ({ n: m[1], s: m[2] })],
  [new RegExp(`^${N} de experiencia de mando a los ${N} s \\(4\\.º punto antes de 2:00\\)$`), 'integrity.detail.fastXp4',
    (m) => ({ n: m[1], s: m[2] })],
  [new RegExp(`^${N} de experiencia de mando a los ${N} s \\(5\\.º punto antes de 4:00\\)$`), 'integrity.detail.fastXp5',
    (m) => ({ n: m[1], s: m[2] })],
  [new RegExp(`^Poder de ${N} puntos desbloqueado a los ${N} s: (.+)$`), 'integrity.detail.earlyPower',
    (m) => ({ cost: m[1], s: m[2], power: m[3] })],
  [new RegExp(`^(.+) relanzado en ${N} s; el 99\\s?% tarda al menos ${N} s$`), 'integrity.detail.recast',
    (m) => ({ power: m[1], gap: m[2], min: m[3] })],
  [new RegExp(`^(.+) al minuto (\\d+): ${N} \\(lo normal para su líder es ${N}, el 90\\s?% queda por debajo de ${N}\\)$`),
    'integrity.detail.outlier',
    (m, t) => {
      const key = METRIC_BY_LABEL[m[1]]
      return { metric: key ? t(`integrity.metric.${key}`) : m[1], minute: m[2], value: m[3], typical: m[4], p90: m[5] }
    }],
]

/** Texto de la señal en el idioma activo. `t` es la función de traducción de useI18n. */
export function signalDetail(t, text) {
  if (!text) return ''
  for (const [re, key, params] of RULES) {
    const match = re.exec(text)
    if (match) return t(key, params(match, t))
  }
  return text
}
