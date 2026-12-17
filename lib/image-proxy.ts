// YouTube image hosts are blocked in mainland China; these subdomains relay them through the home tunnel.
const HOSTS: [RegExp, string][] = [
  [/^https:\/\/i\.ytimg\.com\//, 'https://yt.yanxuan-kr.cn/'],
  [/^https:\/\/yt3\.(ggpht|googleusercontent)\.com\//, 'https://yt3.yanxuan-kr.cn/'],
]

export function proxyImage<T extends string | undefined>(url: T): T {
  if (!url) return url
  return HOSTS.reduce((u, [from, to]) => u.replace(from, to), url as string) as T
}

export function proxyVideos<V extends { thumbnail: string }>(videos: V[]): V[] {
  return videos.map(v => ({ ...v, thumbnail: proxyImage(v.thumbnail) }))
}
