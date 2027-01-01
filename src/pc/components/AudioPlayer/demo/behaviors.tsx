import { useState } from 'react';
import type { EqPresetName } from 'react-music-kit';
import {
  AudioPlayer,
  AudioVisualizer,
  KaraokeLyric,
  Lrc,
  Yrc,
} from 'react-music-kit';
import type { HistoryStorage } from 'react-music-kit/hooks';
import {
  useHistory,
  usePlaybackTimeStore,
  usePlayerActions,
  usePlayerPhysicalStore,
} from 'react-music-kit/hooks';
import { selectAudioEl, selectPlaybackTimeMs } from 'react-music-kit/selectors';

const AUDIO_SRC = 'https://storage.360buyimg.com/jdcdkh/SMB/VCG231024564.wav';

// 播放地址服务：入参歌曲、出参可播放 URL；返回 null/undefined 表示无地址
const service = () => Promise.resolve(AUDIO_SRC);

// 播放历史存储适配（业务侧 localStorage 实现；IndexedDB / wx / AsyncStorage 同理）
const webHistoryStorage: HistoryStorage = {
  getItem: (key) => {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },
  setItem: (key, value) => localStorage.setItem(key, JSON.stringify(value)),
  removeItem: (key) => localStorage.removeItem(key),
};

const defaultPlayList = [
  {
    id: 36270426,
    name: '来自天堂的魔鬼',
    duration: 245493,
    album: {
      id: 3189002,
      name: '新的心跳',
      picUrl:
        'https://img2.kuwo.cn/star/albumcover/120/s4s25/23/3583322828.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
  {
    id: 449818741,
    name: '光年之外',
    duration: 235505,
    album: {
      id: 35093341,
      name: '光年之外',
      picUrl:
        'https://p3.music.126.net/fkqFqMaEt0CzxYS-0NpCog==/18587244069235039.jpg',
    },
    artist: {
      id: 7763,
      name: 'G.E.M.邓紫棋',
    },
  },
];

const lrc = `{"t":0,"c":[{"tx":"作词: "},{"tx":"G.E.M.邓紫棋","li":"http://p1.music.126.net/fq1O8ZRT5_FHzg_uLEtUQA==/109951167773880633.jpg","or":"orpheus://nm/artist/home?id=7763&type=artist"}]}
{"t":1000,"c":[{"tx":"作曲: "},{"tx":"G.E.M.邓紫棋","li":"http://p1.music.126.net/fq1O8ZRT5_FHzg_uLEtUQA==/109951167773880633.jpg","or":"orpheus://nm/artist/home?id=7763&type=artist"}]}
{"t":2000,"c":[{"tx":"编曲: "},{"tx":"Lupo Groinig","li":"http://p1.music.126.net/t4LmN5MVB0F_WD0XCGoETg==/109951167135173538.jpg","or":"orpheus://nm/artist/home?id=29271225&type=artist"}]}
{"t":3000,"c":[{"tx":"制作人: "},{"tx":"Lupo Groinig","li":"http://p1.music.126.net/t4LmN5MVB0F_WD0XCGoETg==/109951167135173538.jpg","or":"orpheus://nm/artist/home?id=29271225&type=artist"}]}
[00:05.117]编曲 : Lupo Groinig
[00:08.726]
[00:12.512]感受停在我发端的指尖
[00:16.573]如何瞬间冻结时间
[00:23.365]记住望着我坚定的双眼
[00:27.308]也许已经没有明天
[00:32.993]
[00:33.597]面对浩瀚的星海
[00:36.394]我们微小得像尘埃
[00:38.906]漂浮在一片无奈
[00:43.288]
[00:44.684]缘分让我们相遇乱世以外
[00:50.126]命运却要我们危难中相爱
[00:55.544]也许未来遥远在光年之外
[01:00.989]我愿守候未知里
[01:03.643]为你等待
[01:04.657]
[01:05.109]我没想到
[01:06.396]为了你我能疯狂到
[01:10.571]山崩海啸
[01:11.786]没有你根本不想逃
[01:15.411]
[01:16.058]我的大脑
[01:17.327]为了你已经疯狂到
[01:21.477]脉搏心跳
[01:22.718]没有你根本不重要
[01:27.289]
[01:28.891]一双围在我胸口的臂弯
[01:32.768]足够抵挡 天旋地转
[01:39.600]一种执迷不放手的倔强
[01:43.655]足以点燃 所有希望
[01:49.561]
[01:50.029]宇宙磅礴而冷漠
[01:52.707]我们的爱微小却闪烁
[01:55.211]颠簸却如此忘我
[02:00.241]
[02:00.943]缘分让我们相遇乱世以外
[02:06.422]命运却要我们危难中相爱
[02:11.867]也许未来遥远在光年之外
[02:17.382]我愿守候未知里
[02:19.991]为你等待
[02:21.044]
[02:21.492]我没想到
[02:22.766]为了你我能疯狂到
[02:26.921]山崩海啸
[02:28.180]没有你根本不想逃
[02:31.915]
[02:32.428]我的大脑
[02:33.668]为了你已经疯狂到
[02:37.788]脉搏心跳
[02:39.124]没有你根本不重要
[02:43.023]
[02:44.121]也许航道以外
[02:49.628]是醒不来的梦
[02:56.440]乱世以外
[03:00.256]是纯粹的相拥
[03:04.872]
[03:05.035]我没想到
[03:06.538]为了你我能疯狂到
[03:10.532]山崩海啸
[03:11.871]没有你根本不想逃
[03:15.841]
[03:16.155]我的大脑
[03:17.343]为了你已经疯狂到
[03:21.483]脉搏心跳
[03:22.687]没有你根本不重要
[03:26.232]
[03:26.944]相遇乱世以外
[03:32.344]危难中相爱
[03:37.796]相遇乱世以外
[03:43.303]危难中相爱
[03:48.756]我没想到
[03:50.737]
[03:54.371]监制 : Lupo Groinig
`;

const yrc = `{"t":-1000,"c":[{"tx":"作词: "},{"tx":"G.E.M.邓紫棋","li":"http://p1.music.126.net/fq1O8ZRT5_FHzg_uLEtUQA==/109951167773880633.jpg","or":"orpheus://nm/artist/home?id=7763&type=artist"}]}
{"t":-750,"c":[{"tx":"作曲: "},{"tx":"G.E.M.邓紫棋","li":"http://p1.music.126.net/fq1O8ZRT5_FHzg_uLEtUQA==/109951167773880633.jpg","or":"orpheus://nm/artist/home?id=7763&type=artist"}]}
{"t":-500,"c":[{"tx":"编曲: "},{"tx":"Lupo Groinig","li":"http://p1.music.126.net/t4LmN5MVB0F_WD0XCGoETg==/109951167135173538.jpg","or":"orpheus://nm/artist/home?id=29271225&type=artist"}]}
{"t":-250,"c":[{"tx":"制作人: "},{"tx":"Lupo Groinig","li":"http://p1.music.126.net/t4LmN5MVB0F_WD0XCGoETg==/109951167135173538.jpg","or":"orpheus://nm/artist/home?id=29271225&type=artist"}]}
[0,12460](0,2490,0)编(2490,2490,0)曲 (4980,2490,0): (7470,2490,0)Lupo (9960,2500,0)Groinig
[12460,3800](12460,280,0)感(12740,380,0)受(13120,340,0)停(13460,380,0)在(13840,230,0)我(14070,460,0)发(14530,350,0)端(14880,240,0)的(15120,390,0)指(15510,750,0)尖
[16540,5470](16540,380,0)如(16920,210,0)何(17130,690,0)瞬(17820,1470,0)间(19290,350,0)冻(19640,230,0)结(19870,680,0)时(20550,1460,0)间
[23340,3820](23340,420,0)记(23760,310,0)住(24070,350,0)望(24420,310,0)着(24730,270,0)我(25000,460,0)坚(25460,330,0)定(25790,220,0)的(26010,430,0)双(26440,720,0)眼
[27410,5060](27410,260,0)也(27670,500,0)许(28170,600,0)已(28770,1400,0)经(30170,240,0)没(30410,440,0)有(30850,660,0)明(31510,960,0)天
[33920,2100](33920,210,0)面(34130,120,0)对(34250,350,0)浩(34600,290,0)瀚(34890,120,0)的(35010,270,0)星(35280,740,0)海
[36420,2340](36420,240,0)我(36660,160,0)们(36820,150,0)微(36970,220,0)小(37190,100,0)得(37290,370,0)像(37660,510,0)尘(38170,590,0)埃
[39040,4620](39040,180,0)漂(39220,130,0)浮(39350,1090,0)在(40440,340,0)一(40780,730,0)片(41510,150,0)无(41660,2000,0)奈
[44830,3570](44830,320,0)缘(45150,310,0)分(45460,370,0)让(45830,370,0)我(46200,230,0)们(46430,540,0)相(46970,460,0)遇(47430,150,0)乱(47580,380,0)世(47960,340,0)以(48300,100,0)外
[50230,3920](50230,400,0)命(50630,320,0)运(50950,310,0)却(51260,440,0)要(51700,270,0)我(51970,390,0)们(52360,390,0)危(52750,280,0)难(53030,230,0)中(53260,600,0)相(53860,290,0)爱
[55710,3570](55710,240,0)也(55950,410,0)许(56360,400,0)未(56760,350,0)来(57110,390,0)遥(57500,290,0)远(57790,540,0)在(58330,170,0)光(58500,260,0)年(58760,400,0)之(59160,120,0)外
[61210,2230](61210,360,0)我(61570,260,0)愿(61830,380,0)守(62210,300,0)候(62510,330,0)未(62840,450,0)知(63290,150,0)里
[63680,1290](63680,240,0)为(63920,260,0)你(64180,450,0)等(64630,340,0)待
[65070,1580](65070,550,0)我(65620,290,0)没(65910,430,0)想(66340,310,0)到
[66650,2970](66650,280,0)为(66930,180,0)了(67110,250,0)你(67360,160,0)我(67520,410,0)能(67930,530,0)疯(68460,630,0)狂(69090,530,0)到
[70600,1500](70600,510,0)山(71110,300,0)崩(71410,320,0)海(71730,370,0)啸
[72100,3010](72100,220,0)没(72320,170,0)有(72490,250,0)你(72740,340,0)根(73080,400,0)本(73480,260,0)不(73740,780,0)想(74520,590,0)逃
[76050,1510](76050,520,0)我(76570,310,0)的(76880,210,0)大(77090,470,0)脑
[77560,2920](77560,260,0)为(77820,210,0)了(78030,90,0)你(78120,400,0)已(78520,330,0)经(78850,490,0)疯(79340,650,0)狂(79990,490,0)到
[81500,1500](81500,510,0)脉(82010,270,0)搏(82280,410,0)心(82690,310,0)跳
[83000,2670](83000,220,0)没(83220,160,0)有(83380,280,0)你(83660,320,0)根(83980,390,0)本(84370,540,0)不(84910,520,0)重(85430,240,0)要
[88800,3780](88800,350,0)一(89150,360,0)双(89510,290,0)围(89800,390,0)在(90190,170,0)我(90360,480,0)胸(90840,390,0)口(91230,260,0)的(91490,380,0)臂(91870,710,0)弯
[92850,5500](92850,400,0)足(93250,260,0)够(93510,790,0)抵(94300,1280,0)挡 (95580,330,0)天(95910,390,0)旋(96300,680,0)地(96980,1370,0)转
[99710,3770](99710,390,0)一(100100,250,0)种(100350,420,0)执(100770,290,0)迷(101060,340,0)不(101400,310,0)放(101710,440,0)手(102150,240,0)的(102390,410,0)倔(102800,680,0)强
[103770,5290](103770,420,0)足(104190,300,0)以(104490,530,0)点(105020,1430,0)燃 (106450,410,0)所(106860,260,0)有(107120,830,0)希(107950,1110,0)望
[110300,2220](110300,160,0)宇(110460,170,0)宙(110630,370,0)磅(111000,230,0)礴(111230,100,0)而(111330,280,0)冷(111610,910,0)漠
[112850,2210](112850,110,0)我(112960,260,0)们(113220,140,0)的(113360,170,0)爱(113530,130,0)微(113660,270,0)小(113930,90,0)却(114020,290,0)闪(114310,750,0)烁
[115400,4520](115400,330,0)颠(115730,990,0)簸(116720,180,0)却(116900,180,0)如(117080,690,0)此(117770,250,0)忘(118020,1900,0)我
[121150,3720](121150,320,0)缘(121470,410,0)分(121880,260,0)让(122140,430,0)我(122570,240,0)们(122810,400,0)相(123210,470,0)遇(123680,220,0)乱(123900,340,0)世(124240,380,0)以(124620,250,0)外
[126650,4450](126650,210,0)命(126860,460,0)运(127320,340,0)却(127660,400,0)要(128060,300,0)我(128360,310,0)们(128670,540,0)危(129210,180,0)难(129390,240,0)中(129630,530,0)相(130160,940,0)爱
[132110,3580](132110,230,0)也(132340,380,0)许(132720,390,0)未(133110,380,0)来(133490,360,0)遥(133850,300,0)远(134150,530,0)在(134680,170,0)光(134850,270,0)年(135120,400,0)之(135520,170,0)外
[137560,2510](137560,370,0)我(137930,240,0)愿(138170,360,0)守(138530,400,0)候(138930,280,0)未(139210,380,0)知(139590,480,0)里
[140100,1210](140100,200,0)为(140300,270,0)你(140570,410,0)等(140980,330,0)待
[141480,1550](141480,490,0)我(141970,310,0)没(142280,440,0)想(142720,310,0)到
[143030,2920](143030,220,0)为(143250,60,0)了(143310,340,0)你(143650,430,0)我(144080,220,0)能(144300,510,0)疯(144810,550,0)狂(145360,590,0)到
[146940,1530](146940,520,0)山(147460,310,0)崩(147770,320,0)海(148090,380,0)啸
[148470,3150](148470,210,0)没(148680,150,0)有(148830,270,0)你(149100,400,0)根(149500,350,0)本(149850,270,0)不(150120,770,0)想(150890,730,0)逃
[152370,1570](152370,560,0)我(152930,310,0)的(153240,230,0)大(153470,470,0)脑
[153940,2900](153940,210,0)为(154150,140,0)了(154290,170,0)你(154460,450,0)已(154910,320,0)经(155230,460,0)疯(155690,660,0)狂(156350,490,0)到
[157850,1520](157850,520,0)脉(158370,280,0)搏(158650,390,0)心(159040,330,0)跳
[159370,3040](159370,220,0)没(159590,120,0)有(159710,330,0)你(160040,380,0)根(160420,350,0)本(160770,500,0)不(161270,470,0)重(161740,670,0)要
[163830,4590](163830,560,0)也(164390,1090,0)许(165480,420,0)航(165900,660,0)道(166560,650,0)以(167210,1210,0)外
[169570,4210](169570,270,0)是(169840,850,0)醒(170690,180,0)不(170870,1180,0)来(172050,360,0)的(172410,1370,0)梦
[176430,3110](176430,250,0)乱(176680,350,0)世(177030,1130,0)以(178160,1380,0)外
[180210,4670](180210,570,0)是(180780,730,0)纯(181510,750,0)粹(182260,590,0)的(182850,640,0)相(183490,1390,0)拥
[185130,1540](185130,490,0)我(185620,290,0)没(185910,430,0)想(186340,330,0)到
[186670,2910](186670,230,0)为(186900,70,0)了(186970,320,0)你(187290,260,0)我(187550,400,0)能(187950,430,0)疯(188380,680,0)狂(189060,520,0)到
[190570,1530](190570,550,0)山(191120,280,0)崩(191400,320,0)海(191720,380,0)啸
[192100,3020](192100,200,0)没(192300,160,0)有(192460,290,0)你(192750,410,0)根(193160,330,0)本(193490,250,0)不(193740,740,0)想(194480,640,0)逃
[196050,1520](196050,510,0)我(196560,330,0)的(196890,200,0)大(197090,480,0)脑
[197570,2910](197570,230,0)为(197800,80,0)了(197880,200,0)你(198080,460,0)已(198540,330,0)经(198870,310,0)疯(199180,800,0)狂(199980,500,0)到
[201500,1500](201500,500,0)脉(202000,280,0)搏(202280,410,0)心(202690,310,0)跳
[203000,3060](203000,220,0)没(203220,150,0)有(203370,330,0)你(203700,340,0)根(204040,360,0)本(204400,500,0)不(204900,470,0)重(205370,690,0)要
[207660,3320](207660,310,0)相(207970,2020,0)遇(209990,140,0)乱(210130,520,0)世(210650,220,0)以(210870,110,0)外
[213300,4120](213300,260,0)危(213560,2240,0)难(215800,140,0)中(215940,490,0)相(216430,990,0)爱
[218330,3150](218330,525,0)相(218855,525,0)遇(219380,525,0)乱(219905,525,0)世(220430,525,0)以(220955,525,0)外
[222520,1970](222520,394,0)危(222914,394,0)难(223308,394,0)中(223702,394,0)相(224096,394,0)爱
[228770,2150](228770,500,0)我(229270,270,0)没(229540,430,0)想(229970,950,0)到
[230920,4580](230920,910,0)监(231830,910,0)制 (232740,910,0): (233650,910,0)Lupo (234560,940,0)Groinig
`;

const AUDIO_ID = 'all-behaviors-demo';

type LyricType = 'lrc' | 'yrc' | 'karaoke';
const MODES = [
  'bars',
  'barWave',
  'vertLines',
  'lightning',
  'doubleLine',
  'doubleBars',
  'waves',
] as const;

type Mode = (typeof MODES)[number];

const EQ_PRESETS: { key: EqPresetName | null; label: string }[] = [
  { key: null, label: '关闭预设' },
  { key: 'rock', label: '摇滚' },
  { key: 'pop', label: '流行' },
  { key: 'classical', label: '古典' },
  { key: 'jazz', label: '爵士' },
  { key: 'vocal', label: '人声' },
  { key: 'bassBoost', label: '重低音' },
];

export default () => {
  // 主题（暗色模式：根节点挂 data-theme="dark"；dumi 文档站全局换肤写
  // data-prefers-color 同样生效——kit 双属性兼容）
  const [dark, setDark] = useState(false);

  // 可视化
  const [mode, setMode] = useState<Mode>('bars');

  // 歌词（类型 + manualScroll 手动滚动定位）
  const [type, setType] = useState<LyricType>('yrc');
  const [manualScroll, setManualScroll] = useState(false);

  // EQ（三段快捷默认关闭，预设一键启用）
  const [eqEnabled, setEqEnabled] = useState(false);
  const [eqPreset, setEqPreset] = useState<EqPresetName | null>(null);

  // 淡入淡出（开关 + 曲线）
  const [fadeEnabled, setFadeEnabled] = useState(true);
  const [fadeCurve, setFadeCurve] = useState<'linear' | 'equal-power'>(
    'equal-power',
  );

  // 播放历史（'played' 事件入库；持久化由业务注入 storage）
  const history = useHistory({
    namespace: 'demo-user',
    storage: webHistoryStorage,
    storageKey: 'app:history:demo-user',
    recentLimit: 5,
  });
  const { onSeek } = usePlayerActions(AUDIO_ID);

  const currentTimeMs = usePlaybackTimeStore(selectPlaybackTimeMs, AUDIO_ID);
  // 从物理 store 取真实的 audio 元素；AudioPlayer 需开启 crossOrigin 才能做频谱分析
  const audioEl = usePlayerPhysicalStore(selectAudioEl, AUDIO_ID);

  return (
    <div
      data-theme={dark ? 'dark' : undefined}
      style={{
        padding: 12,
        background: 'var(--music-kit-bg, #fff)',
        color: 'var(--music-kit-text, #333)',
        transition: 'background 0.2s ease',
        fontSize: 12,
      }}
    >
      {/* ===== 能力开关区 ===== */}
      <div
        style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}
      >
        <button type="button" onClick={() => setDark((v) => !v)}>
          {dark ? '☀ 亮色' : '🌙 暗色'}
        </button>
        <span>｜</span>
        <button type="button" onClick={() => setFadeEnabled((v) => !v)}>
          淡入淡出：{fadeEnabled ? '开' : '关'}
        </button>
        <button
          type="button"
          onClick={() =>
            setFadeCurve((c) => (c === 'linear' ? 'equal-power' : 'linear'))
          }
        >
          曲线：{fadeCurve}
        </button>
        <span>｜</span>
        <button type="button" onClick={() => setEqEnabled((v) => !v)}>
          EQ：{eqEnabled ? '开' : '关'}
        </button>
        {EQ_PRESETS.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => {
              setEqEnabled(true);
              setEqPreset(p.key);
            }}
            style={{ fontWeight: eqPreset === p.key ? 600 : 400 }}
          >
            {p.label}
          </button>
        ))}
        <span>｜</span>
        <button
          type="button"
          onClick={() => setManualScroll((v) => !v)}
          style={{ fontWeight: manualScroll ? 600 : 400 }}
        >
          歌词手动滚动：{manualScroll ? '开' : '关'}
        </button>
      </div>

      {/* ===== 歌词区（Lrc / Yrc / KaraokeLyric + manualScroll） ===== */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
        {(
          [
            ['lrc', 'Lrc 逐行'],
            ['yrc', 'Yrc 逐字'],
            ['karaoke', 'KaraokeLyric 跟唱'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setType(key)}
            style={{ fontWeight: type === key ? 600 : 400 }}
          >
            {label}
          </button>
        ))}
      </div>
      <div
        style={{ border: '1px solid #eee', borderRadius: 8, marginBottom: 8 }}
      >
        {type === 'lrc' && (
          <Lrc
            lyric={lrc}
            currentTimeMs={currentTimeMs}
            offsetY={true}
            manualScroll={manualScroll}
            onSeek={onSeek}
          />
        )}
        {type === 'yrc' && (
          <Yrc
            lyric={yrc}
            currentTimeMs={currentTimeMs}
            offsetY={true}
            onSeek={onSeek}
            manualScroll={manualScroll}
          />
        )}
        {type === 'karaoke' && (
          <KaraokeLyric lyric={yrc} currentTimeMs={currentTimeMs} />
        )}
      </div>

      {/* ===== 播放器（behaviors 汇聚：fade + eq + history 阈值） ===== */}
      <AudioPlayer
        service={service}
        defaultPlayList={defaultPlayList}
        audioId={AUDIO_ID}
        crossOrigin="anonymous"
        behaviors={{
          fade: {
            enabled: fadeEnabled,
            curve: fadeCurve,
            fadeInDuration: 800,
            fadeOutDuration: 600,
            switchFadeOutDuration: 300,
          },
          eq: eqEnabled
            ? { enabled: true, preset: eqPreset ?? undefined }
            : undefined,
          // 播放 3s 即达标入库（默认 30s），便于演示历史功能
          history: { minPlayMs: 3000 },
        }}
        onEvent={(event) => {
          if (event.type === 'played') {
            history.addRecord({
              song: event.song,
              playedMs: event.playedMs,
              thresholdMs: event.thresholdMs,
            });
          }
        }}
      />

      {/* ===== 可视化区 ===== */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
        {MODES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setMode(item)}
            style={{ fontWeight: mode === item ? 600 : 400 }}
          >
            {item}
          </button>
        ))}
      </div>
      <div
        style={{
          width: '100%',
          height: 140,
          background: '#0b1020',
          marginTop: 8,
        }}
      >
        <AudioVisualizer mediaEl={audioEl} mode={mode} />
      </div>

      {/* ===== 播放历史区（useHistory） ===== */}
      <div style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <strong>最近播放（播放 ≥3s 自动入库）</strong>
          <button type="button" onClick={history.clear}>
            清空
          </button>
        </div>
        <ul style={{ marginTop: 8, paddingLeft: 0, listStyle: 'none' }}>
          {history.recentList.length ? (
            history.recentList.map((item) => (
              <li key={item.song.id}>
                {item.song.name} · {item.playCount} 次 · 累计{' '}
                {Math.round(item.totalPlayedMs / 1000)}s
              </li>
            ))
          ) : (
            <li>暂无记录</li>
          )}
        </ul>
      </div>
    </div>
  );
};
