<template>
  <section class="page">
    <h2>1.2 解码音频</h2>
    <p class="page-desc">读取音频帧并通过 Web Audio 播放。</p>
    <div class="panel">
      <div class="row">
        <button class="btn" @click="run">启动</button>
        <label>示例音频
          <select v-model="selectedKey">
            <option v-for="key in Object.keys(audios)" :key="key" :value="key">{{ key }}</option>
          </select>
        </label>
        <input type="file" accept="audio/*" @change="onLocalFile" />
      </div>
      <p>状态：{{ status }}</p>
      <audio v-if="fallbackSrc" :src="fallbackSrc" controls autoplay style="width: min(100%, 520px)"></audio>
    </div>
  </section>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { AudioClip } from '@webav/av-cliper';
import { assetUrls, fetchArrayBuffer, fetchStream } from '../../utils/demo-utils';

const audios = assetUrls({
  '44.1kHz-2chan.m4a': 'audio/44.1kHz-2chan.m4a',
  '44.1kHz-2chan.mp3': 'audio/44.1kHz-2chan.mp3',
  '16kHz-1chan.mp3': 'audio/16kHz-1chan.mp3',
});

const selectedKey = ref('44.1kHz-2chan.m4a');
const localFile = ref(null);
const status = ref('待启动');
const fallbackSrc = ref('');

let stopAudio = async () => {};
let currentRunId = 0;
let fallbackAudioEl = null;
let revokeUrl = '';

function cleanupFallback() {
  if (fallbackAudioEl) {
    fallbackAudioEl.pause();
    fallbackAudioEl.src = '';
    fallbackAudioEl = null;
  }
  if (revokeUrl) {
    URL.revokeObjectURL(revokeUrl);
    revokeUrl = '';
  }
  fallbackSrc.value = '';
}

function onLocalFile(e) {
  localFile.value = e.target.files?.[0] || null;
}

function buildCandidates() {
  if (localFile.value) {
    return [
      {
        label: `本地文件(${localFile.value.name})`,
        getStream: async () => localFile.value.stream(),
        getArrayBuffer: async () => localFile.value.arrayBuffer(),
        getPlayUrl: async () => {
          const url = URL.createObjectURL(localFile.value);
          revokeUrl = url;
          return url;
        },
      },
    ];
  }

  const key = selectedKey.value;
  const list = [
    {
      label: key,
      getStream: async () => fetchStream(audios[key]),
      getArrayBuffer: async () => fetchArrayBuffer(audios[key]),
      getPlayUrl: async () => audios[key],
    },
  ];

  if (key === '44.1kHz-2chan.m4a') {
    list.push({
      label: '44.1kHz-2chan.mp3(自动回退)',
      getStream: async () => fetchStream(audios['44.1kHz-2chan.mp3']),
      getArrayBuffer: async () => fetchArrayBuffer(audios['44.1kHz-2chan.mp3']),
      getPlayUrl: async () => audios['44.1kHz-2chan.mp3'],
    });
  }

  return list;
}

function readSampleRate(meta) {
  return meta?.sampleRate || meta?.audioSampleRate || meta?.audio?.sampleRate || 48000;
}

async function playWithClip(clip, runId, label) {
  const meta = await clip.ready;
  const sampleRate = readSampleRate(meta);
  const ctx = new AudioContext({ sampleRate });
  let time = 0;
  let startAt = 0;
  let stopped = false;

  stopAudio = async () => {
    stopped = true;
    clip.destroy();
    await ctx.close().catch(() => {});
    cleanupFallback();
  };

  status.value = `播放中：${label}`;

  while (!stopped && currentRunId === runId) {
    time += 100000;
    const { audio, state } = await clip.tick(time);
    if (state === 'done') {
      status.value = `解码完成，等待播放结束：${label}`;
      break;
    }

    const len = audio?.[0]?.length || 0;
    if (!len) continue;

    const channelCount = Math.max(1, Math.min(2, audio.length || 1));
    const buffer = ctx.createBuffer(channelCount, len, sampleRate);
    for (let ch = 0; ch < channelCount; ch += 1) {
      buffer.copyToChannel(audio[ch] || audio[0], ch);
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(ctx.destination);
    startAt = Math.max(ctx.currentTime, startAt);
    source.start(startAt);
    startAt += buffer.duration;
  }

  // AudioBufferSourceNode 可能被提前排队到未来时间，等待其自然播放完毕。
  const remainSec = Math.max(0, startAt - ctx.currentTime);
  if (!stopped && remainSec > 0) {
    await new Promise((resolve) => setTimeout(resolve, Math.ceil(remainSec * 1000) + 80));
  }

  if (!stopped) {
    status.value = `完成：${label}`;
    await ctx.close().catch(() => {});
  }
  clip.destroy();
}

async function playWithPCMFallback(candidate, runId) {
  const ab = await candidate.getArrayBuffer();
  const decodeCtx = new AudioContext();
  const audioBuffer = await decodeCtx.decodeAudioData(ab.slice(0));
  await decodeCtx.close().catch(() => {});

  const ch0 = Float32Array.from(audioBuffer.getChannelData(0));
  const ch1 = Float32Array.from(
    audioBuffer.getChannelData(Math.min(1, audioBuffer.numberOfChannels - 1)),
  );
  const clip = new AudioClip([ch0, ch1]);
  await playWithClip(clip, runId, `${candidate.label}(PCM 回退)`);
}

async function playWithMediaElementFallback(candidate) {
  cleanupFallback();
  const src = await candidate.getPlayUrl();
  fallbackAudioEl = new Audio(src);
  fallbackAudioEl.controls = true;
  fallbackAudioEl.autoplay = true;
  fallbackAudioEl.loop = false;
  fallbackSrc.value = src;

  stopAudio = async () => {
    cleanupFallback();
  };

  await fallbackAudioEl.play();
  status.value = `已回退为浏览器直接播放：${candidate.label}`;
}

async function run() {
  const runId = Date.now();
  currentRunId = runId;
  await stopAudio();
  cleanupFallback();
  stopAudio = async () => {};

  const candidates = buildCandidates();
  status.value = '加载中...';
  let lastErr = null;

  for (const candidate of candidates) {
    if (currentRunId !== runId) return;
    try {
      const stream = await candidate.getStream();
      const clip = new AudioClip(stream);
      await playWithClip(clip, runId, candidate.label);
      return;
    } catch (err) {
      lastErr = err;
      try {
        await playWithPCMFallback(candidate, runId);
        return;
      } catch (pcmErr) {
        lastErr = pcmErr;
      }
    }
  }

  for (const candidate of candidates) {
    try {
      await playWithMediaElementFallback(candidate);
      return;
    } catch (fallbackErr) {
      lastErr = fallbackErr;
    }
  }

  status.value = `失败：${lastErr?.message || lastErr || '未知错误'}`;
}

onBeforeUnmount(async () => {
  currentRunId = 0;
  await stopAudio();
  cleanupFallback();
});
</script>
