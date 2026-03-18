<template>
  <section class="page">
    <h2>6.4 视频剪辑</h2>
    <p class="page-desc">使用 AVCanvas + vue-timeline-editor 实现基础轨道编辑（添加、移动、缩放、删除、分割、导出）。</p>

    <div class="panel">
      <div ref="canvasWrapRef" style="width: 100%; max-width: 900px; margin-bottom: 12px"></div>

      <div class="row">
        <label>
          素材来源
          <select v-model="clipSource">
            <option value="remote">示例素材</option>
            <option value="local">本地素材</option>
          </select>
        </label>

        <button class="btn" @click="addVideo">+ 视频</button>
        <button class="btn" @click="addAudio">+ 音频</button>
        <button class="btn" @click="addImage">+ 图片</button>
        <button class="btn" @click="addText">+ 文字</button>
      </div>

      <div class="row">
        <button class="btn ghost" @click="togglePlay">{{ playing ? '暂停' : '播放' }}</button>
        <button class="btn ghost" @click="exportVideo">导出 MP4</button>
        <button class="btn ghost" @click="deleteAction" :disabled="!activeActionId">删除片段</button>
        <button class="btn ghost" @click="splitAction" :disabled="!activeActionId">分割片段</button>
        <span>缩放</span>
        <button class="btn ghost" @click="zoomIn">-</button>
        <button class="btn ghost" @click="zoomOut">+</button>
      </div>

      <p>状态：{{ status }}</p>

      <div style="height: 240px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden">
        <TimelineEditor
          ref="timelineRef"
          v-model="rows"
          :effects="effects"
          :options="timelineOptions"
          :auto-scroll="true"
          @click-time-area="previewAt"
          @time-update="onTimelineTimeUpdate"
          @action-move-end="onActionMoveEnd"
          @action-resizing="onActionResizing"
          @click-action="onClickAction"
        >
          <template #action="{ action }">
            <div
              :style="{
                height: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                border: action.id === activeActionId ? '2px solid #ef4444' : 'none',
                boxSizing: 'border-box',
              }"
            >
              {{ action.data?.name || action.id }}
            </div>
          </template>
        </TimelineEditor>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import TimelineEditor from 'vue-timeline-editor';
import { AVCanvas } from '@webav/av-canvas';
import {
  AudioClip,
  ImgClip,
  MP4Clip,
  VisibleSprite,
  renderTxt2ImgBitmap,
} from '@webav/av-cliper';
import {
  assetUrls,
  downloadBlob,
  fetchStream,
  openLocalFile,
  streamToBlob,
} from '../../utils/demo-utils';

const clipsSrc = assetUrls(['video/bunny_0.mp4', 'audio/16kHz-1chan.mp3', 'img/bunny.png']);

const canvasWrapRef = ref(null);
const timelineRef = ref(null);
const clipSource = ref('remote');
const playing = ref(false);
const status = ref('待启动');
const previewTime = ref(0);
const activeActionId = ref('');

const rows = ref([
  { id: 'video', actions: [] },
  { id: 'audio', actions: [] },
  { id: 'image', actions: [] },
  { id: 'text', actions: [] },
]);

const effects = {
  video: { id: 'video', name: 'Video' },
  audio: { id: 'audio', name: 'Audio' },
  image: { id: 'image', name: 'Image' },
  text: { id: 'text', name: 'Text' },
};

const timelineOptions = ref({
  scale: 10,
  scaleSplitCount: 5,
  rowHeight: 44,
  startLeft: 20,
});

const actionSpriteMap = new Map();
let avCanvas = null;

function cloneRows() {
  rows.value = rows.value.map((track) => ({
    ...track,
    actions: [...track.actions],
  }));
}

function ensureCanvas() {
  if (!canvasWrapRef.value) return;
  avCanvas?.destroy();
  avCanvas = new AVCanvas(canvasWrapRef.value, {
    bgColor: '#000',
    width: 1280,
    height: 720,
  });

  avCanvas.on('timeupdate', (time) => {
    const sec = time / 1e6;
    previewTime.value = sec;
    timelineRef.value?.setTime(sec);
  });

  avCanvas.on('playing', () => {
    playing.value = true;
  });

  avCanvas.on('paused', () => {
    playing.value = false;
  });
}

onMounted(ensureCanvas);

function addSpriteToTrack(trackId, spr, name) {
  const track = rows.value.find((it) => it.id === trackId);
  if (!track) return;

  const start = spr.time.offset === 0
    ? Math.max(0, ...track.actions.map((a) => a.end)) * 1e6
    : spr.time.offset;

  spr.time.offset = start;
  if (spr.time.duration === Infinity) {
    spr.time.duration = 10e6;
  }

  const action = {
    id: `${Date.now()}-${Math.random()}`,
    start: start / 1e6,
    end: (spr.time.offset + spr.time.duration) / 1e6,
    effectId: trackId,
    data: { name },
  };

  track.actions.push(action);
  track.actions.sort((a, b) => a.start - b.start);
  actionSpriteMap.set(action.id, spr);
  cloneRows();
}

async function resolveBySource(remoteUrl, accept) {
  if (clipSource.value === 'local') {
    const f = await openLocalFile(accept);
    return { stream: f.stream(), file: f };
  }
  return { stream: await fetchStream(remoteUrl), file: null };
}

