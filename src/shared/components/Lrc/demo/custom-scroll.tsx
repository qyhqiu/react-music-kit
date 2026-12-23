import { useEffect, useState } from 'react';
import { Lrc } from 'react-music-kit';

const lyric = `[00:00.00]编曲 : Lupo Groinig
[00:01.50]感受停在我发端的指尖
[00:03.00]如何瞬间冻结时间
[00:04.50]记住望着我坚定的双眼
[00:06.00]也许已经没有明天
[00:07.50]面对浩瀚的星海
[00:09.00]我们微小得像尘埃
[00:10.50]漂浮在一片无奈
[00:12.00]缘分让我们相遇乱世以外
[00:13.50]命运却要我们危难中相爱
[00:15.00]也许未来遥远在光年之外
[00:16.50]我愿守候未知里
[00:18.00]为你等待
[00:19.50]我没想到
[00:21.00]为了你我能疯狂到
[00:22.50]山崩海啸
[00:24.00]没有你根本不想逃
[00:25.50]我的大脑
[00:27.00]为了你已经疯狂到
[00:28.50]脉搏心跳
[00:30.00]没有你根本不重要
[00:31.50]一双围在我胸口的臂弯
[00:33.00]足够抵挡 天旋地转
[00:34.50]一种执迷不放手的倔强`;

const LOOP_END_MS = 37500;

export default () => {
  const [currentTimeMs, setCurrentTimeMs] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCurrentTimeMs((t) => (t >= LOOP_END_MS ? 0 : t + 100));
    }, 100);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <Lrc
      lyric={lyric}
      currentTimeMs={currentTimeMs}
      scrollStartLine={2} // 前 2 行（片头信息）不触发滚动
      offsetY={-60} // 当前行停留在视口偏上 60px 处
    />
  );
};
