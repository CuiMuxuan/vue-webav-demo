<template>
  <section class="page">
    <h2>前言</h2>
    <p class="page-desc">该站点移植 WebAV 官方 demo 到 Vue3。建议在最新 Chrome/Edge 体验，WebCodecs 可用时功能最完整。</p>
    <div class="panel">
      <strong>{{ supportText }}</strong>
      <p style="color:#64748b; margin-top:10px">
        左侧导航包含 /demo 全部页面。每个页面默认提供本地示例素材，并支持使用本地文件替换运行。
      </p>
    </div>
  </section>
</template>

<script setup>
import { onMounted, ref } from 'vue';
import { Combinator } from '@webav/av-cliper';

const supportText = ref('检测中...');

onMounted(async () => {
  const supported = await Combinator.isSupported().catch(() => false);
  supportText.value = supported
    ? '当前浏览器支持 WebCodecs，可继续体验全部 Demo。'
    : '当前浏览器不支持 WebCodecs，部分 Demo 将无法运行。';
});
</script>

