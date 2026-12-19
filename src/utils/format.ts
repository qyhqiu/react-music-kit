/**
 * 秒 转换 时分秒  用于 定时器时间  361s => 00:06:01
 * @param value 时间 - s
 * @param fmt 格式：h/m/s 单个字母不补零，双字母补零，默认 mm:ss
 *
 */
export function formatSeconds(value: number, fmt = 'mm:ss') {
  const total = Math.max(0, Math.floor(value || 0));

  const pad = (n: number) => String(n).padStart(2, '0');
  // [不补零, 补零]
  const units: Record<string, [string, string]> = {
    h: [String(Math.floor(total / 3600)), pad(Math.floor(total / 3600))],
    m: [
      String(Math.floor((total % 3600) / 60)),
      pad(Math.floor((total % 3600) / 60)),
    ],
    s: [String(total % 60), pad(total % 60)],
  };

  return fmt.replace(/h+|m+|s+/g, (match) => {
    const [raw, padded] = units[match[0]];
    return match.length === 1 ? raw : padded;
  });
}
