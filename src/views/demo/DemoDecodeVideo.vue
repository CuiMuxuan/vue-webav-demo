<template>
  <section class="page">
    <h2>1.1 解码视频</h2>
    <p class="page-desc">使用 MP4Clip 逐帧解码并绘制到 canvas。</p>
    <div class="panel">
      <div class="row">
        <button class="btn" @click="run">启动</button>
        <label>示例视频
          <select v-model="selectedKey">
            <option v-for="key in Object.keys(videos)" :key="key" :value="key">{{ key }}</option>
          </select>
        </label>
        <label>速度
          <select v-model.number="speed">
            <option :value="Infinity">最快</option>
            <option :value="3">3 倍速</option>
            <option :value="1">1 倍速</option>
          </select>
        </label>
        <input type="file" accept="video/mp4,video/webm,video/quicktime" @change="onLocalFile" />
      </div>
      <p>状态：{{ status }}</p>
      <canvas ref="canvasRef" width="900" height="500"></canvas>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { MP4Clip } from '@webav/av-cliper';
import { assetUrls, fetchStream } from '../../utils/demo-utils';

const videos = assetUrls({
  'bunny.mp4': 'video/bunny.mp4',
  'bear-vp9.mp4': 'video/bear-vp9.mp4',
});

const selectedKey = ref('bunny.mp4');
const speed = ref(Infinity);
const localFile = ref(null);
const canvasRef = ref(null);
const status = ref('待启动');

let stop = () => {};

function onLocalFile(e) {
  localFile.value = e.target.files?.[0] || null;
}

async function run() {
  const canvas = canvasRef.value;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  stop();
  status.value = '加载中...';

  const stream = localFile.value
    ? localFile.value.stream()
    : await fetchStream(videos[selectedKey.value]);

  const clip = new MP4Clip(stream);
  await clip.ready;

  if (speed.value === Infinity) {
    let stopped = false;
    stop = () => {
      stopped = true;
      clip.destroy();
    };

    let time = 0;
    status.value = '解码中（最快）';
    while (!stopped) {
      const { state, video } = await clip.tick(time);
      if (state === 'done') break;
      if (video && state === 'success') {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(video, 0, 0, video.codedWidth, video.codedHeight, 0, 0, canvas.width, canvas.height);
        video.close();
      }
      time += 33000;
    }
    clip.destroy();
    status.value = '完成';
    return;
  }

  const startTime = performance.now();
  const timer = setInterval(async () => {
    const { state, video } = await clip.tick(Math.round((performance.now() - startTime) * 1000) * speed.value);
    if (state === 'done') {
      clearInterval(timer);
      clip.destroy();
      status.value = '完成';
      return;
    }
    if (video && state === 'success') {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, video.codedWidth, video.codedHeight, 0, 0, canvas.width, canvas.height);
      video.close();
    }
  }, 1000 / 30);

  stop = () => {
    clearInterval(timer);
    clip.destroy();
    status.value = '已停止';
  };
}

onBeforeUnmount(() => stop());
</script>

