<template>
  <section class="page">
    <h2>2.3 音频合成</h2>
    <p class="page-desc">为了统一导出，默认输出带静态画面的 MP4（AAC）。</p>

    <div class="panel">
      <h3>混音</h3>
      <div class="row">
        <label>音频 1 <input type="file" accept="audio/*" @change="(e) => (mixA = e.target.files?.[0] || null)" /></label>
        <label>音频 2 <input type="file" accept="audio/*" @change="(e) => (mixB = e.target.files?.[0] || null)" /></label>
      </div>
      <CombinatorRunner :resource-list="mixRes" :start-fn="startMix" />
    </div>

    <div class="panel">
      <h3>拼接音频</h3>
      <div class="row">
        <label>音频 1 <input type="file" accept="audio/*" @change="(e) => (concatA = e.target.files?.[0] || null)" /></label>
        <label>音频 2 <input type="file" accept="audio/*" @change="(e) => (concatB = e.target.files?.[0] || null)" /></label>
      </div>
      <CombinatorRunner :resource-list="concatRes" :start-fn="startConcat" />
    </div>
  </section>
</template>

<script setup>
import { ref } from 'vue';
import {
  AudioClip,
  Combinator,
  ImgClip,
  OffscreenSprite,
  renderTxt2ImgBitmap,
} from '@webav/av-cliper';
import CombinatorRunner from '../../components/demo/CombinatorRunner.vue';
import { assetUrls, fetchStream } from '../../utils/demo-utils';

const mixRes = assetUrls(['audio/44.1kHz-2chan.m4a', 'audio/16kHz-1chan.mp3']);
const concatRes = assetUrls(['audio/16kHz-1chan.mp3', 'audio/44.1kHz-2chan.m4a']);

const mixA = ref(null);
const mixB = ref(null);
const concatA = ref(null);
const concatB = ref(null);

async function createBgSprite(durationUs) {
  const bg = new OffscreenSprite(new ImgClip(await renderTxt2ImgBitmap('Audio Preview', 'font-size: 64px; color: #ffffff; background: #0f766e;')));
  bg.time = { offset: 0, duration: durationUs };
  return bg;
}

async function startMix() {
  const audioSpr1 = new OffscreenSprite(new AudioClip(mixA.value ? mixA.value.stream() : await fetchStream(mixRes[0]), { volume: 0.5 }));
  audioSpr1.time = { offset: 0, duration: 5e6 };

  const audioSpr2 = new OffscreenSprite(new AudioClip(mixB.value ? mixB.value.stream() : await fetchStream(mixRes[1])));
  audioSpr2.time = { offset: 0, duration: 4e6 };

  const com = new Combinator({ width: 1280, height: 720, bgColor: '#0f766e' });
  await com.addSprite(await createBgSprite(5e6), { main: true });
  await com.addSprite(audioSpr1);
  await com.addSprite(audioSpr2);
  return com;
}

async function startConcat() {
  const streams = [concatA.value ? concatA.value.stream() : await fetchStream(concatRes[0]), concatB.value ? concatB.value.stream() : await fetchStream(concatRes[1])];
  const clips = await Promise.all(streams.map(async (stream) => new AudioClip(stream)));

  const com = new Combinator({ width: 1280, height: 720, bgColor: '#0f766e' });
  let offset = 0;
  for (const clip of clips) {
    const spr = new OffscreenSprite(clip);
    await spr.ready;
    spr.time.offset = offset;
    offset += spr.time.duration;
    await com.addSprite(spr);
  }
  await com.addSprite(await createBgSprite(offset || 5e6), { main: true });
  return com;
}
</script>