async function addVideo() {
  if (!avCanvas) return;
  const { stream } = await resolveBySource(clipsSrc[0], { 'video/*': ['.mp4', '.mov'] });
  const spr = new VisibleSprite(new MP4Clip(stream));
  await avCanvas.addSprite(spr);
  addSpriteToTrack('video', spr, '视频');
}

async function addAudio() {
  if (!avCanvas) return;
  const { stream } = await resolveBySource(clipsSrc[1], { 'audio/*': ['.m4a', '.mp3', '.wav'] });
  const spr = new VisibleSprite(new AudioClip(stream));
  await avCanvas.addSprite(spr);
  addSpriteToTrack('audio', spr, '音频');
}

async function addImage() {
  if (!avCanvas) return;
  const { stream, file } = await resolveBySource(clipsSrc[2], {
    'image/*': ['.png', '.jpg', '.jpeg', '.gif'],
  });
  const input = file && /\.gif$/i.test(file.name)
    ? { type: 'image/gif', stream }
    : stream;
  const spr = new VisibleSprite(new ImgClip(input));
  await avCanvas.addSprite(spr);
  addSpriteToTrack('image', spr, '图片');
}

async function addText() {
  if (!avCanvas) return;
  const spr = new VisibleSprite(
    new ImgClip(await renderTxt2ImgBitmap('示例文字', 'font-size: 80px; color: red;')),
  );
  await avCanvas.addSprite(spr);
  addSpriteToTrack('text', spr, '文字');
}

function previewAt(time) {
  previewTime.value = time;
  avCanvas?.previewFrame(time * 1e6);
}

function onTimelineTimeUpdate(time) {
  previewTime.value = time;
}

function onActionMoveEnd({ action }) {
  const spr = actionSpriteMap.get(action.id);
  if (!spr) return;
  spr.time.offset = action.start * 1e6;
}

function onActionResizing({ action, start, end, dir }) {
  if (dir === 'left') return;
  const spr = actionSpriteMap.get(action.id);
  if (!spr) return;
  const duration = (end - start) * 1e6;
  if (duration <= 0 || duration > spr.getClip().meta.duration) return;
  spr.time.duration = duration;
}

function onClickAction(_, payload) {
  activeActionId.value = payload.action.id;
}

function togglePlay() {
  if (!avCanvas) return;
  if (playing.value) {
    avCanvas.pause();
  } else {
    avCanvas.play({ start: previewTime.value * 1e6 });
  }
}

async function exportVideo() {
  if (!avCanvas) return;
  status.value = '导出中...';
  try {
    const com = await avCanvas.createCombinator();
    const blob = await streamToBlob(com.output());
    downloadBlob(blob, `webav-editor-${Date.now()}.mp4`);
    status.value = '导出完成';
  } catch (err) {
    status.value = `导出失败：${err?.message || err}`;
  }
}

function deleteAction() {
  if (!activeActionId.value || !avCanvas) return;
  const spr = actionSpriteMap.get(activeActionId.value);
  if (!spr) return;

  avCanvas.removeSprite(spr);
  actionSpriteMap.delete(activeActionId.value);

  for (const track of rows.value) {
    const idx = track.actions.findIndex((a) => a.id === activeActionId.value);
    if (idx >= 0) {
      track.actions.splice(idx, 1);
      break;
    }
  }

  activeActionId.value = '';
  cloneRows();
}

async function splitAction() {
  if (!activeActionId.value || !avCanvas) return;

  const currentId = activeActionId.value;
  const spr = actionSpriteMap.get(currentId);
  if (!spr) return;

  const track = rows.value.find((t) => t.actions.some((a) => a.id === currentId));
  const action = track?.actions.find((a) => a.id === currentId);
  if (!track || !action) return;

  const splitPoint = previewTime.value * 1e6 - spr.time.offset;
  if (splitPoint <= 0 || splitPoint >= spr.time.duration) return;

  const splitFn = spr.getClip().split;
  if (!splitFn) {
    status.value = '当前素材不支持分割';
    return;
  }

  const newClips = await splitFn.call(spr.getClip(), splitPoint);

  avCanvas.removeSprite(spr);
  actionSpriteMap.delete(currentId);
  track.actions = track.actions.filter((a) => a.id !== currentId);

  const durations = [splitPoint, spr.time.duration - splitPoint];
  const offsets = [spr.time.offset, spr.time.offset + splitPoint];

  for (let i = 0; i < newClips.length; i += 1) {
    const clip = newClips[i];
    const newSpr = new VisibleSprite(clip);
    if (clip instanceof ImgClip) {
      newSpr.time.duration = durations[i];
    }
    newSpr.time.offset = offsets[i];
    await avCanvas.addSprite(newSpr);
    addSpriteToTrack(track.id, newSpr, action.data?.name || '片段');
  }

  activeActionId.value = '';
  cloneRows();
}

function zoomIn() {
  timelineOptions.value = {
    ...timelineOptions.value,
    scale: timelineOptions.value.scale + 1,
  };
}

function zoomOut() {
  timelineOptions.value = {
    ...timelineOptions.value,
    scale: Math.max(1, timelineOptions.value.scale - 1),
  };
}

onBeforeUnmount(() => {
  avCanvas?.destroy();
});
</script>

