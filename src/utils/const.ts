const escapeRegExp = (str: string) =>
  str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @description 从 url 中获取指定 query 参数的值
 * @param name 参数名
 * @param url 目标 url，默认为当前页面 location.search
 * @returns 参数值，不存在时返回空字符串
 */
export const getQueryParams = (name: string, url?: string): string => {
  const rawQuery =
    url ?? (typeof window === 'undefined' ? '' : window.location.search);
  // 取第一个 "?" 之后的内容作为 query 串
  // 注意：参数值中可能包含未编码的 "?"（如 ?redirect=http://x.com?a=1），
  // 按最后一个 "?" 切分会把前面的参数全部丢掉
  const queryStart = rawQuery.indexOf('?');
  const query = queryStart === -1 ? rawQuery : rawQuery.slice(queryStart + 1);
  const reg = new RegExp(`(^|&)${escapeRegExp(name)}=([^&]*)(&|$)`);
  const matched = query.match(reg);

  if (matched === null) return '';

  try {
    return decodeURIComponent(matched[2].replace(/\+/g, ' '));
  } catch (error) {
    return matched[2];
  }
};

export const isDebug = getQueryParams('debug') === 'true';
