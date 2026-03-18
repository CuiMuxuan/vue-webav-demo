<template>
  <section class="page">
    <h2>3.1 图片抠像</h2>
    <p class="page-desc">把绿色背景图抠除。</p>
    <div class="panel">
      <div class="row">
        <input type="file" accept="image/*" @change="onFile" />
        <button class="btn" @click="run">执行抠像</button>
      </div>
      <div class="row" style="align-items:flex-start">
        <div>
          <div>原图</div>
          <img :src="originSrc" style="width: 500px" />
        </div>
        <div>
          <div>抠除背景</div>
          <canvas ref="canvasRef" width="500" height="280"></canvas>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { createChromakey } from '@webav/av-cliper';
import { assetUrl } from '../../utils/demo-utils';

const defaultImg = assetUrl('img/green-dog.jpeg');
const file = ref(null);
const originSrc = ref(defaultImg);
const canvasRef = ref(null);

const chromakey = createChromakey({
  similarity: 0.4,
  smoothness: 0.05,
  spill: 0.05,
});

function onFile(e) {
  const f = e.target.files?.[0] || null;
  file.value = f;
  if (f) {
    originSrc.value = URL.createObjectURL(f);
  } else {
    originSrc.value = defaultImg;
  }
}

async function run() {
  const canvas = canvasRef.value;
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;

  const img = new Image();
  img.src = originSrc.value;
  await new Promise((resolve) => {
    img.onload = resolve;
  });
  const processed = await chromakey(img);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(processed, 0, 0, canvas.width, canvas.height);
}

onMounted(run);
</script>

