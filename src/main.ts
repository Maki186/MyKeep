import { createApp } from 'vue';
import { createPinia } from 'pinia';
import router from './router';
import App from './App.vue';
import './styles.css';
import { initTheme } from './theme';
import { registerServiceWorker } from './pwa';

initTheme();

const app = createApp(App);
app.use(createPinia());
app.use(router);
app.mount('#app');

registerServiceWorker();

