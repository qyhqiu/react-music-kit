export function applyPreservesPitch(el: HTMLMediaElement, v: boolean) {
  if ('preservesPitch' in el) (el as any).preservesPitch = v;
  if ('webkitPreservesPitch' in el) (el as any).webkitPreservesPitch = v;
  if ('mozPreservesPitch' in el) (el as any).mozPreservesPitch = v;
}
