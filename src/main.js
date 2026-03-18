import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import './style.css';
import 'vue-timeline-editor/style.css';

createApp(App).use(router).mount('#app');

