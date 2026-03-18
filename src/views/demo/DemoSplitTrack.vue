<template>
  <section class="page">
    <h2>6.3 轨道分离</h2>
    <p class="page-desc">将 MP4 拆分为视频轨和音频轨，分别播放。</p>
    <div class="panel">
      <div class="row">
        <input type="file" accept="video/*" @change="onFile" />
        <button class="btn" @click="init">准备</button>
        <button class="btn ghost" @click="playVideo" :disabled="!ready">播放视频轨</button>
        <button class="btn ghost" @click="playAudio" :disabled="!ready">播放音频轨</button>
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

const defaultVideo = assetUrl('video/bunny_0.mp4');

const file = ref(null);
const ready = ref(false);
const status = ref('待准备');
const canvasRef = ref(null);

let videoClip = null;
let audioClip = null;
let videoTimer = null;
let audioTimer = null;
let audioSource = null;
const audioCtx = new AudioContext();

function onFile(e) {
  file.value = e.target.files?.[0] || null;
}

function stopVideo() {
  if (videoTimer) {
    clearInterval(videoTimer);
    videoTimer = null;
  }
}

function stopAudio() {
  if (audioSource) {
    try {
      audioSource.stop();
    } catch {}
    audioSource = null;
  }
  if (audioTimer) {
    clearInterval(audioTimer);
    audioTimer = null;
  }
}

async function init() {
  stopVideo();
  stopAudio();
  const stream = file.value ? file.value.stream() : await fetchStream(defaultVideo);
  const clip = new MP4Clip(stream);
  await clip.ready;
  const tracks = await clip.splitTrack();
  videoClip = tracks[0];
  audioClip = tracks[1];
  ready.value = true;
  status.value = '已准备';
}

function playVideo() {
  if (!videoClip) return;
  const canvas = canvasRef.value;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  stopAudio();
  stopVideo();
  const startTime = performance.now();
  status.value = '播放视频轨';
  videoTimer = setInterval(async () => {
    const { state, video } = await videoClip.tick(Math.round((performance.now() - startTime) * 1000));
    if (state === 'done') {
      stopVideo();
      status.value = '视频播放完成';
      return;
    }
    if (video && state === 'success') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      video.close();
    }
  }, 1000 / 30);
}

function playAudio() {
  if (!audioClip) return;
  stopAudio();
  stopVideo();
  let startAt = 0;
  const startTime = performance.now();
  status.value = '播放音频轨';
  audioTimer = setInterval(async () => {
    const { state, audio } = await audioClip.tick(Math.round((performance.now() - startTime) * 1000));
    if (state === 'done') {
      stopAudio();
      status.value = '音频播放完成';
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
  stopVideo();
  stopAudio();
  audioCtx.close();
});
</script>

