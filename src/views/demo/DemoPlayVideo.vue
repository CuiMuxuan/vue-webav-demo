<template>
  <section class="page">
    <h2>1.4 解码播放</h2>
    <p class="page-desc">使用 WebCodecs + canvas + Web Audio 进行播放与预览。</p>
    <div class="panel">
      <div class="row">
        <button class="btn" @click="loadClip">加载素材</button>
        <button class="btn ghost" @click="togglePlay" :disabled="!ready">{{ playing ? '暂停' : '播放' }}</button>
        <input type="file" accept="video/mp4,video/webm,video/quicktime" @change="onLocalFile" />
      </div>
      <div class="row" style="margin-top: 8px">
        <label>预览位置 {{ currentTime.toFixed(2) }}s / {{ duration.toFixed(2) }}s</label>
        <input type="range" :max="duration" min="0" step="0.1" :value="currentTime" @input="onSeek" :disabled="!ready" />
      </div>
      <p>状态：{{ status }}</p>
      <canvas ref="canvasRef" width="900" height="500"></canvas>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { MP4Clip } from '@webav/av-cliper';
import { assetUrl, fetchStream } from '../../utils/demo-utils';

const defaultUrl = assetUrl('video/bunny_0.mp4');
const localFile = ref(null);
const canvasRef = ref(null);
const ready = ref(false);
const playing = ref(false);
const duration = ref(0);
const currentTime = ref(0);
const status = ref('待加载');

let clip = null;
let timer = null;
const audioCtx = new AudioContext();
let audioSource = null;

function onLocalFile(e) {
  localFile.value = e.target.files?.[0] || null;
}

function stop() {
  if (audioSource) {
    try {
      audioSource.stop();
    } catch {}
    audioSource = null;
  }
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  playing.value = false;
}

async function loadClip() {
  stop();
  if (clip) {
    clip.destroy();
    clip = null;
  }
  status.value = '加载中...';
  const stream = localFile.value ? localFile.value.stream() : await fetchStream(defaultUrl);
  clip = new MP4Clip(stream);
  const meta = await clip.ready;
  duration.value = Math.round(meta.duration / 1e5) / 10;
  currentTime.value = 0;
  ready.value = true;
  status.value = '就绪';
  await previewAt(0);
}

async function previewAt(second) {
  if (!clip) return;
  const canvas = canvasRef.value;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const t = Math.max(0, Math.min(second, duration.value));
  currentTime.value = t;
  const { video } = await clip.tick(Math.round(t * 1e6));
  if (video) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    video.close();
  }
}

async function onSeek(e) {
  const value = Number(e.target.value);
  stop();
  await previewAt(value);
}

function togglePlay() {
  if (!clip) return;
  const canvas = canvasRef.value;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  if (playing.value) {
    stop();
    status.value = '已暂停';
    return;
  }

  let curTime = currentTime.value * 1e6;
  let startAt = 0;
  let first = true;
  status.value = '播放中';
  playing.value = true;

  timer = setInterval(async () => {
    const { state, video, audio } = await clip.tick(Math.round(curTime));
    curTime += (1000 / 30) * 1000;
    currentTime.value = curTime / 1e6;

    if (state === 'done') {
      stop();
      status.value = '播放完成';
      return;
    }

    if (video && state === 'success') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      video.close();
    }

    if (first) {
      first = false;
      return;
    }

    const len = audio?.[0]?.length || 0;
    if (!len) return;
    const buf = audioCtx.createBuffer(2, len, 48000);
    buf.copyToChannel(audio[0], 0);
    buf.copyToChannel(audio[1] || audio[0], 1);

    audioSource = audioCtx.createBufferSource();
    audioSource.buffer = buf;
    audioSource.connect(audioCtx.destination);
    startAt = Math.max(audioCtx.currentTime, startAt);
    audioSource.start(startAt);
    startAt += buf.duration;
  }, 1000 / 30);
}

onBeforeUnmount(() => {
  stop();
  clip?.destroy();
  audioCtx.close();
});
</script>

