// 伙伴台词与读题共用酷霸之子的音高、音色和停顿，操作提示可单独加快。
export function jrFilters(speed = 1) {
  const pitch = .84;
  return [
    'aresample=24000', 'asetrate=' + Math.round(24000 * pitch), 'aresample=24000',
    'equalizer=f=420:t=q:w=1.15:g=1.6', 'equalizer=f=5200:t=q:w=1.2:g=-1.5',
    'silenceremove=stop_periods=-1:stop_duration=0.29:stop_threshold=-48dB:stop_silence=0.15',
    'atempo=' + speed / pitch,
  ];
}
