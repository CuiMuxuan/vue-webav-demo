<template>
  <section class="page">
    <h2>4.2 直播录制</h2>
    <p class="page-desc">在 AVCanvas 中添加素材并实时录制。</p>
    <div class="panel">
      <div class="row">
        <button class="btn" @click="addCamera">Camera & Mic</button>
        <button class="btn" @click="addScreen">Share Screen</button>
        <button class="btn" @click="addImage">Image</button>
        <button class="btn" @click="addVideo">Video</button>
        <button class="btn" @click="addAudio">Audio</button>
        <button class="btn" @click="addText">Text</button>
      </div>
      <hr />
      <div class="row">
        <button class="btn" @click="startRecord" :disabled="recording">Start Record</button>
        <button class="btn ghost" @click="stopRecord" :disabled="!recording">Stop Record</button>
      </div>
      <p>{{ status }}</p>
      <div ref="wrapRef" style="width: 900px; height: 500px; position: relative"></div>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { AVCanvas } from '@webav/av-canvas';
import {
  ImgClip,
  MediaStreamClip,
  VisibleSprite,
  renderTxt2ImgBitmap,
} from '@webav/av-cliper';
import { AVRecorder } from '@webav/av-recorder';
import { downloadBlob, openLocalFile, streamToBlob } from '../../utils/demo-utils';

const wrapRef = ref(null);
const status = ref('待启动');
const recording = ref(false);

let avCanvas = null;
let recorder = null;
let recordPromise = null;

onMounted(() => {
  if (!wrapRef.value) return;
  avCanvas = new AVCanvas(wrapRef.value, {
    bgColor: '#333',
    width: 1920,
    height: 1080,
  });
  avCanvas.play({ start: 0, end: Infinity });
});

async function addCamera() {
  if (!avCanvas) return;
  const ms = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  await avCanvas.addSprite(new VisibleSprite(new MediaStreamClip(ms)));
}

async function addScreen() {
  if (!avCanvas) return;
  const ms = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  await avCanvas.addSprite(new VisibleSprite(new MediaStreamClip(ms)));
}

async function addImage() {
  if (!avCanvas) return;
  const file = await openLocalFile({ 'image/*': ['.png', '.gif', '.jpeg', '.jpg'] });
  const opts = /\.gif$/i.test(file.name)
    ? { type: 'image/gif', stream: file.stream() }
    : file.stream();
  await avCanvas.addSprite(new VisibleSprite(new ImgClip(opts)));
}

async function addVideo() {
  if (!avCanvas) return;
  const file = await openLocalFile({ 'video/*': ['.webm', '.mp4', '.mov', '.mkv'] });
  const video = document.createElement('video');
  video.src = URL.createObjectURL(file);
  video.loop = true;
  video.autoplay = true;
  await video.play();
  await avCanvas.addSprite(new VisibleSprite(new MediaStreamClip(video.captureStream())));
}

async function addAudio() {
  if (!avCanvas) return;
  const file = await openLocalFile({ 'audio/*': ['.mp3', '.wav', '.ogg', '.m4a'] });
  const audio = document.createElement('audio');
  audio.src = URL.createObjectURL(file);
  audio.loop = true;
  audio.autoplay = true;
  await audio.play();
  await avCanvas.addSprite(new VisibleSprite(new MediaStreamClip(audio.captureStream())));
}

async function addText() {
  if (!avCanvas) return;
  const textImg = await renderTxt2ImgBitmap('示例文字', 'font-size: 80px; color: red;');
  await avCanvas.addSprite(new VisibleSprite(new ImgClip(textImg)));
}

async function startRecord() {
  if (!avCanvas || recording.value) return;
  recorder = new AVRecorder(avCanvas.captureStream(), { bitrate: 5e6 });
  recordPromise = streamToBlob(recorder.start());
  recording.value = true;
  status.value = '录制中...';
}

async function stopRecord() {
  if (!recorder || !recording.value) return;
  await recorder.stop();
  const blob = await recordPromise;
  downloadBlob(blob, `webav-live-record-${Date.now()}.mp4`);
  recording.value = false;
  recorder = null;
  recordPromise = null;
  status.value = '已导出';
}

onBeforeUnmount(async () => {
  await recorder?.stop().catch(() => {});
  avCanvas?.destroy();
});
</script>

