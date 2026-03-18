<template>
  <section class="page">
    <h2>1.3 解码动图</h2>
    <p class="page-desc">支持 avif/webp/png/gif 动图解码。</p>
    <div class="panel">
      <div class="row">
        <button class="btn" @click="run">启动</button>
        <label>示例格式
          <select v-model="imageType">
            <option value="avif">avif</option>
            <option value="webp">webp</option>
            <option value="png">png</option>
            <option value="gif">gif</option>
          </select>
        </label>
        <input type="file" accept="image/*" @change="onLocalFile" />
      </div>
      <p>状态：{{ status }}</p>
      <canvas ref="canvasRef" width="600" height="333"></canvas>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { ImgClip } from '@webav/av-cliper';
import { assetUrls, fetchStream } from '../../utils/demo-utils';

const imgs = assetUrls({
  avif: 'img/animated.avif',
  webp: 'img/animated.webp',
  png: 'img/animated.png',
  gif: 'img/animated.gif',
});

const imageType = ref('avif');
const localFile = ref(null);
const canvasRef = ref(null);
const status = ref('待启动');

let stopRender = () => {};

function onLocalFile(e) {
  localFile.value = e.target.files?.[0] || null;
}

async function run() {
  const canvas = canvasRef.value;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  stopRender();

  const clipInput = localFile.value
    ? /\.gif$/i.test(localFile.value.name)
      ? { type: 'image/gif', stream: localFile.value.stream() }
      : localFile.value.stream()
    : {
        type: `image/${imageType.value}`,
        stream: await fetchStream(imgs[imageType.value]),
      };

  const clip = new ImgClip(clipInput);
  await clip.ready;
  status.value = '解码中';
  const startTime = performance.now();
  const timer = setInterval(async () => {
    const { video } = await clip.tick((performance.now() - startTime) * 1000);
    if (video) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      video.close();
    }
  }, 1000 / 30);

  stopRender = () => {
    clearInterval(timer);
    clip.destroy();
    status.value = '已停止';
  };
}

onBeforeUnmount(() => stopRender());
</script>

