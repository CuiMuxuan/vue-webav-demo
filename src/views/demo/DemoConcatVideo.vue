<template>
  <section class="page">
    <h2>2.1 视频合成</h2>
    <p class="page-desc">视频 + 文字水印动画。</p>
    <div class="panel">
      <div class="row">
        <label>播放倍速 {{ playbackRate.toFixed(1) }}</label>
        <input type="range" min="0" max="3" step="0.1" v-model.number="playbackRate" />
      </div>
      <div class="row">
        <label>本地主视频 <input type="file" accept="video/*" @change="onVideoFile" /></label>
      </div>
      <CombinatorRunner :resource-list="resourceList" :start-fn="start" button-text="启动合成" />
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import {
  Combinator,
  ImgClip,
  MP4Clip,
  OffscreenSprite,
  renderTxt2ImgBitmap,
} from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';
import { assetUrls, fetchStream } from '../../utils/demo-utils';

const resourceList = assetUrls(['video/webav1.mp4']);
const playbackRate = ref(1);
const localVideo = ref(null);

function onVideoFile(e) {
  localVideo.value = e.target.files?.[0] || null;
}

async function start() {
  const mainStream = localVideo.value
    ? localVideo.value.stream()
    : await fetchStream(resourceList[0]);

  const spr1 = new OffscreenSprite(new MP4Clip(mainStream));
  spr1.time.playbackRate = playbackRate.value;

  const spr2 = new OffscreenSprite(
    new ImgClip(
      await renderTxt2ImgBitmap('水印', 'font-size:40px; color: white; text-shadow: 2px 2px 6px red;'),
    ),
  );
  spr2.time = { offset: 0, duration: 5e6 };
  spr2.setAnimation(
    {
      '0%': { x: 0, y: 0 },
      '25%': { x: 1200, y: 680 },
      '50%': { x: 1200, y: 0 },
      '75%': { x: 0, y: 680 },
      '100%': { x: 0, y: 0 },
    },
    { duration: 4e6, iterCount: 1 },
  );
  spr2.zIndex = 10;
  spr2.opacity = 0.5;

  const com = new Combinator({ width: 1280, height: 720, bgColor: 'white' });
  await com.addSprite(spr1, { main: true });
  await com.addSprite(spr2);
  return com;
}
</script>

