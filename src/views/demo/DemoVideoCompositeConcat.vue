<template>
  <section class="page">
    <h2>2.5 合成再拼接</h2>
    <p class="page-desc">对每个片段做抠像合成，再拼接为一个视频。</p>
    <div class="panel">
      <CombinatorRunner :resource-list="videoList.concat(imgList)" :start-fn="start" />
    </div>
  </section>
</template>

<script setup>
import {
  MP4Clip,
  ImgClip,
  createChromakey,
  Combinator,
  OffscreenSprite,
  fastConcatMP4,
} from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';
import { assetUrls } from '../../utils/demo-utils';

const videoList = assetUrls(['video/123.mp4', 'video/223.mp4', 'video/323.mp4']);
const imgList = assetUrls(['img/bunny.png']);

const chromakey = createChromakey({
  similarity: 0.35,
  smoothness: 0.1,
  spill: 0.1,
});

async function start() {
  const width = 1280;
  const height = 720;

  const composedStreams = (await Promise.all(videoList.map(async (vurl) => (await fetch(vurl)).body)))
    .filter(Boolean)
    .map((stream) => {
      const clip = new MP4Clip(stream);
      clip.tickInterceptor = async (_, ret) => {
        if (!ret.video) return ret;
        return {
          ...ret,
          video: await chromakey(ret.video),
        };
      };
      return clip;
    })
    .map((clip, idx) => new OffscreenSprite(clip))
    .map(async (spr, idx) => {
      const com = new Combinator({ width, height });
      const bg = new OffscreenSprite(new ImgClip(await createImageBitmap(await (await fetch(imgList[0])).blob())));
      await spr.ready;
      spr.rect.x = idx * spr.rect.w;
      await com.addSprite(bg);
      await com.addSprite(spr, { main: true });
      return com.output();
    });

  return fastConcatMP4(await Promise.all(composedStreams));
}
</script>

