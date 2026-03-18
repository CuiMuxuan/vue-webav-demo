export function assetUrl(path) {
  const base = new URL(import.meta.env.BASE_URL, window.location.origin);
  return new URL(`assets/${path}`, base).toString();
}

export function assetUrls(paths) {
  if (Array.isArray(paths)) {
    return paths.map((path) => assetUrl(path));
  }
  return Object.fromEntries(
    Object.entries(paths).map(([key, value]) => [key, assetUrl(value)]),
  );
}

export async function fetchStream(url) {
  const resp = await fetch(url);
  if (!resp.ok || !resp.body) {
    throw new Error(`加载资源失败: ${url}`);
  }
  const ct = resp.headers.get('content-type') || '';
  if (ct.includes('text/html')) {
    throw new Error(`资源返回了 HTML，路径可能不正确: ${url}`);
  }
  return resp.body;
}

export async function fetchArrayBuffer(url) {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`加载资源失败: ${url}`);
  }
  const ct = resp.headers.get('content-type') || '';
  if (ct.includes('text/html')) {
    throw new Error(`资源返回了 HTML，路径可能不正确: ${url}`);
  }
  return resp.arrayBuffer();
}

function fallbackOpenFile(accept) {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    const acceptList = [];
    Object.entries(accept || {}).forEach(([mime, exts]) => {
      acceptList.push(mime);
      if (Array.isArray(exts)) {
        acceptList.push(...exts);
      }
    });
    input.accept = acceptList.join(',');
    input.onchange = () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) {
        reject(new Error('未选择文件'));
        return;
      }
      resolve(file);
    };
    input.onerror = () => {
      input.remove();
      reject(new Error('文件选择失败'));
    };
    document.body.appendChild(input);
    input.click();
  });
}

export async function openLocalFile(accept) {
  if (window.showOpenFilePicker) {
    const [fileHandle] = await window.showOpenFilePicker({
      types: [{ accept }],
    });
    return fileHandle.getFile();
  }
  return fallbackOpenFile(accept);
}

export async function resolveStreamFromFileOrUrl(file, url) {
  if (file) {
    return file.stream();
  }
  return fetchStream(url);
}

export async function streamToBlob(stream) {
  return new Response(stream).blob();
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export async function saveStream(stream, filename) {
  if (window.showSaveFilePicker) {
    const handle = await window.showSaveFilePicker({
      suggestedName: filename,
    });
    const writer = await handle.createWritable();
    await stream.pipeTo(writer);
    return;
  }
  const blob = await streamToBlob(stream);
  downloadBlob(blob, filename);
}

export async function loadImageBitmapFromFileOrUrl(file, url) {
  const blob = file ? file : await (await fetch(url)).blob();
  return createImageBitmap(blob);
}

export async function checkWebCodecsSupported(checker) {
  try {
    return await checker();
  } catch {
    return false;
  }
}

export function formatSeconds(us) {
  return (us / 1e6).toFixed(2);
}
