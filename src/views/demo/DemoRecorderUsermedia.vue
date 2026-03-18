<template>
  <section class="page">
    <h2>4.1 摄像头录制</h2>
    <p class="page-desc">支持普通录制与修复时长字段录制。</p>

    <div class="panel">
      <h3>普通录制</h3>
      <div class="row">
        <button class="btn" @click="start(false)" :disabled="stateA !== 0">Start</button>
        <button class="btn ghost" @click="pause(false)" :disabled="stateA !== 1">Pause</button>
        <button class="btn ghost" @click="resume(false)" :disabled="stateA !== 2">Resume</button>
        <button class="btn ghost" @click="stop(false)" :disabled="stateA === 0">Stop</button>
      </div>
      <p>状态：{{ textA }}</p>
      <video ref="videoARef" muted autoplay style="width: min(100%, 760px)"></video>
    </div>

    <div class="panel">
      <h3>修复时长录制（fixFMP4Duration）</h3>
      <div class="row">
        <button class="btn" @click="start(true)" :disabled="stateB !== 0">Start</button>
        <button class="btn ghost" @click="pause(true)" :disabled="stateB !== 1">Pause</button>
        <button class="btn ghost" @click="resume(true)" :disabled="stateB !== 2">Resume</button>
        <button class="btn ghost" @click="stop(true)" :disabled="stateB === 0">Stop</button>
      </div>
      <p>状态：{{ textB }}</p>
      <video ref="videoBRef" muted autoplay style="width: min(100%, 760px)"></video>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { AVRecorder } from '@webav/av-recorder';
import { fixFMP4Duration } from '@webav/av-cliper';
import { downloadBlob, streamToBlob } from '../../utils/demo-utils';

const videoARef = ref(null);
const videoBRef = ref(null);

const stateA = ref(0);
const stateB = ref(0);
const textA = ref('待启动');
const textB = ref('待启动');

let recorderA = null;
let recorderB = null;
let streamA = null;
let streamB = null;
let outPromiseA = null;
let outPromiseB = null;

async function start(fixDuration) {
  const videoRef = fixDuration ? videoBRef : videoARef;
  const state = fixDuration ? stateB : stateA;
  const text = fixDuration ? textB : textA;

  const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
  const recordStream = mediaStream.clone();

  videoRef.value.srcObject = mediaStream;
  await videoRef.value.play().catch(() => {});

  const recorder = new AVRecorder(recordStream, fixDuration ? { width: 1280, height: 720 } : undefined);
  const out = recorder.start();
  if (fixDuration) {
    recorderB = recorder;
    streamB = mediaStream;
    outPromiseB = streamToBlob(await fixFMP4Duration(out));
    stateB.value = 1;
  } else {
    recorderA = recorder;
    streamA = mediaStream;
    outPromiseA = streamToBlob(out);
    stateA.value = 1;
  }
  text.value = '录制中';
}

function pause(fixDuration) {
  const recorder = fixDuration ? recorderB : recorderA;
  const state = fixDuration ? stateB : stateA;
  const text = fixDuration ? textB : textA;
  recorder?.pause();
  state.value = 2;
  text.value = '已暂停';
}

function resume(fixDuration) {
  const recorder = fixDuration ? recorderB : recorderA;
  const state = fixDuration ? stateB : stateA;
  const text = fixDuration ? textB : textA;
  recorder?.resume();
  state.value = 1;
  text.value = '录制中';
}

async function stop(fixDuration) {
  const recorder = fixDuration ? recorderB : recorderA;
  const stream = fixDuration ? streamB : streamA;
  const state = fixDuration ? stateB : stateA;
  const text = fixDuration ? textB : textA;
  const videoRef = fixDuration ? videoBRef : videoARef;
  const outPromise = fixDuration ? outPromiseB : outPromiseA;

  await recorder?.stop();
  stream?.getTracks().forEach((t) => t.stop());
  if (videoRef.value) {
    videoRef.value.srcObject = null;
  }

  if (outPromise) {
    const blob = await outPromise;
    downloadBlob(blob, `webav-recorder-${fixDuration ? 'fix' : 'normal'}-${Date.now()}.mp4`);
  }

  if (fixDuration) {
    recorderB = null;
    streamB = null;
    outPromiseB = null;
  } else {
    recorderA = null;
    streamA = null;
    outPromiseA = null;
  }
  state.value = 0;
  text.value = '已停止并导出';
}

onBeforeUnmount(async () => {
  await recorderA?.stop().catch(() => {});
  await recorderB?.stop().catch(() => {});
  streamA?.getTracks().forEach((t) => t.stop());
  streamB?.getTracks().forEach((t) => t.stop());
});
</script>

