import { Icon, IconMap } from 'react-music-kit/Icon';

/** 分类展示：新增图标未列入分组时，会自动归入「其他」分组，保证全部展示 */
const GROUPS: { title: string; types: (keyof typeof IconMap)[] }[] = [
  {
    title: '播放控制',
    types: [
      'play-circle',
      'pause-circle',
      'prev',
      'next',
      'play-outlined',
      'pause-outlined',
    ],
  },
  {
    title: '音量',
    types: ['volume', 'volume-mute'],
  },
  {
    title: '播放模式',
    types: ['single', 'order', 'random', 'loop'],
  },
  {
    title: '箭头',
    types: ['arrow-down', 'arrow-up', 'arrow-left', 'arrow-right'],
  },
  {
    title: '列表 / 操作',
    types: [
      'music-list',
      'add',
      'like',
      'download',
      'delete',
      'comment',
      'close',
    ],
  },
  {
    title: '音质 / 状态角标',
    types: ['zhibo-live', 'dujia', 'hq', 'sq', 'wusun', 'mv', 'new', 'vip'],
  },
  {
    title: '锁定',
    types: ['locked', 'unlocked'],
  },
  {
    title: '其他',
    types: [
      'share',
      'history',
      'lyric',
      'search',
      'setting',
      'album',
      'collect',
    ],
  },
];

export default function Basic() {
  const grouped = new Set<string>(GROUPS.flatMap((group) => group.types));
  const others = Object.keys(IconMap).filter((type) => !grouped.has(type));
  const sections = [
    ...GROUPS,
    ...(others.length
      ? [{ title: '其他', types: others as (keyof typeof IconMap)[] }]
      : []),
  ];

  return (
    <div>
      <style>{`
        .icon-demo-grid { display: flex; flex-wrap: wrap; gap: 12px; }
        .icon-demo-item {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 96px;
          height: 76px;
          border: 1px solid #f0f0f0;
          border-radius: 8px;
          cursor: pointer;
          transition: border-color 0.2s, color 0.2s;
        }
        .icon-demo-item:hover { border-color: #1677ff; color: #1677ff; }
        .icon-demo-item svg { width: 30px; height: 30px; }
        .icon-demo-name { margin-top: 6px; font-size: 12px; color: #999; }
      `}</style>
      {sections.map((section) => (
        <section key={section.title} style={{ marginBottom: 16 }}>
          <h4 style={{ margin: '8px 0' }}>{section.title}</h4>
          <div className="icon-demo-grid">
            {section.types.map((type) => (
              <div className="icon-demo-item" key={type} title={type}>
                <Icon type={type} />
                <span className="icon-demo-name">{type}</span>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
