<template>
  <section class="page">
    <h2>3.2 视频抠像</h2>
    <p class="page-desc">同屏展示原视频和抠像后视频。</p>
    <div class="panel">
      <div class="row">
        <label>本地绿幕视频 <input type="file" accept="video/*" @change="(e) => (localVideo = e.target.files?.[0] || null)" /></label>
        <label>本地背景图 <input type="file" accept="image/*" @change="(e) => (localBg = e.target.files?.[0] || null)" /></label>
      </div>
      <CombinatorRunner :resource-list="resList" :start-fn="start" />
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
  createChromakey,
} from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';
import { assetUrls, fetchStream, loadImageBitmapFromFileOrUrl } from '../../utils/demo-utils';

const resList = assetUrls(['video/chromakey-test.mp4', 'img/bunny.png']);

const chromakey = createChromakey({
  similarity: 0.33,
  smoothness: 0.1,
  spill: 0.1,
});

const localVideo = ref(null);
const localBg = ref(null);

async function start() {
  const width = 1280;
  const height = 720;
  const videoStream = localVideo.value ? localVideo.value.stream() : await fetchStream(resList[0]);

  const originSpr = new OffscreenSprite(new MP4Clip(videoStream));
  await originSpr.ready;
  originSpr.zIndex = 1;
  originSpr.rect.x = (width - originSpr.rect.w * 2 - 100) / 2;
  originSpr.rect.y = (height - originSpr.rect.h) / 2;

  const targetClip = new MP4Clip(localVideo.value ? localVideo.value.stream() : await fetchStream(resList[0]));
  targetClip.tickInterceptor = async (_, ret) => {
    if (!ret.video) return ret;
    return { ...ret, video: await chromakey(ret.video) };
  };

  const targetSpr = new OffscreenSprite(targetClip);
  await targetSpr.ready;
  targetSpr.zIndex = 1;
  targetSpr.rect.x = originSpr.rect.x + targetSpr.rect.w + 100;
  targetSpr.rect.y = (height - targetSpr.rect.h) / 2;

  const bgImg = await loadImageBitmapFromFileOrUrl(localBg.value, resList[1]);
  const bgSpr = new OffscreenSprite(new ImgClip(bgImg));

  const com = new Combinator({ width, height, bgColor: 'white' });
  await com.addSprite(originSpr, { main: true });
  await com.addSprite(targetSpr);
  await com.addSprite(bgSpr);
  return com;
}
</script>

