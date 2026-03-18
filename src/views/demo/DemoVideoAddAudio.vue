<template>
  <section class="page">
    <h2>2.2 视频配音</h2>
    <p class="page-desc">包含两个示例：视频配音、动图配音。</p>

    <div class="panel">
      <h3>示例 A：视频 + 音频</h3>
      <div class="row">
        <label>本地视频 <input type="file" accept="video/*" @change="(e) => (localVideoA = e.target.files?.[0] || null)" /></label>
        <label>本地音频 <input type="file" accept="audio/*" @change="(e) => (localAudioA = e.target.files?.[0] || null)" /></label>
      </div>
      <CombinatorRunner :resource-list="resA" :start-fn="startA" />
    </div>

    <div class="panel">
      <h3>示例 B：动图 + 音频</h3>
      <div class="row">
        <label>本地动图 <input type="file" accept="image/gif" @change="(e) => (localGifB = e.target.files?.[0] || null)" /></label>
        <label>本地音频 <input type="file" accept="audio/*" @change="(e) => (localAudioB = e.target.files?.[0] || null)" /></label>
      </div>
      <CombinatorRunner :resource-list="resB" :start-fn="startB" />
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import {
  AudioClip,
  Combinator,
  ImgClip,
  MP4Clip,
  OffscreenSprite,
} from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';
import { assetUrls, fetchStream } from '../../utils/demo-utils';

const resA = assetUrls(['video/webav1.mp4', 'audio/44.1kHz-2chan.mp3']);
const resB = assetUrls(['img/animated.gif', 'audio/44.1kHz-2chan.m4a']);

const localVideoA = ref(null);
const localAudioA = ref(null);
const localGifB = ref(null);
const localAudioB = ref(null);

async function startA() {
  const videoSpr = new OffscreenSprite(
    new MP4Clip(localVideoA.value ? localVideoA.value.stream() : await fetchStream(resA[0])),
  );
  videoSpr.time.duration = 10e6;

  const audioSpr = new OffscreenSprite(
    new AudioClip(localAudioA.value ? localAudioA.value.stream() : await fetchStream(resA[1]), { loop: true }),
  );

  const com = new Combinator({ width: 1280, height: 720 });
  await com.addSprite(videoSpr, { main: true });
  await com.addSprite(audioSpr);
  return com;
}

async function startB() {
  const gifSpr = new OffscreenSprite(
    new ImgClip(
      localGifB.value
        ? { type: 'image/gif', stream: localGifB.value.stream() }
        : { type: 'image/gif', stream: await fetchStream(resB[0]) },
    ),
  );
  gifSpr.time = { duration: 10e6, offset: 0 };

  const audioSpr = new OffscreenSprite(
    new AudioClip(localAudioB.value ? localAudioB.value.stream() : await fetchStream(resB[1])),
  );
  audioSpr.time = { duration: 10e6, offset: 0 };

  const com = new Combinator({ width: 1280, height: 720 });
  await com.addSprite(gifSpr, { main: true });
  await com.addSprite(audioSpr);
  return com;
}
</script>

