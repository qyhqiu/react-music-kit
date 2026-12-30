import { message } from 'antd';
import { useState } from 'react';
import { Icon, IconMap } from 'react-music-kit/icons';

type IconType = keyof typeof IconMap;

/** 可切换状态的图标，单独处理 */
const ACTION_ICONS: IconType[] = [
  'wave-playing',
  'play-to-pause-outlined',
  'play-to-pause-circle',
  'play-to-pause-solid',
  'lock-to-unlocked',
  'like-to-disLike',
  'favorite-star',
];

/** 静态展示分组，不再包含可操作图标 */
const GROUPS: { title: string; types: IconType[] }[] = [
  {
    title: '播放控制',
    types: [
      'play-circle',
      'pause-circle',
      'prev',
      'next',
      'play-outlined',
      'pause-outlined',
      'play-solid',
      'pause-solid',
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
      'like-fill',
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
      'lyric-1',
      'search',
      'setting',
      'album',
      'collect',
      'comment-count',
      'collect-fill',
      'info',
      'folder-add',
      'downloaded',
      'tv-play',
      'music-wave',
      'headphones-wave',
      'clock',
      'device-switch',
      'speedometer',
      'singer',
    ],
  },
];

/** 复制文本，带降级方案 */
async function copyToClipboard(text: string) {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.style.position = 'fixed';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand('copy');
  document.body.removeChild(textarea);
}

/** 可操作图标单独模块：点击切换 active 状态并复制当前 Icon 元素 */
function CanActionIcon({
  type,
  onCopy,
}: {
  type: IconType;
  onCopy: (code: string) => void;
}) {
  const [isActive, setIsActive] = useState(false);

  const handleClick = () => {
    const nextActive = !isActive;
    setIsActive(nextActive);

    const code = `<Icon type="${type}"${nextActive ? ' active' : ''} />`;
    onCopy(code);
  };

  return (
    <button
      type="button"
      className={`icon-demo-item icon-demo-action ${
        isActive ? 'is-active' : ''
      }`}
      onClick={handleClick}
      title={`点击切换并复制 ${type}`}
      aria-pressed={isActive}
    >
      <Icon type={type} active={isActive} />
      <span className="icon-demo-name">{type}</span>
      <span className="icon-demo-state">
        {isActive ? 'active' : 'inactive'}
      </span>
    </button>
  );
}

export default function Basic() {
  const [messageApi, contextHolder] = message.useMessage();

  const handleCopy = async (code: string) => {
    try {
      await copyToClipboard(code);
      messageApi.success({
        content: `已复制：${code}`,
        key: 'icon-copy',
      });
    } catch {
      messageApi.error({
        content: '复制失败，请手动复制',
        key: 'icon-copy',
      });
    }
  };

  const grouped = new Set<IconType>([
    ...ACTION_ICONS,
    ...GROUPS.flatMap((group) => group.types),
  ]);

  const others = (Object.keys(IconMap) as IconType[]).filter(
    (type) => !grouped.has(type),
  );

  const sections = others.length
    ? [...GROUPS, { title: '未分组', types: others }]
    : GROUPS;

  return (
    <div>
      {contextHolder}

      <style>{`
        .icon-demo-grid {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
        }

        .icon-demo-item {
          display: inline-flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          width: 126px;
          height: 88px;
          padding: 0;
          border: 1px solid #f0f0f0;
          border-radius: 8px;
          background: #fff;
          color: inherit;
          font: inherit;
          cursor: pointer;
          transition: border-color 0.2s, color 0.2s, transform 0.1s;
        }

        .icon-demo-item:hover {
          border-color: #1677ff;
          color: #1677ff;
        }

        .icon-demo-item:active {
          transform: scale(0.98);
        }

        .icon-demo-item svg {
          width: 30px;
          height: 30px;
        }

        .icon-demo-name {
          margin-top: 6px;
          font-size: 12px;
          color: #999;
        }

        .icon-demo-state {
          margin-top: 2px;
          font-size: 11px;
          color: #bbb;
        }

        .icon-demo-action.is-active {
          border-color: #1677ff;
          color: #1677ff;
        }

        .icon-demo-action.is-active .icon-demo-state {
          color: #1677ff;
        }
      `}</style>

      {/* 可操作图标单独模块 */}
      <section style={{ marginBottom: 16 }}>
        <h4 style={{ margin: '8px 0' }}>
          可操作
          <span style={{ fontSize: 12, color: '#999', fontWeight: 400 }}>
            （点击切换效果并复制）
          </span>
        </h4>
        <div className="icon-demo-grid">
          {ACTION_ICONS.map((type) => (
            <CanActionIcon key={type} type={type} onCopy={handleCopy} />
          ))}
        </div>
      </section>

      {/* 静态图标分组 */}
      {sections.map((section) => (
        <section key={section.title} style={{ marginBottom: 16 }}>
          <h4 style={{ margin: '8px 0' }}>{section.title}</h4>
          <div className="icon-demo-grid">
            {section.types.map((type) => (
              <button
                type="button"
                className="icon-demo-item"
                key={type}
                title={`点击复制 <Icon type="${type}" />`}
                onClick={() => handleCopy(`<Icon type="${type}" />`)}
              >
                <Icon type={type} />
                <span className="icon-demo-name">{type}</span>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
