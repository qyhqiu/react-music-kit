import { useEffect, useState } from 'react';
import { KaraokeLyric } from 'react-music-kit';

const lyric = `[0,1800](0,180,0)感(180,180,0)受(360,180,0)停(540,180,0)在(720,180,0)我(900,180,0)发(1080,180,0)端(1260,180,0)的(1440,180,0)指(1620,180,0)尖
[2000,1800](2000,225,0)如(2225,225,0)何(2450,225,0)瞬(2675,225,0)间(2900,225,0)冻(3125,225,0)结(3350,225,0)时(3575,225,0)间
[4000,1800](4000,180,0)记(4180,180,0)住(4360,180,0)望(4540,180,0)着(4720,180,0)我(4900,180,0)坚(5080,180,0)定(5260,180,0)的(5440,180,0)双(5620,180,0)眼
[6000,1800](6000,225,0)也(6225,225,0)许(6450,225,0)已(6675,225,0)经(6900,225,0)没(7125,225,0)有(7350,225,0)明(7575,225,0)天
[8000,1800](8000,257,0)面(8257,257,0)对(8514,257,0)浩(8771,258,0)瀚(9029,257,0)的(9286,257,0)星(9543,257,0)海
[10000,1800](10000,225,0)我(10225,225,0)们(10450,225,0)微(10675,225,0)小(10900,225,0)得(11125,225,0)像(11350,225,0)尘(11575,225,0)埃
[12000,1800](12000,257,0)漂(12257,257,0)浮(12514,257,0)在(12771,258,0)一(13029,257,0)片(13286,257,0)无(13543,257,0)奈
[14000,1800](14000,164,0)缘(14164,163,0)分(14327,164,0)让(14491,164,0)我(14655,163,0)们(14818,164,0)相(14982,163,0)遇(15145,164,0)乱(15309,164,0)世(15473,163,0)以(15636,164,0)外`;

const LOOP_END_MS = 16000;

export default () => {
  const [currentTimeMs, setCurrentTimeMs] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      setCurrentTimeMs((t) => (t >= LOOP_END_MS ? 0 : t + 100));
    }, 100);
    return () => window.clearInterval(timer);
  }, [playing]);

  return (
    <div>
      <KaraokeLyric lyric={lyric} currentTimeMs={currentTimeMs} />
      <div
        style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 8 }}
      >
        <button type="button" onClick={() => setPlaying((p) => !p)}>
          {playing ? '暂停' : '播放'}
        </button>
        <input
          type="range"
          min={0}
          max={LOOP_END_MS}
          step={100}
          value={currentTimeMs}
          onChange={(e) => setCurrentTimeMs(Number(e.target.value))}
          style={{ flex: 1 }}
        />
        <span>{currentTimeMs}ms</span>
      </div>
    </div>
  );
};
