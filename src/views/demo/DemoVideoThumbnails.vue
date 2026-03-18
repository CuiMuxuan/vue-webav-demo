<template>
  <section class="page">
    <h2>6.1 缩略图</h2>
    <p class="page-desc">提取视频关键帧缩略图，包含默认模式和自定义参数模式。</p>

    <div class="panel">
      <div class="row">
        <input type="file" accept="video/*" @change="onFile" />
        <button class="btn" @click="runDefault">默认提取</button>
        <button class="btn ghost" @click="runCustom">自定义提取（10s~20s，步长1s，宽200）</button>
      </div>
      <p>{{ status }}</p>
      <div class="row" style="align-items:flex-start; gap: 12px">
        <div v-for="item in images" :key="item.ts" style="border: 1px solid #e2e8f0; padding: 6px">
          <div style="text-align:center">{{ (item.ts / 1e6).toFixed(2) }}s</div>
          <img :src="item.src" />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { MP4Clip } from '@webav/av-cliper';
import { assetUrl, fetchStream } from '../../utils/demo-utils';

const defaultVideo = assetUrl('video/bunny.mp4');
const file = ref(null);
const images = ref([]);
const status = ref('待提取');

function onFile(e) {
  file.value = e.target.files?.[0] || null;
}

function clearImages() {
  for (const item of images.value) {
    URL.revokeObjectURL(item.src);
  }
  images.value = [];
}

async function run(custom) {
  clearImages();
  status.value = '处理中...';
  const clip = new MP4Clip(file.value ? file.value.stream() : await fetchStream(defaultVideo));
  await clip.ready;
  const t = performance.now();
  const thumbList = custom
    ? await clip.thumbnails(200, { start: 10e6, end: 20e6, step: 1e6 })
    : await clip.thumbnails();

  images.value = thumbList.map((it) => ({
    ts: it.ts,
    src: URL.createObjectURL(it.img),
  }));
  status.value = `完成，耗时 ${((performance.now() - t) / 1000).toFixed(2)}s，帧数 ${images.value.length}`;
  clip.destroy();
}

const runDefault = () => run(false);
const runCustom = () => run(true);

onBeforeUnmount(clearImages);
</script>

