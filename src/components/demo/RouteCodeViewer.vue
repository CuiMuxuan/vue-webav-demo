<template>
  <section v-if="sourceFile" class="panel code-viewer">
    <div class="row">
      <button class="btn ghost" @click="toggleExpand">
        {{ expanded ? '收起代码' : '展开代码' }}
      </button>
      <span v-if="sourceFile" class="file-name">{{ sourceFile }}</span>
    </div>
    <p v-if="errorMessage" class="error">{{ errorMessage }}</p>
    <pre v-else-if="expanded"><code>{{ code || '代码加载中...' }}</code></pre>
  </section>
</template>

<script setup>
import { ref, watch } from 'vue';

const props = defineProps({
  sourceFile: {
    type: String,
    default: '',
  },
});

const rawLoaders = import.meta.glob('../../views/demo/*.vue', {
  query: '?raw',
  import: 'default',
});

const expanded = ref(false);
const code = ref('');
const errorMessage = ref('');

async function loadCode() {
  if (!props.sourceFile || code.value) return;
  const key = `../../views/demo/${props.sourceFile}`;
  const loader = rawLoaders[key];
  if (!loader) {
    errorMessage.value = `未找到代码文件：${props.sourceFile}`;
    return;
  }
  try {
    code.value = await loader();
    errorMessage.value = '';
  } catch (err) {
    errorMessage.value = `加载代码失败：${err?.message || err}`;
  }
}

async function toggleExpand() {
  expanded.value = !expanded.value;
  if (expanded.value) {
    await loadCode();
  }
}

watch(
  () => props.sourceFile,
  () => {
    expanded.value = false;
    code.value = '';
    errorMessage.value = '';
  },
);
</script>

<style scoped>
.code-viewer {
  margin-top: 16px;
}

.file-name {
  color: #64748b;
  font-size: 13px;
}

pre {
  margin: 10px 0 0;
  padding: 14px;
  border-radius: 8px;
  background: #0f172a;
  color: #e2e8f0;
  overflow: auto;
  max-height: 520px;
}

.error {
  color: #b91c1c;
}
</style>
