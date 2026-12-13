// Generate only a trusted Facebook player URL, including for legacy session data.
export function facebookVideoUrl(videoId) {
  const id = String(videoId || '');
  return /^[1-9]\d{4,29}$/.test(id) ? `https://www.facebook.com/watch/?v=${id}` : null;
}

export function facebookEmbedUrl(videoId, orientation = 'portrait', size = null) {
  const href = facebookVideoUrl(videoId);
  if (!href) return null;
  const portrait = orientation === 'portrait';
  const params = new URLSearchParams({
    href, show_text: 'false', autoplay: 'false',
    width: String(size?.width || (portrait ? 360 : 640)),
    height: String(size?.height || (portrait ? 640 : 360)),
  });
  return `https://www.facebook.com/plugins/video.php?${params}`;
}
