<template>
  <section class="page">
    <h2>2.4 嵌入字幕</h2>
    <p class="page-desc">将 SRT 文本渲染叠加到视频中。</p>
    <div class="panel">
      <div class="row">
        <label>本地视频 <input type="file" accept="video/*" @change="(e) => (localVideo = e.target.files?.[0] || null)" /></label>
        <label>本地字幕 <input type="file" accept=".srt,text/plain" @change="(e) => (localSrt = e.target.files?.[0] || null)" /></label>
      </div>
      <CombinatorRunner :resource-list="resList" :start-fn="start" />
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import {
  MP4Clip,
  EmbedSubtitlesClip,
  Combinator,
  OffscreenSprite,
} from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';
import { assetUrls, fetchStream } from '../../utils/demo-utils';

const resList = assetUrls(['video/webav1.mp4', 'subtitles/test-sample.srt']);
const localVideo = ref(null);
const localSrt = ref(null);

async function start() {
  const videoSpr = new OffscreenSprite(
    new MP4Clip(localVideo.value ? localVideo.value.stream() : await fetchStream(resList[0])),
  );
  videoSpr.time = { duration: 10e6, offset: 0 };

  const srtText = localSrt.value
    ? await localSrt.value.text()
    : await (await fetch(resList[1])).text();

  const srtSpr = new OffscreenSprite(
    new EmbedSubtitlesClip(srtText, {
      videoWidth: 1280,
      videoHeight: 720,
      fontSize: 44,
      fontFamily: 'Noto Sans SC',
      strokeStyle: '#000',
      lineWidth: 20,
      lineJoin: 'round',
      lineCap: 'round',
      textShadow: {
        offsetX: 2,
        offsetY: 2,
        blur: 4,
        color: 'rgba(0,0,0,0.25)',
      },
    }),
  );
  srtSpr.time = { duration: 10e6, offset: 0 };

  const com = new Combinator({ width: 1280, height: 720 });
  await com.addSprite(videoSpr, { main: true });
  await com.addSprite(srtSpr);
  return com;
}
</script>

