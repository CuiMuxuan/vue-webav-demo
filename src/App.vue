<template>
  <div class="layout">
    <aside class="sidebar">
      <h1>Vue WebAV Demo</h1>
      <p class="sub">基于 WebAV 的 Vue3 演示站</p>
      <nav>
        <RouterLink
          v-for="item in demoItems"
          :key="item.id"
          :to="item.path"
          class="nav-link"
          active-class="active"
        >
          {{ item.title }}
        </RouterLink>
      </nav>
    </aside>
    <main class="content">
      <RouterView />
      <RouteCodeViewer :source-file="activeSourceFile" />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { RouterLink, RouterView, useRoute } from 'vue-router';
import RouteCodeViewer from './components/demo/RouteCodeViewer.vue';
import { demoItems } from './data/demo-items';
import { demoSourceMap } from './data/demo-source-map';

const route = useRoute();
const activeSourceFile = computed(() => demoSourceMap[route.name] || '');
</script>
