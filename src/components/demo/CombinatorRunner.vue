<template>
  <div class="runner">
    <button class="btn" :disabled="running" @click="run">
      {{ running ? '处理中...' : buttonText }}
    </button>
    <div v-if="resourceList?.length" class="resource-list">
      素材：
      <a v-for="item in resourceList" :key="item" :href="item" target="_blank" rel="noreferrer">{{ item }}</a>
    </div>
    <div class="state">{{ status }}</div>
    <div v-if="previewUrl" class="output">
      <button class="btn ghost" @click="download">导出 {{ mediaType === 'audio' ? '音频' : '视频' }}</button>
      <video
        v-if="mediaType === 'video'"
        :src="previewUrl"
        controls
        autoplay
        style="width: min(100%, 760px); margin-top: 12px"
      ></video>
      <audio v-else :src="previewUrl" controls autoplay style="width: min(100%, 760px); margin-top: 12px"></audio>
    </div>
  </div>
</template>

<script setup>
import { onBeforeUnmount, ref } from 'vue';
import { downloadBlob, streamToBlob } from '../../utils/demo-utils';

const props = defineProps({
  resourceList: {
    type: Array,
    default: () => [],
  },
  mediaType: {
    type: String,
    default: 'video',
  },
  buttonText: {
    type: String,
    default: '启动',
  },
  startFn: {
    type: Function,
    required: true,
  },
  defaultFileExt: {
    type: String,
    default: 'mp4',
  },
});

const status = ref('');
const running = ref(false);
const previewUrl = ref('');
const resultBlob = ref(null);

function cleanup() {
  if (previewUrl.value) {
    URL.revokeObjectURL(previewUrl.value);
    previewUrl.value = '';
  }
}

async function run() {
  running.value = true;
  status.value = '处理中...';
  cleanup();
  resultBlob.value = null;
  try {
    const t = performance.now();
    const output = await props.startFn();
    const stream = output?.output ? output.output() : output;
    const blob = await streamToBlob(stream);
    resultBlob.value = blob;
    previewUrl.value = URL.createObjectURL(blob);
    status.value = `完成，耗时 ${Math.round(performance.now() - t)}ms`;
  } catch (err) {
    status.value = `失败：${err?.message || err}`;
  } finally {
    running.value = false;
  }
}

function download() {
  if (!resultBlob.value) return;
  const ext = props.defaultFileExt || 'mp4';
  downloadBlob(resultBlob.value, `webav-${Date.now()}.${ext}`);
}

onBeforeUnmount(() => {
  cleanup();
});
</script>

<style scoped>
.runner {
  display: grid;
  gap: 12px;
}

.resource-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: #64748b;
}

.resource-list a {
  color: #0f766e;
}

.state {
  color: #0f172a;
}

.output {
  display: grid;
  gap: 8px;
}
</style>

